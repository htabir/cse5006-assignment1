import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'
import {
  calculateQuote,
  EXTRAS_PRICES,
  FAMILY_UPGRADE_FEE,
  HOSPITAL_PRICES,
  LHC_PERCENT_PER_YEAR,
  LHC_THRESHOLD_AGE,
} from '../lib/pricing.js'
import { validatePricingInput, validateQuoteInput } from '../lib/validate.js'
import {
  MAX_AGE,
  MAX_DISCOUNT,
  MIN_AGE,
  MIN_DISCOUNT,
  type QuoteInput,
  type QuoteRow,
} from '../types.js'

// Only the inputs are stored; the premium is calculated on every read.

const SELECT_ALL = `
  SELECT * FROM quotes
  ORDER BY created_at DESC, id DESC
`

const SELECT_BY_ID = `
  SELECT * FROM quotes WHERE id = ?
`

const INSERT_QUOTE = `
  INSERT INTO quotes (
    customer_name, cover_type,
    applicant1_age, applicant1_cover_history,
    applicant2_age, applicant2_cover_history,
    hospital_cover, extras_cover,
    payment_frequency, annual_discount, notes
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`

const UPDATE_QUOTE = `
  UPDATE quotes SET
    customer_name = ?, cover_type = ?,
    applicant1_age = ?, applicant1_cover_history = ?,
    applicant2_age = ?, applicant2_cover_history = ?,
    hospital_cover = ?, extras_cover = ?,
    payment_frequency = ?, annual_discount = ?, notes = ?
  WHERE id = ?
`

const DELETE_QUOTE = `
  DELETE FROM quotes WHERE id = ?
`

// A stored quote as the API returns it.
type QuoteResponse = QuoteInput & {
  id: number
  createdAt: string
}

function toQuoteResponse(row: QuoteRow): QuoteResponse {
  return {
    id: row.id,
    customerName: row.customer_name,
    coverType: row.cover_type,
    applicant1Age: row.applicant1_age,
    applicant1CoverHistory: row.applicant1_cover_history,
    applicant2Age: row.applicant2_age,
    applicant2CoverHistory: row.applicant2_cover_history,
    hospitalCover: row.hospital_cover,
    extrasCover: row.extras_cover,
    paymentFrequency: row.payment_frequency,
    annualDiscount: row.annual_discount,
    notes: row.notes,
    createdAt: row.created_at,
  }
}

// Values in column order.
function toColumnValues(
  input: QuoteInput,
): [string, string, number, string, number | null, string | null, string, string, string, number, string | null] {
  return [
    input.customerName,
    input.coverType,
    input.applicant1Age,
    input.applicant1CoverHistory,
    input.applicant2Age,
    input.applicant2CoverHistory,
    input.hospitalCover,
    input.extrasCover,
    input.paymentFrequency,
    input.annualDiscount,
    input.notes,
  ]
}

// Checked before it reaches a query.
function parseId(value: string | undefined): number | null {
  if (value === undefined) {
    return null
  }

  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function findQuote(id: number): QuoteRow | undefined {
  return db.prepare<[number], QuoteRow>(SELECT_BY_ID).get(id)
}

export const quotesRouter = Router()

// List view: enough to show each quote and its premium.
quotesRouter.get('/', (_request: Request, response: Response) => {
  const rows = db.prepare<[], QuoteRow>(SELECT_ALL).all()

  const quotes = rows.map((row) => {
    const quote = toQuoteResponse(row)
    return {
      id: quote.id,
      customerName: quote.customerName,
      coverType: quote.coverType,
      paymentFrequency: quote.paymentFrequency,
      monthlyPremium: calculateQuote(quote).monthlyPremium,
      createdAt: quote.createdAt,
    }
  })

  response.json(quotes)
})

// Served from the pricing module so the displayed figures are the ones used to price.
quotesRouter.get('/pricing', (_request: Request, response: Response) => {
  response.json({
    hospitalPrices: HOSPITAL_PRICES,
    extrasPrices: EXTRAS_PRICES,
    familyUpgradeFee: FAMILY_UPGRADE_FEE,
    lhcPercentPerYear: LHC_PERCENT_PER_YEAR,
    lhcThresholdAge: LHC_THRESHOLD_AGE,
    minAge: MIN_AGE,
    maxAge: MAX_AGE,
    minDiscount: MIN_DISCOUNT,
    maxDiscount: MAX_DISCOUNT,
  })
})

// Declared before '/:id' so 'preview' is not read as an id.
quotesRouter.post('/preview', (request: Request, response: Response) => {
  const result = validatePricingInput(request.body)
  if (!result.valid) {
    response.status(400).json({ errors: result.errors })
    return
  }

  response.json({ breakdown: calculateQuote(result.value) })
})

quotesRouter.get('/:id', (request: Request, response: Response) => {
  const id = parseId(request.params['id'])
  if (id === null) {
    response.status(400).json({ error: 'Quote id must be a positive whole number.' })
    return
  }

  const row = findQuote(id)
  if (row === undefined) {
    response.status(404).json({ error: 'Quote not found.' })
    return
  }

  const quote = toQuoteResponse(row)
  response.json({ quote, breakdown: calculateQuote(quote) })
})

quotesRouter.post('/', (request: Request, response: Response) => {
  const result = validateQuoteInput(request.body)
  if (!result.valid) {
    response.status(400).json({ errors: result.errors })
    return
  }

  const inserted = db.prepare(INSERT_QUOTE).run(...toColumnValues(result.value))
  const row = findQuote(Number(inserted.lastInsertRowid))
  if (row === undefined) {
    response.status(500).json({ error: 'The quote could not be saved.' })
    return
  }

  const quote = toQuoteResponse(row)
  response.status(201).json({ quote, breakdown: calculateQuote(quote) })
})

quotesRouter.put('/:id', (request: Request, response: Response) => {
  const id = parseId(request.params['id'])
  if (id === null) {
    response.status(400).json({ error: 'Quote id must be a positive whole number.' })
    return
  }

  const result = validateQuoteInput(request.body)
  if (!result.valid) {
    response.status(400).json({ errors: result.errors })
    return
  }

  const updated = db.prepare(UPDATE_QUOTE).run(...toColumnValues(result.value), id)
  if (updated.changes === 0) {
    response.status(404).json({ error: 'Quote not found.' })
    return
  }

  const row = findQuote(id)
  if (row === undefined) {
    response.status(404).json({ error: 'Quote not found.' })
    return
  }

  const quote = toQuoteResponse(row)
  response.json({ quote, breakdown: calculateQuote(quote) })
})

quotesRouter.delete('/:id', (request: Request, response: Response) => {
  const id = parseId(request.params['id'])
  if (id === null) {
    response.status(400).json({ error: 'Quote id must be a positive whole number.' })
    return
  }

  const deleted = db.prepare<[number]>(DELETE_QUOTE).run(id)
  if (deleted.changes === 0) {
    response.status(404).json({ error: 'Quote not found.' })
    return
  }

  response.status(204).end()
})
