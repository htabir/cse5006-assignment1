import { needsApplicant2, type QuoteFormValues } from './quoteForm'
import { MAX_AGE, MAX_DISCOUNT, MIN_AGE, MIN_DISCOUNT } from './types'

// The messages match the server's word for word, so a problem reads the same either way.

export type FieldErrors = Record<string, string>

function ageError(value: string, label: string): string | null {
  const age = Number(value)
  const isValid = value.trim() !== '' && Number.isInteger(age) && age >= MIN_AGE && age <= MAX_AGE
  return isValid ? null : `${label} must be a whole number between ${MIN_AGE} and ${MAX_AGE}.`
}

// Mirrors the server's pricing check, and decides when an estimate can be shown.
export function validatePricingFields(values: QuoteFormValues): FieldErrors {
  const errors: FieldErrors = {}

  if (values.coverType === '') {
    errors['coverType'] = 'Please select a cover type.'
  }

  const applicant1AgeError = ageError(values.applicant1Age, 'Applicant 1 age')
  if (applicant1AgeError !== null) {
    errors['applicant1Age'] = applicant1AgeError
  }

  if (values.applicant1CoverHistory === '') {
    errors['applicant1CoverHistory'] = "Please select Applicant 1's hospital cover history."
  }

  if (needsApplicant2(values.coverType)) {
    if (values.applicant2Age.trim() === '') {
      errors['applicant2Age'] = `Applicant 2 age is required for ${values.coverType} cover.`
    } else {
      const applicant2AgeError = ageError(values.applicant2Age, 'Applicant 2 age')
      if (applicant2AgeError !== null) {
        errors['applicant2Age'] = applicant2AgeError
      }
    }

    if (values.applicant2CoverHistory === '') {
      errors['applicant2CoverHistory'] =
        `Applicant 2 hospital cover history is required for ${values.coverType} cover.`
    }
  }

  if (values.hospitalCover === '') {
    errors['hospitalCover'] = 'Please select a hospital cover level.'
  }

  if (values.extrasCover === '') {
    errors['extrasCover'] = 'Please select an extras cover level.'
  }

  // Neither cover selected means there is nothing to quote.
  if (values.hospitalCover === 'None' && values.extrasCover === 'None') {
    errors['hospitalCover'] = 'Select at least one cover — hospital, extras, or both.'
  }

  // A blank discount means no discount.
  if (values.annualDiscount.trim() !== '') {
    const discount = Number(values.annualDiscount)
    if (!Number.isFinite(discount) || discount < MIN_DISCOUNT || discount > MAX_DISCOUNT) {
      errors['annualDiscount'] =
        `Annual discount must be between ${MIN_DISCOUNT}% and ${MAX_DISCOUNT}%.`
    }
  }

  return errors
}

// The pricing fields, plus who the quote is for.
export function validateQuoteForm(values: QuoteFormValues): FieldErrors {
  const errors = validatePricingFields(values)

  if (values.customerName.trim() === '') {
    errors['customerName'] = 'Customer name is required.'
  }

  return errors
}

export function isPriceable(values: QuoteFormValues): boolean {
  return Object.keys(validatePricingFields(values)).length === 0
}
