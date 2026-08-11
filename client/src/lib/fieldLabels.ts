// How each field is named in a sentence, so the form and the estimate word it the same.
export const FIELD_LABELS: Record<string, string> = {
  customerName: 'customer name',
  coverType: 'cover type',
  applicant1Age: 'Applicant 1 age',
  applicant1CoverHistory: "Applicant 1's cover history",
  applicant2Age: 'Applicant 2 age',
  applicant2CoverHistory: "Applicant 2's cover history",
  hospitalCover: 'hospital cover',
  extrasCover: 'extras cover',
  paymentFrequency: 'payment frequency',
  annualDiscount: 'a valid discount',
}

// Turns field names into a readable list.
export function describeFields(fields: string[]): string[] {
  return fields
    .map((field) => FIELD_LABELS[field])
    .filter((label): label is string => label !== undefined)
}
