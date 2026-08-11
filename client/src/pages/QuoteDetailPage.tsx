import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeftIcon, PencilIcon } from 'lucide-react'
import { DeleteQuoteDialog } from '@/components/DeleteQuoteDialog'
import { IconAction } from '@/components/IconAction'
import { ExplanationSheet } from '@/components/ExplanationSheet'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
      <div>
        <IconAction label="Back to quotes">
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground -ml-2">
            <Link to="/">
              <ArrowLeftIcon className="size-4" aria-hidden="true" />
              All quotes
            </Link>
          </Button>
        </IconAction>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">{quote.customerName}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{quote.coverType}</Badge>
            <Badge variant="outline">Paying {quote.paymentFrequency.toLowerCase()}</Badge>
            <span className="text-muted-foreground text-xs">
              Created {formatDate(quote.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <IconAction label="Edit quote">
            <Button asChild variant="outline" size="icon" aria-label="Edit quote">
              <Link to={`/quotes/${String(quote.id)}/edit`}>
                <PencilIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </IconAction>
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

    </section>
  )
}
