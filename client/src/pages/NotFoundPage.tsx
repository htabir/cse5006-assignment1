import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">That page does not exist.</p>
      <Button asChild variant="outline">
        <Link to="/">Back to quotes</Link>
      </Button>
    </section>
  )
}
