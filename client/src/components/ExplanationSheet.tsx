import {
  CalculatorIcon,
  PercentIcon,
  ReceiptTextIcon,
  TriangleAlertIcon,
  WalletIcon,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { buildExplanation } from '@/lib/explanation'
import { formatCurrency, formatPercent } from '@/lib/format'
import type { Quote, QuoteBreakdown } from '@/lib/types'

// The emphasised figure is the amount actually paid.
function Total({
  label,
  value,
  note,
  emphasis = false,
}: {
  label: string
  value: string
  note?: string
  emphasis?: boolean
}) {
  return (
    <div
      className={`rounded-lg border p-4 ${emphasis ? 'border-primary/30 bg-primary/5' : 'bg-muted/30'}`}
    >
      <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{label}</p>
      <p
        className={`mt-1 tabular-nums ${emphasis ? 'text-primary text-3xl font-semibold' : 'text-2xl font-medium'}`}
      >
        {value}
      </p>
      {note !== undefined && <p className="text-muted-foreground mt-1 text-xs">{note}</p>}
    </div>
  )
}

function LineItem({
  label,
  detail,
  amount,
  total = false,
}: {
  label: string
  detail?: string
  amount: number
  total?: boolean
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-3 ${total ? 'mt-1 border-t pt-4' : 'border-b last:border-b-0'}`}
    >
      <div>
        <span className={total ? 'font-semibold' : 'text-sm font-medium'}>{label}</span>
        {detail !== undefined && <p className="text-muted-foreground text-xs">{detail}</p>}
      </div>
      <span className={`tabular-nums ${total ? 'text-lg font-semibold' : 'text-sm'}`}>
        {formatCurrency(amount)}
      </span>
    </div>
  )
}

// Both estimates, hospital and extras separately, each applicant's loading, and the required statement.
export function ExplanationSheet({
  quote,
  breakdown,
}: {
  quote: Quote
  breakdown: QuoteBreakdown
}) {
  const isYearly = quote.paymentFrequency === 'Yearly'
  const explanation = buildExplanation(quote, breakdown)

  return (
    <div className="space-y-6">
      {/* Warnings first: an unknown history changes how the figures should be read. */}
      {breakdown.warnings.length > 0 && (
        <div className="space-y-2">
          {breakdown.warnings.map((warning) => (
            <Alert
              key={warning}
              className="border-amber-500/50 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
            >
              <TriangleAlertIcon className="size-4" aria-hidden="true" />
              <AlertDescription className="text-inherit">{warning}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <WalletIcon className="text-muted-foreground size-4" aria-hidden="true" />
            Estimated premium
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-3">
          <Total
            label="Monthly premium"
            value={formatCurrency(breakdown.monthlyPremium)}
            emphasis={!isYearly}
          />
          <Total
            label="Yearly before discount"
            value={formatCurrency(breakdown.yearlyBeforeDiscount)}
            note={`${formatCurrency(breakdown.monthlyPremium)} × 12`}
          />

          {/* Only yearly payers receive the discount. */}
          {isYearly && breakdown.yearlyAfterDiscount !== null ? (
            <Total
              label={`Yearly after ${formatPercent(breakdown.discountPercent)} discount`}
              value={formatCurrency(breakdown.yearlyAfterDiscount)}
              note={`Saves ${formatCurrency(breakdown.discountAmount)}`}
              emphasis
            />
          ) : (
            <Total
              label="Annual discount"
              value="Not applied"
              note="Only customers paying yearly receive it."
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ReceiptTextIcon className="text-muted-foreground size-4" aria-hidden="true" />
            What makes up the premium
          </CardTitle>
        </CardHeader>
        <CardContent>
          <LineItem
            label="Hospital cover"
            detail={`${quote.hospitalCover} · ${breakdown.adultCount === 1 ? '1 adult' : `${breakdown.adultCount} adults`}`}
            amount={breakdown.hospitalTotal}
          />
          <LineItem
            label="Extras cover"
            detail={`${quote.extrasCover} · ${formatCurrency(breakdown.extrasPerAdult)} per adult`}
            amount={breakdown.extrasTotal}
          />
          {breakdown.familyFee > 0 && (
            <LineItem
              label="Family upgrade fee"
              detail="Flat monthly fee covering dependent children"
              amount={breakdown.familyFee}
            />
          )}
          <LineItem label="Monthly premium" amount={breakdown.monthlyPremium} total />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PercentIcon className="text-muted-foreground size-4" aria-hidden="true" />
            Lifetime Health Cover loading
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Applicant</TableHead>
                <TableHead>Age</TableHead>
                <TableHead>Held cover before</TableHead>
                <TableHead className="text-right">LHC loading</TableHead>
                <TableHead className="text-right">Hospital premium</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {breakdown.applicants.map((applicant) => (
                <TableRow key={applicant.applicantNumber}>
                  <TableCell className="font-medium">
                    Applicant {applicant.applicantNumber}
                  </TableCell>
                  <TableCell className="tabular-nums">{applicant.age}</TableCell>
                  <TableCell>{applicant.coverHistory}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatPercent(applicant.loadingPercent)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(applicant.basePrice)}
                    {applicant.loadingPercent > 0 && ` → ${formatCurrency(applicant.hospitalPrice)}`}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Required by the brief, word for word. */}
          <p className="border-primary/40 bg-muted/50 text-muted-foreground border-l-2 py-2 pl-3 text-sm">
            {breakdown.statement}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalculatorIcon className="text-muted-foreground size-4" aria-hidden="true" />
            How this quote was calculated
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {explanation.map((sentence) => (
            <p key={sentence} className="text-sm leading-relaxed">
              {sentence}
            </p>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
