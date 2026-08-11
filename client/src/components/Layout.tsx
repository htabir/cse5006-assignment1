import { PlusIcon, ShieldPlusIcon } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'

// Page frame: the header is the same on every route.
export function Layout() {
  // No point offering it on the page it leads to.
  const isOnNewQuotePage = useLocation().pathname === '/quotes/new'

  return (
    <div className="bg-muted/30 min-h-screen">
      <header className="bg-background/80 sticky top-0 z-10 border-b backdrop-blur-sm">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg">
              <ShieldPlusIcon className="size-4" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-semibold tracking-tight">HealthCoverSim</span>
              <span className="text-muted-foreground text-xs">Quote simulator</span>
            </span>
          </Link>

          {!isOnNewQuotePage && (
            <Button asChild size="sm">
              <Link to="/quotes/new">
                <PlusIcon className="size-4" aria-hidden="true" />
                New quote
              </Link>
            </Button>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
