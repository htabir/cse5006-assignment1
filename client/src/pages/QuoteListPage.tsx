import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DeleteQuoteDialog } from '@/components/DeleteQuoteDialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ApiError, deleteQuote, listQuotes } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/format'
import type { QuoteSummary } from '@/lib/types'

export function QuoteListPage() {
  const [quotes, setQuotes] = useState<QuoteSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    listQuotes(controller.signal)
      .then((loaded) => {
        setQuotes(loaded)
        setError(null)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setError(caught instanceof ApiError ? caught.message : 'Could not load your quotes.')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [])

  async function handleDelete(quote: QuoteSummary): Promise<void> {
    try {
      await deleteQuote(quote.id)
      setQuotes((current) => current.filter((existing) => existing.id !== quote.id))
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : 'Could not delete that quote.')
    }
  }

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Saved quotes</h1>

      {error !== null && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading && <p className="text-muted-foreground">Loading quotes…</p>}

      {!isLoading && quotes.length === 0 && error === null && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-muted-foreground">No quotes yet.</p>
          <Button asChild className="mt-4">
            <Link to="/quotes/new">Create your first quote</Link>
          </Button>
        </div>
      )}

      {!isLoading && quotes.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Cover</TableHead>
              <TableHead>Paying</TableHead>
              <TableHead className="text-right">Monthly premium</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {quotes.map((quote) => (
              <TableRow key={quote.id}>
                <TableCell className="font-medium">
                  <Link to={`/quotes/${quote.id}`} className="underline underline-offset-4">
                    {quote.customerName}
                  </Link>
                </TableCell>
                <TableCell>{quote.coverType}</TableCell>
                <TableCell>{quote.paymentFrequency}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(quote.monthlyPremium)}
                </TableCell>
                <TableCell>{formatDate(quote.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/quotes/${String(quote.id)}`}>View</Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/quotes/${String(quote.id)}/edit`}>Edit</Link>
                    </Button>
                    <DeleteQuoteDialog
                      customerName={quote.customerName}
                      onConfirm={() => {
                        void handleDelete(quote)
                      }}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
