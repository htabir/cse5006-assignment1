import type {
  Pricing,
  QuoteBreakdown,
  QuoteRequestBody,
  QuoteSummary,
  QuoteWithBreakdown,
} from './types'

// Field errors are carried through so the form can show each one under its field.

const API_BASE = '/api/quotes'

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string>

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readError(body: unknown, status: number): ApiError {
  if (isRecord(body)) {
    if (isRecord(body['errors'])) {
      const fieldErrors: Record<string, string> = {}
      for (const [field, message] of Object.entries(body['errors'])) {
        if (typeof message === 'string') {
          fieldErrors[field] = message
        }
      }
      return new ApiError('Please correct the highlighted fields.', status, fieldErrors)
    }

    if (typeof body['error'] === 'string') {
      return new ApiError(body['error'], status)
    }
  }

  return new ApiError('Something went wrong. Please try again.', status)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    })
  } catch (caught: unknown) {
    // An aborted request is not a failure.
    if (init?.signal?.aborted === true) {
      throw caught
    }
    throw new ApiError('Could not reach the server. Is the API running?', 0)
  }

  const body: unknown = response.status === 204 ? undefined : await response.json().catch(() => null)

  if (!response.ok) {
    throw readError(body, response.status)
  }

  // The server owns these shapes and lib/types.ts mirrors them.
  return body as T
}

// Price tables and rule figures for the form.
export function getPricing(signal?: AbortSignal): Promise<Pricing> {
  return request<Pricing>(`${API_BASE}/pricing`, { signal: signal ?? null })
}

export function listQuotes(signal?: AbortSignal): Promise<QuoteSummary[]> {
  return request<QuoteSummary[]>(API_BASE, { signal: signal ?? null })
}

export function getQuote(id: number, signal?: AbortSignal): Promise<QuoteWithBreakdown> {
  return request<QuoteWithBreakdown>(`${API_BASE}/${id}`, { signal: signal ?? null })
}

// Prices a quote without saving it.
export function previewQuote(
  input: QuoteRequestBody,
  signal?: AbortSignal,
): Promise<{ breakdown: QuoteBreakdown }> {
  return request<{ breakdown: QuoteBreakdown }>(`${API_BASE}/preview`, {
    method: 'POST',
    body: JSON.stringify(input),
    signal: signal ?? null,
  })
}

export function createQuote(input: QuoteRequestBody): Promise<QuoteWithBreakdown> {
  return request<QuoteWithBreakdown>(API_BASE, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateQuote(id: number, input: QuoteRequestBody): Promise<QuoteWithBreakdown> {
  return request<QuoteWithBreakdown>(`${API_BASE}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function deleteQuote(id: number): Promise<void> {
  return request<void>(`${API_BASE}/${id}`, { method: 'DELETE' })
}
