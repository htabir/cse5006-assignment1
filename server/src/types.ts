
export type CoverType = 'Single' | 'Couple' | 'Family'
export type CoverHistory = 'Yes' | 'No' | 'Not sure'
export type HospitalCover = 'None' | 'Basic' | 'Bronze' | 'Silver' | 'Gold'
export type ExtrasCover = 'None' | 'Basic' | 'Standard' | 'Premium'
export type PaymentFrequency = 'Monthly' | 'Yearly'

// Age range the brief allows.
export const MIN_AGE = 18
export const MAX_AGE = 100

// Discount range, in percent.
export const MIN_DISCOUNT = 0
export const MAX_DISCOUNT = 10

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
