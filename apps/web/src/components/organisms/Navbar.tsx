import { Link } from '@tanstack/react-router'
import { Button } from '../atoms/Button.tsx'

const linkClasses =
  'rounded-base border-3 border-transparent px-3 py-2 text-sm font-bold uppercase tracking-wide hover:border-ink hover:bg-surface hover:shadow-brutal-sm'

export function Navbar({
  email,
  onLogout,
  loggingOut = false,
}: {
  email: string
  onLogout: () => void
  loggingOut?: boolean
}) {
  return (
    <header className="border-b-3 border-ink bg-surface">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="-rotate-2 rounded-lg border-3 border-ink bg-primary px-2.5 py-1 text-lg font-extrabold tracking-tight shadow-[3px_3px_0_0_var(--color-ink)] lowercase"
        >
          habit shaper
        </Link>
        <div className="flex gap-1.5">
          <Link
            to="/"
            className={linkClasses}
            activeOptions={{ exact: true }}
            activeProps={{ className: 'border-ink! bg-secondary! shadow-brutal-sm' }}
          >
            Today
          </Link>
          <Link
            to="/goals"
            className={linkClasses}
            activeProps={{ className: 'border-ink! bg-secondary! shadow-brutal-sm' }}
          >
            Goals
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          <span className="max-w-48 truncate text-sm text-muted" title={email}>
            {email}
          </span>
          <Button size="sm" onClick={onLogout} loading={loggingOut} loadingLabel="Logging out...">
            Log out
          </Button>
        </div>
      </nav>
    </header>
  )
}
