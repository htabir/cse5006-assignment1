import { formatCurrency, formatPercent } from './format'
import type { Quote, QuoteBreakdown } from './types'

export type ExplanationPart = {
  id: 'cover' | 'hospital' | 'extras' | 'family' | 'total' | 'payment'
  text: string
}

// Built from the figures actually used, so the wording follows the rules.
export function buildExplanation(quote: Quote, breakdown: QuoteBreakdown): ExplanationPart[] {
  const sentences: ExplanationPart[] = []

  const adults = breakdown.adultCount === 1 ? '1 adult' : `${breakdown.adultCount} adults`
  sentences.push({
    id: 'cover',
    text:
      quote.coverType === 'Family'
        ? `This is a Family policy covering ${adults} and any dependent children.`
        : `This is a ${quote.coverType} policy covering ${adults}.`,
  })

  // Per applicant, so a loading shows where it applies.
  if (quote.hospitalCover === 'None') {
    sentences.push({
      id: 'hospital',
      text: 'No hospital cover was selected, so there is no hospital premium to pay.',
    })
  } else {
    const perApplicant = breakdown.applicants.map((applicant) => {
      const base = formatCurrency(applicant.basePrice)
      if (applicant.loadingPercent === 0) {
        return `Applicant ${applicant.applicantNumber} pays the base ${base} with no Lifetime Health Cover loading`
      }
      return (
        `Applicant ${applicant.applicantNumber} pays ${base} plus a ` +
        `${formatPercent(applicant.loadingPercent)} Lifetime Health Cover loading, ` +
        `giving ${formatCurrency(applicant.hospitalPrice)}`
      )
    })

    sentences.push({
      id: 'hospital',
      text:
        `${quote.hospitalCover} hospital cover is priced per adult: ${perApplicant.join('; ')}. ` +
        `Hospital cover totals ${formatCurrency(breakdown.hospitalTotal)} a month.`,
    })
  }

  // Extras are priced separately and never loaded.
  if (quote.extrasCover === 'None') {
    sentences.push({
      id: 'extras',
      text: 'No extras cover was selected, so there is no extras premium to pay.',
    })
  } else {
    sentences.push({
      id: 'extras',
      text:
        `${quote.extrasCover} extras cover is ${formatCurrency(breakdown.extrasPerAdult)} per adult, ` +
        `which for ${adults} comes to ${formatCurrency(breakdown.extrasTotal)} a month. ` +
        'Extras are priced separately from hospital cover and never carry a loading.',
    })
  }

  if (breakdown.familyFee > 0) {
    sentences.push({
      id: 'family',
      text:
        `Family cover adds a flat ${formatCurrency(breakdown.familyFee)} a month for dependent ` +
        'children, however many there are — their ages are not part of the calculation.',
    })
  }

  sentences.push({
    id: 'total',
    text:
      `Together that is ${formatCurrency(breakdown.monthlyPremium)} a month, or ` +
      `${formatCurrency(breakdown.yearlyBeforeDiscount)} over twelve months.`,
  })

  // The one difference between monthly and yearly.
  if (quote.paymentFrequency === 'Yearly') {
    sentences.push({
      id: 'payment',
      text:
        breakdown.discountPercent === 0
          ? 'This quote is paid yearly, but no annual discount was entered, so the yearly total is unchanged.'
          : `Paying yearly earns a ${formatPercent(breakdown.discountPercent)} discount, taking ` +
            `${formatCurrency(breakdown.discountAmount)} off the yearly total and leaving ` +
            `${formatCurrency(breakdown.yearlyAfterDiscount ?? 0)}.`,
    })
  } else {
    sentences.push({
      id: 'payment',
      text:
        'This quote is paid monthly. The annual-payment discount applies only to customers who pay ' +
        'a year up front, so it has not been applied here.',
    })
  }

  return sentences
}
