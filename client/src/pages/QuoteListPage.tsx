import { useEffect, useState } from 'react'
import { FileTextIcon, PencilIcon, PlusIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DeleteQuoteDialog } from '@/components/DeleteQuoteDialog'
import { IconAction } from '@/components/IconAction'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Saved quotes</h1>
        <p className="text-muted-foreground text-sm">
          {quotes.length === 0
            ? 'Every quote is priced and explained line by line.'
            : `${String(quotes.length)} quote${quotes.length === 1 ? '' : 's'}, all priced from the same rules.`}
        </p>
      </div>

      {error !== null && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading && <p className="text-muted-foreground text-sm">Loading quotes…</p>}

      {!isLoading && quotes.length === 0 && error === null && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <span className="bg-muted text-muted-foreground flex size-11 items-center justify-center rounded-full">
              <FileTextIcon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-medium">No quotes yet</p>
              <p className="text-muted-foreground text-sm">
                Create one to see the premium broken down line by line.
              </p>
            </div>
            <Button asChild className="mt-1">
              <Link to="/quotes/new">
                <PlusIcon className="size-4" aria-hidden="true" />
                Create your first quote
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && quotes.length > 0 && (
        <Card className="overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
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
                    <Link
                      to={`/quotes/${String(quote.id)}`}
                      className="hover:text-primary underline-offset-4 hover:underline"
                    >
                      {quote.customerName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{quote.coverType}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{quote.paymentFrequency}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatCurrency(quote.monthlyPremium)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDate(quote.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <IconAction label="View breakdown">
                        <Button asChild variant="ghost" size="icon" aria-label="View breakdown">
                          <Link to={`/quotes/${String(quote.id)}`}>
                            <FileTextIcon className="size-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      </IconAction>

                      <IconAction label="Edit quote">
                        <Button asChild variant="ghost" size="icon" aria-label="Edit quote">
                          <Link to={`/quotes/${String(quote.id)}/edit`}>
                            <PencilIcon className="size-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      </IconAction>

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
        </Card>
      )}
    </section>
  )
}
