import { useEffect, useState } from 'react'
import { CalculatorIcon, TriangleAlertIcon } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { previewQuote } from '@/lib/api'
import { describeFields } from '@/lib/fieldLabels'
import { formatCurrency, formatPercent } from '@/lib/format'
import { toRequestBody, type QuoteFormValues } from '@/lib/quoteForm'
import { validatePricingFields } from '@/lib/quoteValidation'
import type { QuoteBreakdown } from '@/lib/types'

// Long enough to stop firing on every keystroke.
const DEBOUNCE_MS = 300

const PLACEHOLDER = '—'

function Line({
  label,
  value,
  emphasis = false,
}: {
  label: string
  value: string
  emphasis?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className={emphasis ? 'font-medium' : 'text-muted-foreground text-sm'}>{label}</span>
      <span className={`tabular-nums ${emphasis ? 'text-lg font-semibold' : 'text-sm'}`}>
        {value}
      </span>
    </div>
  )
}

// Priced by the server, so the estimate and the saved quote cannot disagree.
export function EstimatePanel({ values }: { values: QuoteFormValues }) {
  const [breakdown, setBreakdown] = useState<QuoteBreakdown | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  const missing = Object.keys(validatePricingFields(values))
  const canPrice = missing.length === 0

  // Only the fields that affect the price, so typing a name does not re-request.
  const {
    coverType,
    applicant1Age,
    applicant1CoverHistory,
    applicant2Age,
    applicant2CoverHistory,
    hospitalCover,
    extrasCover,
    paymentFrequency,
    annualDiscount,
  } = values

  useEffect(() => {
    if (!canPrice) {
      setBreakdown(null)
      setIsUpdating(false)
      return
    }

    setIsUpdating(true)
    const controller = new AbortController()

    const timer = setTimeout(() => {
      const pricingOnly: QuoteFormValues = {
        customerName: '',
        notes: '',
        coverType,
        applicant1Age,
        applicant1CoverHistory,
        applicant2Age,
        applicant2CoverHistory,
        hospitalCover,
        extrasCover,
        paymentFrequency,
        annualDiscount,
      }

      previewQuote(toRequestBody(pricingOnly), controller.signal)
        .then((result) => {
          setBreakdown(result.breakdown)
          setIsUpdating(false)
        })
        .catch(() => {
          // A failed estimate should not interrupt the form.
          if (!controller.signal.aborted) {
            setBreakdown(null)
            setIsUpdating(false)
          }
        })
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [
    canPrice,
    coverType,
    applicant1Age,
    applicant1CoverHistory,
    applicant2Age,
    applicant2CoverHistory,
    hospitalCover,
    extrasCover,
    paymentFrequency,
    annualDiscount,
  ])

  const isYearly = values.paymentFrequency === 'Yearly'
  const missingNames = describeFields(missing)

  return (
    <Card className="lg:sticky lg:top-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalculatorIcon className="text-muted-foreground size-4" aria-hidden="true" />
          Estimate
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className={isUpdating ? 'space-y-3 opacity-60 transition-opacity' : 'space-y-3'}>
          <div className="bg-muted/40 rounded-lg border p-4">
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Monthly premium
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              {breakdown === null ? PLACEHOLDER : formatCurrency(breakdown.monthlyPremium)}
            </p>
          </div>

          <Line
            label="Yearly before discount"
            value={
              breakdown === null ? PLACEHOLDER : formatCurrency(breakdown.yearlyBeforeDiscount)
            }
          />

          {isYearly && (
            <Line
              label={
                breakdown === null
                  ? 'Yearly after discount'
                  : `Yearly after ${formatPercent(breakdown.discountPercent)} discount`
              }
              value={
                breakdown === null || breakdown.yearlyAfterDiscount === null
                  ? PLACEHOLDER
                  : formatCurrency(breakdown.yearlyAfterDiscount)
              }
            />
          )}
        </div>

        <hr className="border-border" />

        {breakdown === null ? (
          <p className="text-muted-foreground text-sm">
            {missingNames.length === 0
              ? 'Fill in the form to see an estimate.'
              : `Still needed: ${missingNames.join(', ')}.`}
          </p>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2">
              <Line label="Hospital" value={formatCurrency(breakdown.hospitalTotal)} />
              <Line label="Extras" value={formatCurrency(breakdown.extrasTotal)} />
              {breakdown.familyFee > 0 && (
                <Line label="Family upgrade fee" value={formatCurrency(breakdown.familyFee)} />
              )}
            </div>

            {/* Each applicant's loading, so the rule is visible as it applies. */}
            <div className="space-y-1 border-t pt-3">
              {breakdown.applicants.map((applicant) => (
                <div
                  key={applicant.applicantNumber}
                  className="text-muted-foreground flex justify-between gap-4 text-xs"
                >
                  <span>
                    Applicant {applicant.applicantNumber} · {formatPercent(applicant.loadingPercent)}{' '}
                    loading
                  </span>
                  <span className="tabular-nums">{formatCurrency(applicant.hospitalPrice)}</span>
                </div>
              ))}
            </div>

            {breakdown.warnings.map((warning) => (
              <Alert
                key={warning}
                className="border-amber-500/50 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <TriangleAlertIcon className="size-4" aria-hidden="true" />
                <AlertDescription className="text-inherit">{warning}</AlertDescription>
              </Alert>
            ))}

            {!isYearly && (
              <p className="text-muted-foreground text-xs">
                Monthly payers do not receive the annual discount.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
