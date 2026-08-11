import type {
  CoverHistory,
  CoverType,
  ExtrasCover,
  HospitalCover,
  PricingInput,
} from '../types.js'

// Hospital and extras are priced separately so an LHC loading can never reach extras.

// Base prices per adult, per month.
export const HOSPITAL_PRICES: Record<HospitalCover, number> = {
  None: 0,
  Basic: 90,
  Bronze: 120,
  Silver: 160,
  Gold: 220,
}

export const EXTRAS_PRICES: Record<ExtrasCover, number> = {
  None: 0,
  Basic: 25,
  Standard: 45,
  Premium: 70,
}

// Flat monthly add-on covering dependent children.
export const FAMILY_UPGRADE_FEE = 30

export const LHC_PERCENT_PER_YEAR = 2
export const LHC_THRESHOLD_AGE = 30

// Required wording from the brief.
export const LHC_STATEMENT =
  'Lifetime Health Cover loading applies only to hospital cover. It does not apply to extras cover.'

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

// Round once at the end so the steps in between cannot drift.
function roundToCents(amount: number): number {
  return Math.round(amount * 100) / 100
}

// Family also adds the upgrade fee.
export function adultCount(coverType: CoverType): number {
  switch (coverType) {
    case 'Single':
      return 1
    case 'Couple':
    case 'Family':
      return 2
    default: {
      const unhandled: never = coverType
      throw new Error(`Unhandled cover type: ${String(unhandled)}`)
    }
  }
}

// An unknown history is warned about rather than guessed at.
export function lhcLoading(
  age: number,
  coverHistory: CoverHistory,
  hospitalCover: HospitalCover,
): number {
  if (hospitalCover === 'None') {
    return 0
  }

  if (coverHistory !== 'No') {
    return 0
  }

  if (age <= LHC_THRESHOLD_AGE) {
    return 0
  }

  return (age - LHC_THRESHOLD_AGE) * LHC_PERCENT_PER_YEAR
}

// Wording fixed by the brief.
function unknownHistoryWarning(applicantNumber: number): string {
  return (
    `Applicant ${applicantNumber}: Cover history is unknown — LHC loading has not been applied. ` +
    'This quote may be inaccurate.'
  )
}

function priceApplicant(
  applicantNumber: number,
  age: number,
  coverHistory: CoverHistory,
  hospitalCover: HospitalCover,
): ApplicantBreakdown {
  const basePrice = HOSPITAL_PRICES[hospitalCover]
  const loadingPercent = lhcLoading(age, coverHistory, hospitalCover)

  return {
    applicantNumber,
    age,
    coverHistory,
    loadingPercent,
    basePrice,
    hospitalPrice: roundToCents(basePrice * (1 + loadingPercent / 100)),
  }
}

export function calculateQuote(input: PricingInput): QuoteBreakdown {
  const applicants: ApplicantBreakdown[] = [
    priceApplicant(1, input.applicant1Age, input.applicant1CoverHistory, input.hospitalCover),
  ]

  // Applicant 2 only exists for Couple and Family.
  if (input.applicant2Age !== null && input.applicant2CoverHistory !== null) {
    applicants.push(
      priceApplicant(2, input.applicant2Age, input.applicant2CoverHistory, input.hospitalCover),
    )
  }

  const adults = adultCount(input.coverType)

  const hospitalTotal = applicants.reduce((total, applicant) => total + applicant.hospitalPrice, 0)
  const extrasPerAdult = EXTRAS_PRICES[input.extrasCover]
  const extrasTotal = extrasPerAdult * adults
  const familyFee = input.coverType === 'Family' ? FAMILY_UPGRADE_FEE : 0

  const monthlyPremium = hospitalTotal + extrasTotal + familyFee
  const yearlyBeforeDiscount = monthlyPremium * 12

  // Only yearly payers receive the discount.
  const isPaidYearly = input.paymentFrequency === 'Yearly'
  const discountAmount = isPaidYearly ? yearlyBeforeDiscount * (input.annualDiscount / 100) : 0
  const yearlyAfterDiscount = isPaidYearly ? yearlyBeforeDiscount - discountAmount : null

  const warnings = applicants
    .filter((applicant) => applicant.coverHistory === 'Not sure')
    .map((applicant) => unknownHistoryWarning(applicant.applicantNumber))

  return {
    applicants,
    adultCount: adults,
    hospitalTotal: roundToCents(hospitalTotal),
    extrasPerAdult,
    extrasTotal: roundToCents(extrasTotal),
    familyFee,
    monthlyPremium: roundToCents(monthlyPremium),
    yearlyBeforeDiscount: roundToCents(yearlyBeforeDiscount),
    discountPercent: input.annualDiscount,
    discountAmount: roundToCents(discountAmount),
    yearlyAfterDiscount: yearlyAfterDiscount === null ? null : roundToCents(yearlyAfterDiscount),
    warnings,
    statement: LHC_STATEMENT,
  }
}
