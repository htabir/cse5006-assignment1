import type { FormEvent, ReactNode, WheelEvent } from 'react'
import {
  CreditCardIcon,
  NotebookPenIcon,
  ShieldIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { FieldInfo } from '@/components/FieldInfo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { needsApplicant2, toOption, type QuoteFormValues } from '@/lib/quoteForm'
import type { FieldErrors } from '@/lib/quoteValidation'
import { describeFields } from '@/lib/fieldLabels'
import { formatCurrency } from '@/lib/format'
import {
  COVER_HISTORIES,
  COVER_TYPES,
  EXTRAS_COVERS,
  HOSPITAL_COVERS,
  MAX_AGE,
  MAX_DISCOUNT,
  MIN_AGE,
  MIN_DISCOUNT,
  PAYMENT_FREQUENCIES,
  type Pricing,
} from '@/lib/types'

type QuoteFormProps = {
  values: QuoteFormValues
  errors: FieldErrors
  outstandingFields: string[]
  pricing: Pricing | null
  submitLabel: string
  cancelHref: string
  isSubmitting: boolean
  formError: string | null
  onChange: (values: QuoteFormValues) => void
  onBlurField: (field: string) => void
  onSubmit: () => void
}

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs ' +
  'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

// Label, control, hint and error, laid out the same way for every field.
function Field({
  id,
  label,
  hint,
  info,
  error,
  required = false,
  children,
}: {
  id: string
  label: string
  hint?: string
  info?: ReactNode
  error?: string | undefined
  required?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex flex-col">
      {/* Fixed heights keep the inputs in both columns on the same line. */}
      <div className="flex min-h-6 items-center gap-1.5">
        <Label htmlFor={id}>
          {label}
          {required && (
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </Label>
        {info !== undefined && <FieldInfo label={label}>{info}</FieldInfo>}
      </div>

      <div className="mt-2">{children}</div>

      <div className="mt-1.5 min-h-8">
        {error !== undefined ? (
          <p id={`${id}-error`} className="text-destructive text-xs">
            {error}
          </p>
        ) : (
          hint !== undefined && <p className="text-muted-foreground text-xs">{hint}</p>
        )}
      </div>
    </div>
  )
}

// Show the price beside the tier.
function coverOptionLabel(option: string, price: number | undefined): string {
  return price === undefined ? option : `${option} — ${formatCurrency(price)} per adult / month`
}

// Stop a scroll gesture from changing a focused number input.
function blurOnWheel(event: WheelEvent<HTMLInputElement>): void {
  event.currentTarget.blur()
}

// Gives assistive technology what the asterisk conveys.
function controlProps(id: string, error: string | undefined, required: boolean) {
  return {
    'aria-required': required,
    ...(error === undefined ? {} : { 'aria-invalid': true, 'aria-describedby': `${id}-error` }),
  }
}

// What the chosen cover type means, in the user's terms.
function coverTypeHint(
  coverType: QuoteFormValues['coverType'],
  familyUpgradeFee: number | null,
): string | undefined {
  switch (coverType) {
    case 'Single':
      return 'One adult.'
    case 'Couple':
      return "Two adults. Applicant 2's age and cover history are required."
    case 'Family': {
      const fee = familyUpgradeFee === null ? '' : ` ${formatCurrency(familyUpgradeFee)}/month`
      return `Two adults plus children. Children's ages are not collected — a flat${fee} covers them.`
    }
    case '':
      return undefined
  }
}

export function QuoteForm({
  values,
  errors,
  outstandingFields,
  pricing,
  submitLabel,
  cancelHref,
  isSubmitting,
  formError,
  onChange,
  onBlurField,
  onSubmit,
}: QuoteFormProps) {
  function update<Field extends keyof QuoteFormValues>(
    field: Field,
    value: QuoteFormValues[Field],
  ): void {
    onChange({ ...values, [field]: value })
  }

  // Switching to Single clears Applicant 2, which has no meaning for one adult.
  function handleCoverTypeChange(coverType: QuoteFormValues['coverType']): void {
    onChange({
      ...values,
      coverType,
      applicant2Age: needsApplicant2(coverType) ? values.applicant2Age : '',
      applicant2CoverHistory: needsApplicant2(coverType) ? values.applicant2CoverHistory : '',
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSubmit()
  }

  const showApplicant2 = needsApplicant2(values.coverType)
  const isPaidYearly = values.paymentFrequency === 'Yearly'

  // Based on every rule, not just the errors currently on screen.
  const hasErrors = outstandingFields.length > 0
  const missingNames = describeFields(outstandingFields)

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <p className="text-muted-foreground text-xs">
        Fields marked <span className="text-destructive">*</span> are required.
      </p>

      {formError !== null && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserIcon className="text-muted-foreground size-4" aria-hidden="true" />
            Customer
          </CardTitle>
        </CardHeader>
        <CardContent className="grid items-start gap-x-6 gap-y-2 sm:grid-cols-2">
          <Field required error={errors['customerName']} id="customerName" label="Customer name">
            <Input
              id="customerName"
              name="customerName"
              onBlur={() => {
                onBlurField('customerName')
              }}
              {...controlProps('customerName', errors['customerName'], true)}
              value={values.customerName}
              onChange={(event) => {
                update('customerName', event.target.value)
              }}
            />
          </Field>

          <Field
            required
            error={errors['coverType']}
            id="coverType"
            label="Cover type"
            hint={coverTypeHint(values.coverType, pricing?.familyUpgradeFee ?? null)}
            info={
              <>
                Single covers one adult and Couple covers two. Family also covers two adults, plus
                any number of dependent children — children are never listed individually, and one
                flat fee covers all of them.
              </>
            }
          >
            <select
              id="coverType"
              name="coverType"
              onBlur={() => {
                onBlurField('coverType')
              }}
              {...controlProps('coverType', errors['coverType'], true)}
              className={selectClass}
              value={values.coverType}
              onChange={(event) => {
                handleCoverTypeChange(toOption(event.target.value, COVER_TYPES))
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
          <CardTitle className="flex items-center gap-2 text-base">
            <UsersIcon className="text-muted-foreground size-4" aria-hidden="true" />
            Applicants
          </CardTitle>
        </CardHeader>
        <CardContent className="grid items-start gap-x-6 gap-y-2 sm:grid-cols-2">
          <Field required error={errors['applicant1Age']} id="applicant1Age" label="Applicant 1 age">
            <Input
              id="applicant1Age"
              name="applicant1Age"
              onBlur={() => {
                onBlurField('applicant1Age')
              }}
              {...controlProps('applicant1Age', errors['applicant1Age'], true)}
              type="number"
              inputMode="numeric"
              onWheel={blurOnWheel}
              min={MIN_AGE}
              max={MAX_AGE}
              value={values.applicant1Age}
              onChange={(event) => {
                update('applicant1Age', event.target.value)
              }}
            />
          </Field>

          <Field
            required
            error={errors['applicant1CoverHistory']}
            id="applicant1CoverHistory"
            label="Applicant 1 cover history"
            info={
              <>
                Lifetime Health Cover loading adds {pricing?.lhcPercentPerYear ?? 2}% to the
                hospital premium for each year past age {pricing?.lhcThresholdAge ?? 30} that
                someone waited before first taking hospital cover. Choose Not sure if the history is unknown — no loading is applied
                and the quote is marked as possibly inaccurate.
              </>
            }
          >
            <select
              id="applicant1CoverHistory"
              name="applicant1CoverHistory"
              onBlur={() => {
                onBlurField('applicant1CoverHistory')
              }}
              {...controlProps('applicant1CoverHistory', errors['applicant1CoverHistory'], true)}
              className={selectClass}
              value={values.applicant1CoverHistory}
              onChange={(event) => {
                update('applicant1CoverHistory', toOption(event.target.value, COVER_HISTORIES))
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
              <Field required error={errors['applicant2Age']} id="applicant2Age" label="Applicant 2 age">
                <Input
                  id="applicant2Age"
                  name="applicant2Age"
                  onBlur={() => {
                    onBlurField('applicant2Age')
                  }}
                  {...controlProps('applicant2Age', errors['applicant2Age'], true)}
                  type="number"
                  inputMode="numeric"
                  onWheel={blurOnWheel}
                  min={MIN_AGE}
                  max={MAX_AGE}
                  value={values.applicant2Age}
                  onChange={(event) => {
                    update('applicant2Age', event.target.value)
                  }}
                />
              </Field>

              <Field
                required
                error={errors['applicant2CoverHistory']}
                id="applicant2CoverHistory"
                label="Applicant 2 cover history"
                info="Each applicant's loading is worked out separately, so one can carry a loading while the other does not."
              >
                <select
                  id="applicant2CoverHistory"
                  name="applicant2CoverHistory"
                  onBlur={() => {
                    onBlurField('applicant2CoverHistory')
                  }}
                  {...controlProps('applicant2CoverHistory', errors['applicant2CoverHistory'], true)}
                  className={selectClass}
                  value={values.applicant2CoverHistory}
                  onChange={(event) => {
                    update('applicant2CoverHistory', toOption(event.target.value, COVER_HISTORIES))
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
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldIcon className="text-muted-foreground size-4" aria-hidden="true" />
            Cover
          </CardTitle>
        </CardHeader>
        <CardContent className="grid items-start gap-x-6 gap-y-2 sm:grid-cols-2">
          <Field
            required
            error={errors['hospitalCover']}
            id="hospitalCover"
            label="Hospital cover"
            info="Pays toward treatment as an admitted hospital patient, such as surgery. Higher tiers cover more procedures and cost more. Choose None for extras-only cover."
          >
            <select
              id="hospitalCover"
              name="hospitalCover"
              onBlur={() => {
                onBlurField('hospitalCover')
              }}
              {...controlProps('hospitalCover', errors['hospitalCover'], true)}
              className={selectClass}
              value={values.hospitalCover}
              onChange={(event) => {
                update('hospitalCover', toOption(event.target.value, HOSPITAL_COVERS))
              }}
            >
              <option value="">Select a hospital cover level</option>
              {HOSPITAL_COVERS.map((option) => (
                <option key={option} value={option}>
                  {coverOptionLabel(option, pricing?.hospitalPrices[option])}
                </option>
              ))}
            </select>
          </Field>

          <Field
            required
            error={errors['extrasCover']}
            id="extrasCover"
            label="Extras cover"
            info="Pays toward everyday services such as dental, optical and physio. Priced separately from hospital cover and never affected by the Lifetime Health Cover loading."
          >
            <select
              id="extrasCover"
              name="extrasCover"
              onBlur={() => {
                onBlurField('extrasCover')
              }}
              {...controlProps('extrasCover', errors['extrasCover'], true)}
              className={selectClass}
              value={values.extrasCover}
              onChange={(event) => {
                update('extrasCover', toOption(event.target.value, EXTRAS_COVERS))
              }}
            >
              <option value="">Select an extras cover level</option>
              {EXTRAS_COVERS.map((option) => (
                <option key={option} value={option}>
                  {coverOptionLabel(option, pricing?.extrasPrices[option])}
                </option>
              ))}
            </select>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCardIcon className="text-muted-foreground size-4" aria-hidden="true" />
            Payment
          </CardTitle>
        </CardHeader>
        <CardContent className="grid items-start gap-x-6 gap-y-2 sm:grid-cols-2">
          <Field
            required
            error={errors['paymentFrequency']}
            id="paymentFrequency"
            label="Payment frequency"
            info="Paying a year up front saves the insurer admin, so yearly payers receive the annual discount. Monthly payers pay the full premium."
          >
            <select
              id="paymentFrequency"
              name="paymentFrequency"
              onBlur={() => {
                onBlurField('paymentFrequency')
              }}
              {...controlProps('paymentFrequency', errors['paymentFrequency'], true)}
              className={selectClass}
              value={values.paymentFrequency}
              onChange={(event) => {
                update('paymentFrequency', toOption(event.target.value, PAYMENT_FREQUENCIES) || 'Monthly')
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
            error={errors['annualDiscount']}
            id="annualDiscount"
            label="Annual discount %"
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
              onBlur={() => {
                onBlurField('annualDiscount')
              }}
              {...controlProps('annualDiscount', errors['annualDiscount'], false)}
              type="number"
              inputMode="decimal"
              onWheel={blurOnWheel}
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
          <CardTitle className="flex items-center gap-2 text-base">
            <NotebookPenIcon className="text-muted-foreground size-4" aria-hidden="true" />
            Notes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Field id="notes" label="Notes">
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

      <div className="space-y-2">
        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting || hasErrors}>
            {isSubmitting ? 'Saving…' : submitLabel}
          </Button>
          <Button asChild type="button" variant="outline">
            <Link to={cancelHref}>Cancel</Link>
          </Button>
        </div>

        {/* Saving is blocked until the form is valid, so it has to say what is missing. */}
        {hasErrors && (
          <p className="text-muted-foreground text-xs">
            {missingNames.length === 0
              ? 'Complete the required fields to save.'
              : `Still needed: ${missingNames.join(', ')}.`}
          </p>
        )}
      </div>
    </form>
  )
}
