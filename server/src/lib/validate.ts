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
  type CoverHistory,
  type PricingInput,
  type QuoteInput,
} from '../types.js'

// Messages are worded for a person: the form shows these same strings.

export type ValidationResult<Value> =
  | { valid: true; value: Value }
  | { valid: false; errors: Record<string, string> }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// An absent field, however it was expressed.
function isMissing(value: unknown): boolean {
  return value === undefined || value === null || value === ''
}

// Form fields arrive as text.
function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }

  return null
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && allowed.some((option) => option === value)
}

function readAge(
  value: unknown,
  field: string,
  label: string,
  errors: Record<string, string>,
): number | null {
  const age = toNumber(value)

  if (age === null || !Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) {
    errors[field] = `${label} must be a whole number between ${MIN_AGE} and ${MAX_AGE}.`
    return null
  }

  return age
}

// The fields that decide the price, so a quote can be priced before it is named.
export function validatePricingInput(body: unknown): ValidationResult<PricingInput> {
  const errors: Record<string, string> = {}

  if (!isRecord(body)) {
    return { valid: false, errors: { form: 'The request body must be a quote object.' } }
  }

  const coverType = isOneOf(body['coverType'], COVER_TYPES) ? body['coverType'] : null
  if (coverType === null) {
    errors['coverType'] = 'Please select a cover type.'
  }

  const applicant1Age = readAge(body['applicant1Age'], 'applicant1Age', 'Applicant 1 age', errors)

  const applicant1CoverHistory = isOneOf(body['applicant1CoverHistory'], COVER_HISTORIES)
    ? body['applicant1CoverHistory']
    : null
  if (applicant1CoverHistory === null) {
    errors['applicant1CoverHistory'] = "Please select Applicant 1's hospital cover history."
  }

  // Couple and Family need a second applicant; Single must not have one.
  const needsApplicant2 = coverType === 'Couple' || coverType === 'Family'
  let applicant2Age: number | null = null
  let applicant2CoverHistory: CoverHistory | null = null

  if (needsApplicant2) {
    if (isMissing(body['applicant2Age'])) {
      errors['applicant2Age'] = `Applicant 2 age is required for ${coverType} cover.`
    } else {
      applicant2Age = readAge(body['applicant2Age'], 'applicant2Age', 'Applicant 2 age', errors)
    }

    if (isOneOf(body['applicant2CoverHistory'], COVER_HISTORIES)) {
      applicant2CoverHistory = body['applicant2CoverHistory']
    } else {
      errors['applicant2CoverHistory'] =
        `Applicant 2 hospital cover history is required for ${coverType} cover.`
    }
  }

  const hospitalCover = isOneOf(body['hospitalCover'], HOSPITAL_COVERS) ? body['hospitalCover'] : null
  if (hospitalCover === null) {
    errors['hospitalCover'] = 'Please select a hospital cover level.'
  }

  const extrasCover = isOneOf(body['extrasCover'], EXTRAS_COVERS) ? body['extrasCover'] : null
  if (extrasCover === null) {
    errors['extrasCover'] = 'Please select an extras cover level.'
  }

  // Neither cover selected means there is nothing to quote.
  if (hospitalCover === 'None' && extrasCover === 'None') {
    errors['hospitalCover'] = 'Select at least one cover — hospital, extras, or both.'
  }

  const paymentFrequency = isOneOf(body['paymentFrequency'], PAYMENT_FREQUENCIES)
    ? body['paymentFrequency']
    : null
  if (paymentFrequency === null) {
    errors['paymentFrequency'] = 'Please select a payment frequency.'
  }

  // A blank discount means no discount.
  const annualDiscount = isMissing(body['annualDiscount']) ? 0 : toNumber(body['annualDiscount'])
  if (annualDiscount === null || annualDiscount < MIN_DISCOUNT || annualDiscount > MAX_DISCOUNT) {
    errors['annualDiscount'] = `Annual discount must be between ${MIN_DISCOUNT}% and ${MAX_DISCOUNT}%.`
  }

  // Repeats the checks above so TypeScript can narrow each field.
  const hasErrors = Object.keys(errors).length > 0
  if (
    hasErrors ||
    coverType === null ||
    applicant1Age === null ||
    applicant1CoverHistory === null ||
    hospitalCover === null ||
    extrasCover === null ||
    paymentFrequency === null ||
    annualDiscount === null
  ) {
    return { valid: false, errors: hasErrors ? errors : { form: 'The quote could not be validated.' } }
  }

  return {
    valid: true,
    value: {
      coverType,
      applicant1Age,
      applicant1CoverHistory,
      applicant2Age,
      applicant2CoverHistory,
      hospitalCover,
      extrasCover,
      paymentFrequency,
      annualDiscount,
    },
  }
}

// The pricing fields, plus who the quote is for.
export function validateQuoteInput(body: unknown): ValidationResult<QuoteInput> {
  const pricing = validatePricingInput(body)
  const errors: Record<string, string> = pricing.valid ? {} : { ...pricing.errors }

  const isBody = isRecord(body)
  const customerName = isBody && typeof body['customerName'] === 'string' ? body['customerName'].trim() : ''
  if (customerName === '') {
    errors['customerName'] = 'Customer name is required.'
  }

  const notes =
    isBody && typeof body['notes'] === 'string' && body['notes'].trim() !== ''
      ? body['notes'].trim()
      : null

  if (!pricing.valid || Object.keys(errors).length > 0) {
    return { valid: false, errors }
  }

  return { valid: true, value: { ...pricing.value, customerName, notes } }
}
