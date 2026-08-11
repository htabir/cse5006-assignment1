import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DeleteQuoteDialog } from '@/components/DeleteQuoteDialog'
import { ExplanationSheet } from '@/components/ExplanationSheet'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ApiError, deleteQuote, getQuote } from '@/lib/api'
import { formatDate } from '@/lib/format'
import type { QuoteWithBreakdown } from '@/lib/types'

export function QuoteDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [data, setData] = useState<QuoteWithBreakdown | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const quoteId = Number(id)
    if (!Number.isInteger(quoteId) || quoteId <= 0) {
      setError('That quote reference is not valid.')
      setIsLoading(false)
      return
    }

    const controller = new AbortController()

    getQuote(quoteId, controller.signal)
      .then((loaded) => {
        setData(loaded)
        setError(null)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setError(caught instanceof ApiError ? caught.message : 'Could not load this quote.')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [id])

  async function handleDelete(): Promise<void> {
    if (data === null) {
      return
    }

    try {
      await deleteQuote(data.quote.id)
      navigate('/')
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : 'Could not delete this quote.')
    }
  }

  if (isLoading) {
    return <p className="text-muted-foreground">Loading quote…</p>
  }

  if (error !== null || data === null) {
    return (
      <section className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>{error ?? 'Could not load this quote.'}</AlertDescription>
        </Alert>
        <Button asChild variant="outline">
          <Link to="/">Back to quotes</Link>
        </Button>
      </section>
    )
  }

  const { quote, breakdown } = data

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{quote.customerName}</h1>
          <p className="text-muted-foreground text-sm">
            {quote.coverType} cover · paying {quote.paymentFrequency.toLowerCase()} · created{' '}
            {formatDate(quote.createdAt)}
          </p>
        </div>

        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/">Back to quotes</Link>
          </Button>
          <Button asChild>
            <Link to={`/quotes/${String(quote.id)}/edit`}>Edit quote</Link>
          </Button>
          <DeleteQuoteDialog
            customerName={quote.customerName}
            onConfirm={() => {
              void handleDelete()
            }}
          />
        </div>
      </div>

      <ExplanationSheet quote={quote} breakdown={breakdown} />

      {quote.notes !== null && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-line">{quote.notes}</p>
          </CardContent>
        </Card>
      )}

      <p className="text-muted-foreground text-xs">
        This is a learning simulator. It is not financial advice and does not reflect any real
        insurer's pricing.
      </p>
    </section>
  )
}
