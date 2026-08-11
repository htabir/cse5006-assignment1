// The union types derive from these lists so the runtime and compile-time values cannot drift.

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

// Age range the brief allows.
export const MIN_AGE = 18
export const MAX_AGE = 100

// Discount range, in percent.
export const MIN_DISCOUNT = 0
export const MAX_DISCOUNT = 10

// Applicant 2 is null rather than optional: Single genuinely has no second applicant.
export type PricingInput = {
  coverType: CoverType
  applicant1Age: number
  applicant1CoverHistory: CoverHistory
  applicant2Age: number | null
  applicant2CoverHistory: CoverHistory | null
  hospitalCover: HospitalCover
  extrasCover: ExtrasCover
  paymentFrequency: PaymentFrequency
  annualDiscount: number
}

// A quote as the user supplies it.
export type QuoteInput = PricingInput & {
  customerName: string
  notes: string | null
}

// Column names match the schema; conversion happens at the route.
export type QuoteRow = {
  id: number
  customer_name: string
  cover_type: CoverType
  applicant1_age: number
  applicant1_cover_history: CoverHistory
  applicant2_age: number | null
  applicant2_cover_history: CoverHistory | null
  hospital_cover: HospitalCover
  extras_cover: ExtrasCover
  payment_frequency: PaymentFrequency
  annual_discount: number
  notes: string | null
  created_at: string
}
