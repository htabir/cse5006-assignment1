import { Link, Outlet } from 'react-router-dom'
import { Button } from '@/components/ui/button'

// Page frame: the header is the same on every route.
export function Layout() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <nav className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="text-lg font-semibold">
            HealthCoverSim
          </Link>
          <Button asChild size="sm">
            <Link to="/quotes/new">New quote</Link>
          </Button>
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
