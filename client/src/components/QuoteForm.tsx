import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FieldInfo } from '@/components/FieldInfo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  EMPTY_QUOTE_FORM,
  needsApplicant2,
  type QuoteFormValues,
} from '@/lib/quoteForm'
import {
  COVER_HISTORIES,
  COVER_TYPES,
  EXTRAS_COVERS,
  FAMILY_UPGRADE_FEE,
  HOSPITAL_COVERS,
  LHC_PERCENT_PER_YEAR,
  LHC_THRESHOLD_AGE,
  MAX_AGE,
  MAX_DISCOUNT,
  MIN_AGE,
  MIN_DISCOUNT,
  PAYMENT_FREQUENCIES,
} from '@/lib/types'

type QuoteFormProps = {
  initialValues?: QuoteFormValues
  submitLabel: string
  isSubmitting: boolean
  formError: string | null
  onSubmit: (values: QuoteFormValues) => void
}

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs ' +
  'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

function Field({
  id,
  label,
  hint,
  info,
  children,
}: {
  id: string
  label: string
  hint?: string
  info?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Label htmlFor={id}>{label}</Label>
        {info !== undefined && <FieldInfo label={label}>{info}</FieldInfo>}
      </div>
      {children}
      {hint !== undefined && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  )
}

// What the chosen cover type means, in the user's terms.
function coverTypeHint(coverType: QuoteFormValues['coverType']): string | undefined {
  switch (coverType) {
    case 'Single':
      return 'One adult.'
    case 'Couple':
      return "Two adults. Applicant 2's age and cover history are required."
    case 'Family':
      return `Two adults plus dependent children. Children are not listed individually and their ages are not collected — they are covered by a flat $${FAMILY_UPGRADE_FEE}/month fee added automatically.`
    case '':
      return undefined
  }
}

export function QuoteForm({
  initialValues,
  submitLabel,
  isSubmitting,
  formError,
  onSubmit,
}: QuoteFormProps) {
  const [values, setValues] = useState<QuoteFormValues>(initialValues ?? EMPTY_QUOTE_FORM)

  function update<Field extends keyof QuoteFormValues>(
    field: Field,
    value: QuoteFormValues[Field],
  ): void {
    setValues((current) => ({ ...current, [field]: value }))
  }

  // Switching to Single clears Applicant 2, which has no meaning for one adult.
  function handleCoverTypeChange(coverType: QuoteFormValues['coverType']): void {
    setValues((current) => ({
      ...current,
      coverType,
      applicant2Age: needsApplicant2(coverType) ? current.applicant2Age : '',
      applicant2CoverHistory: needsApplicant2(coverType) ? current.applicant2CoverHistory : '',
    }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSubmit(values)
  }

  const showApplicant2 = needsApplicant2(values.coverType)
  const isPaidYearly = values.paymentFrequency === 'Yearly'

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formError !== null && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Customer</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="customerName" label="Customer name">
            <Input
              id="customerName"
              name="customerName"
              value={values.customerName}
              onChange={(event) => {
                update('customerName', event.target.value)
              }}
            />
          </Field>

          <Field
            id="coverType"
            label="Cover type"
            hint={coverTypeHint(values.coverType)}
            info={
              <>
                Single covers one adult and Couple covers two. Family also covers two adults, plus
                any number of dependent children — children are never listed individually, and a
                flat ${FAMILY_UPGRADE_FEE} per month covers all of them.
              </>
            }
          >
            <select
              id="coverType"
              name="coverType"
              className={selectClass}
              value={values.coverType}
              onChange={(event) => {
                handleCoverTypeChange(event.target.value as QuoteFormValues['coverType'])
              }}
            >
              <option value="">Select a cover type</option>
              {COVER_TYPES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Applicants</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="applicant1Age" label="Applicant 1 age">
            <Input
              id="applicant1Age"
              name="applicant1Age"
              type="number"
              inputMode="numeric"
              min={MIN_AGE}
              max={MAX_AGE}
              value={values.applicant1Age}
              onChange={(event) => {
                update('applicant1Age', event.target.value)
              }}
            />
          </Field>

          <Field
            id="applicant1CoverHistory"
            label="Applicant 1 held hospital cover before"
            info={
              <>
                Lifetime Health Cover loading adds {LHC_PERCENT_PER_YEAR}% to the hospital premium
                for each year past age {LHC_THRESHOLD_AGE} that someone waited before first taking
                hospital cover. Choose Not sure if the history is unknown — no loading is applied
                and the quote is marked as possibly inaccurate.
              </>
            }
          >
            <select
              id="applicant1CoverHistory"
              name="applicant1CoverHistory"
              className={selectClass}
              value={values.applicant1CoverHistory}
              onChange={(event) => {
                update(
                  'applicant1CoverHistory',
                  event.target.value as QuoteFormValues['applicant1CoverHistory'],
                )
              }}
            >
              <option value="">Select an answer</option>
              {COVER_HISTORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          {/* Applicant 2 only exists for Couple and Family. */}
          {showApplicant2 && (
            <>
              <Field id="applicant2Age" label="Applicant 2 age">
                <Input
                  id="applicant2Age"
                  name="applicant2Age"
                  type="number"
                  inputMode="numeric"
                  min={MIN_AGE}
                  max={MAX_AGE}
                  value={values.applicant2Age}
                  onChange={(event) => {
                    update('applicant2Age', event.target.value)
                  }}
                />
              </Field>

              <Field
                id="applicant2CoverHistory"
                label="Applicant 2 held hospital cover before"
                info="Each applicant's loading is worked out separately, so one can carry a loading while the other does not."
              >
                <select
                  id="applicant2CoverHistory"
                  name="applicant2CoverHistory"
                  className={selectClass}
                  value={values.applicant2CoverHistory}
                  onChange={(event) => {
                    update(
                      'applicant2CoverHistory',
                      event.target.value as QuoteFormValues['applicant2CoverHistory'],
                    )
                  }}
                >
                  <option value="">Select an answer</option>
                  {COVER_HISTORIES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cover</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            id="hospitalCover"
            label="Hospital cover"
            info="Pays toward treatment as an admitted hospital patient, such as surgery. Higher tiers cover more procedures and cost more. Choose None for extras-only cover."
          >
            <select
              id="hospitalCover"
              name="hospitalCover"
              className={selectClass}
              value={values.hospitalCover}
              onChange={(event) => {
                update('hospitalCover', event.target.value as QuoteFormValues['hospitalCover'])
              }}
            >
              <option value="">Select a hospital cover level</option>
              {HOSPITAL_COVERS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field
            id="extrasCover"
            label="Extras cover"
            info="Pays toward everyday services such as dental, optical and physio. Priced separately from hospital cover and never affected by the Lifetime Health Cover loading."
          >
            <select
              id="extrasCover"
              name="extrasCover"
              className={selectClass}
              value={values.extrasCover}
              onChange={(event) => {
                update('extrasCover', event.target.value as QuoteFormValues['extrasCover'])
              }}
            >
              <option value="">Select an extras cover level</option>
              {EXTRAS_COVERS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            id="paymentFrequency"
            label="Payment frequency"
            info="Paying a year up front saves the insurer admin, so yearly payers receive the annual discount. Monthly payers pay the full premium."
          >
            <select
              id="paymentFrequency"
              name="paymentFrequency"
              className={selectClass}
              value={values.paymentFrequency}
              onChange={(event) => {
                update('paymentFrequency', event.target.value as QuoteFormValues['paymentFrequency'])
              }}
            >
              {PAYMENT_FREQUENCIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field
            id="annualDiscount"
            label="Annual-payment discount %"
            info={`Taken off the yearly total, not the monthly premium. Allowed range is ${MIN_DISCOUNT}% to ${MAX_DISCOUNT}%.`}
            hint={
              isPaidYearly
                ? `Between ${MIN_DISCOUNT}% and ${MAX_DISCOUNT}%.`
                : 'Only yearly payers receive the annual discount.'
            }
          >
            <Input
              id="annualDiscount"
              name="annualDiscount"
              type="number"
              inputMode="decimal"
              min={MIN_DISCOUNT}
              max={MAX_DISCOUNT}
              disabled={!isPaidYearly}
              value={values.annualDiscount}
              onChange={(event) => {
                update('annualDiscount', event.target.value)
              }}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Field id="notes" label="Notes (optional)">
            <Textarea
              id="notes"
              name="notes"
              rows={3}
              value={values.notes}
              onChange={(event) => {
                update('notes', event.target.value)
              }}
            />
          </Field>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
        <Button asChild type="button" variant="outline">
          <Link to="/">Cancel</Link>
        </Button>
      </div>
    </form>
  )
}
