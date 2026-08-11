import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EstimatePanel } from '@/components/EstimatePanel'
import { QuoteForm } from '@/components/QuoteForm'
import { ApiError, createQuote, getPricing } from '@/lib/api'
import { EMPTY_QUOTE_FORM, toRequestBody, type QuoteFormValues } from '@/lib/quoteForm'
import { validateQuoteForm, type FieldErrors } from '@/lib/quoteValidation'
import type { Pricing } from '@/lib/types'

export function QuoteFormPage() {
  const navigate = useNavigate()

  const [values, setValues] = useState<QuoteFormValues>(EMPTY_QUOTE_FORM)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [wasSubmitted, setWasSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pricing, setPricing] = useState<Pricing | null>(null)

  // Prices for the option labels; the form still works without them.
  useEffect(() => {
    const controller = new AbortController()

    getPricing(controller.signal)
      .then(setPricing)
      .catch(() => {
        setPricing(null)
      })

    return () => {
      controller.abort()
    }
  }, [])

  const errors = validateQuoteForm(values)

  // Show a field's error once it has been left, or once saving was attempted.
  const visibleErrors: FieldErrors = { ...serverErrors }
  for (const [field, message] of Object.entries(errors)) {
    if (wasSubmitted || touched[field] === true) {
      visibleErrors[field] = message
    }
  }

  async function handleSubmit(): Promise<void> {
    setWasSubmitted(true)

    // Nothing is sent while the form is invalid.
    if (Object.keys(errors).length > 0) {
      setFormError('Please correct the highlighted fields.')
      return
    }

    setIsSubmitting(true)
    setFormError(null)
    setServerErrors({})

    try {
      const created = await createQuote(toRequestBody(values))
      navigate(`/quotes/${created.quote.id}`)
    } catch (caught: unknown) {
      if (caught instanceof ApiError) {
        setServerErrors(caught.fieldErrors)
        setFormError(caught.message)
      } else {
        setFormError('Could not save this quote.')
      }
      setIsSubmitting(false)
    }
  }

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">New quote</h1>

      {/* The estimate comes first on a narrow screen so it stays in view. */}
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="lg:order-2">
          <EstimatePanel values={values} />
        </div>

        <QuoteForm
          values={values}
          errors={visibleErrors}
          outstandingFields={Object.keys(errors)}
          pricing={pricing}
          submitLabel="Save quote"
          isSubmitting={isSubmitting}
          formError={formError}
          onChange={(next) => {
            setValues(next)
            setServerErrors({})
          }}
          onBlurField={(field) => {
            setTouched((current) => ({ ...current, [field]: true }))
          }}
          onSubmit={() => {
            void handleSubmit()
          }}
        />
      </div>
    </section>
  )
}
