import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EstimatePanel } from '@/components/EstimatePanel'
import { QuoteForm } from '@/components/QuoteForm'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError, createQuote, getPricing, getQuote, updateQuote } from '@/lib/api'
import {
  EMPTY_QUOTE_FORM,
  toFormValues,
  toRequestBody,
  type QuoteFormValues,
} from '@/lib/quoteForm'
import { validateQuoteForm, type FieldErrors } from '@/lib/quoteValidation'
import type { Pricing } from '@/lib/types'

// One form for creating and editing, so the two cannot drift.
export function QuoteFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const quoteId = id === undefined ? null : Number(id)
  const isEditing = quoteId !== null

  const [values, setValues] = useState<QuoteFormValues>(EMPTY_QUOTE_FORM)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [wasSubmitted, setWasSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pricing, setPricing] = useState<Pricing | null>(null)
  const [isLoading, setIsLoading] = useState(isEditing)
  const [loadError, setLoadError] = useState<string | null>(null)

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

  // When editing, load the saved quote into the form.
  useEffect(() => {
    if (quoteId === null) {
      return
    }

    if (!Number.isInteger(quoteId) || quoteId <= 0) {
      setLoadError('That quote reference is not valid.')
      setIsLoading(false)
      return
    }

    const controller = new AbortController()

    getQuote(quoteId, controller.signal)
      .then((loaded) => {
        setValues(toFormValues(loaded.quote))
        setLoadError(null)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setLoadError(caught instanceof ApiError ? caught.message : 'Could not load this quote.')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [quoteId])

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
      const body = toRequestBody(values)
      const saved = quoteId === null ? await createQuote(body) : await updateQuote(quoteId, body)

      // Straight to the breakdown, where the change is visible.
      navigate(`/quotes/${saved.quote.id}`)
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

  if (isLoading) {
    return <p className="text-muted-foreground">Loading quote…</p>
  }

  if (loadError !== null) {
    return (
      <section className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
        <Button asChild variant="outline">
          <Link to="/">Back to quotes</Link>
        </Button>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isEditing ? 'Edit quote' : 'New quote'}
        </h1>
        <p className="text-muted-foreground text-sm">
          The estimate updates as you go. Nothing is saved until you choose to save it.
        </p>
      </div>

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
          submitLabel={isEditing ? 'Save changes' : 'Save quote'}
          cancelHref={isEditing ? `/quotes/${String(quoteId)}` : '/'}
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
