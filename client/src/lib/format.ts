// Every currency figure goes through here.

const currency = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const date = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function formatCurrency(amount: number): string {
  return currency.format(amount)
}

export function formatPercent(value: number): string {
  return `${value}%`
}

// SQLite stores UTC in a format not every browser parses.
export function formatDate(timestamp: string): string {
  const parsed = new Date(`${timestamp.replace(' ', 'T')}Z`)
  return Number.isNaN(parsed.getTime()) ? timestamp : date.format(parsed)
}
