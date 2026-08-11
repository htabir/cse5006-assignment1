
export const COVER_TYPES = ['Single', 'Couple', 'Family'] as const
export const COVER_HISTORIES = ['Yes', 'No', 'Not sure'] as const
export const HOSPITAL_COVERS = ['None', 'Basic', 'Bronze', 'Silver', 'Gold'] as const
export const EXTRAS_COVERS = ['None', 'Basic', 'Standard', 'Premium'] as const
export const PAYMENT_FREQUENCIES = ['Monthly', 'Yearly'] as const

export type CoverType = (typeof COVER_TYPES)[number]
export type CoverHistory = (typeof COVER_HISTORIES)[number]
export type HospitalCover = (typeof HOSPITAL_COVERS)[number]
export type ExtrasCover = (typeof EXTRAS_COVERS)[number]
export type PaymentFrequency = (typeof PAYMENT_FREQUENCIES)[number]

export const MIN_AGE = 18
export const MAX_AGE = 100
export const MIN_DISCOUNT = 0
export const MAX_DISCOUNT = 10

// The server owns these shapes and lib/types.ts mirrors them.
export const FAMILY_UPGRADE_FEE = 30
export const LHC_PERCENT_PER_YEAR = 2
export const LHC_THRESHOLD_AGE = 30

export type QuoteInput = {
  customerName: string
  coverType: CoverType
  applicant1Age: number
  applicant1CoverHistory: CoverHistory
  applicant2Age: number | null
  applicant2CoverHistory: CoverHistory | null
  hospitalCover: HospitalCover
  extrasCover: ExtrasCover
  paymentFrequency: PaymentFrequency
  annualDiscount: number
  notes: string | null
}

export type Quote = QuoteInput & {
  id: number
  createdAt: string
}

export type QuoteRequestBody = {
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
  notes: string | null
}

export type QuoteSummary = {
  id: number
  customerName: string
  coverType: CoverType
  paymentFrequency: PaymentFrequency
  monthlyPremium: number
  createdAt: string
}

export type ApplicantBreakdown = {
  applicantNumber: number
  age: number
  coverHistory: CoverHistory
  loadingPercent: number
  basePrice: number
  hospitalPrice: number
}

export type QuoteBreakdown = {
  applicants: ApplicantBreakdown[]
  adultCount: number
  hospitalTotal: number
  extrasPerAdult: number
  extrasTotal: number
  familyFee: number
  monthlyPremium: number
  yearlyBeforeDiscount: number
  discountPercent: number
  discountAmount: number
  yearlyAfterDiscount: number | null
  warnings: string[]
  statement: string
}

export type QuoteWithBreakdown = {
  quote: Quote
  breakdown: QuoteBreakdown
}
