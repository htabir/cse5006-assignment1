import type {
  CoverHistory,
  CoverType,
  ExtrasCover,
  HospitalCover,
  PaymentFrequency,
  Quote,
  QuoteRequestBody,
} from './types'

// Every field is a string because that is what an input holds.
export type QuoteFormValues = {
  customerName: string
  coverType: CoverType | ''
  applicant1Age: string
  applicant1CoverHistory: CoverHistory | ''
  applicant2Age: string
  applicant2CoverHistory: CoverHistory | ''
  hospitalCover: HospitalCover | ''
  extrasCover: ExtrasCover | ''
  paymentFrequency: PaymentFrequency
  annualDiscount: string
  notes: string
}

// Starts on the first real cover level, since neither cover is not a policy.
export const EMPTY_QUOTE_FORM: QuoteFormValues = {
  customerName: '',
  coverType: '',
  applicant1Age: '',
  applicant1CoverHistory: '',
  applicant2Age: '',
  applicant2CoverHistory: '',
  hospitalCover: 'Basic',
  extrasCover: 'Basic',
  paymentFrequency: 'Monthly',
  annualDiscount: '0',
  notes: '',
}

// A select's value is a plain string, so check it against the options.
export function toOption<T extends string>(value: string, allowed: readonly T[]): T | '' {
  return allowed.some((option) => option === value) ? (value as T) : ''
}

export function needsApplicant2(coverType: CoverType | ''): boolean {
  return coverType === 'Couple' || coverType === 'Family'
}

// Loads a saved quote back into the form.
export function toFormValues(quote: Quote): QuoteFormValues {
  return {
    customerName: quote.customerName,
    coverType: quote.coverType,
    applicant1Age: String(quote.applicant1Age),
    applicant1CoverHistory: quote.applicant1CoverHistory,
    applicant2Age: quote.applicant2Age === null ? '' : String(quote.applicant2Age),
    applicant2CoverHistory: quote.applicant2CoverHistory ?? '',
    hospitalCover: quote.hospitalCover,
    extrasCover: quote.extrasCover,
    paymentFrequency: quote.paymentFrequency,
    annualDiscount: String(quote.annualDiscount),
    notes: quote.notes ?? '',
  }
}

// Unmade selections are sent as they are; the server decides what is valid.
export function toRequestBody(values: QuoteFormValues): QuoteRequestBody {
  const secondApplicant = needsApplicant2(values.coverType)

  return {
    customerName: values.customerName.trim(),
    coverType: values.coverType,
    applicant1Age: values.applicant1Age,
    applicant1CoverHistory: values.applicant1CoverHistory,
    // Cleared so a stale age cannot be submitted for Single cover.
    applicant2Age: secondApplicant ? values.applicant2Age : '',
    applicant2CoverHistory: secondApplicant ? values.applicant2CoverHistory : '',
    hospitalCover: values.hospitalCover,
    extrasCover: values.extrasCover,
    paymentFrequency: values.paymentFrequency,
    annualDiscount: values.annualDiscount,
    notes: values.notes.trim() === '' ? null : values.notes.trim(),
  }
}
