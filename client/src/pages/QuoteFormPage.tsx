import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { QuoteForm } from '@/components/QuoteForm'
import { ApiError, createQuote } from '@/lib/api'
import { toRequestBody, type QuoteFormValues } from '@/lib/quoteForm'

export function QuoteFormPage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function handleSubmit(values: QuoteFormValues): Promise<void> {
    setIsSubmitting(true)
    setFormError(null)

    try {
      const created = await createQuote(toRequestBody(values))
      navigate(`/quotes/${created.quote.id}`)
    } catch (caught: unknown) {
      setFormError(caught instanceof ApiError ? caught.message : 'Could not save this quote.')
      setIsSubmitting(false)
    }
  }

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">New quote</h1>

      <QuoteForm
        submitLabel="Save quote"
        isSubmitting={isSubmitting}
        formError={formError}
        onSubmit={(values) => {
          void handleSubmit(values)
        }}
      />
    </section>
  )
}
