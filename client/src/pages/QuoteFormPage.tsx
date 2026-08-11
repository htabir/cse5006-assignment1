import { useParams } from 'react-router-dom'

export function QuoteFormPage() {
  const { id } = useParams()
  const isEditing = id !== undefined

  return (
    <section>
      <h1 className="text-2xl font-semibold">{isEditing ? 'Edit quote' : 'New quote'}</h1>
    </section>
  )
}
