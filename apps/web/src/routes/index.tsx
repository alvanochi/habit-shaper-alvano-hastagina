import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { request } from '../lib/api-client.ts'

// Placeholder until the dashboard is built (design-to-code step): proves styling, routing,
// Query and the same-origin API proxy work together.
export const Route = createFileRoute('/')({
  component: FoundationCheck,
})

function FoundationCheck() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => request<{ status: string; database: string }>('GET', '/health'),
  })

  return (
    <main className="mx-auto grid max-w-3xl gap-8 px-4 py-16">
      <h1 className="text-5xl leading-none font-extrabold tracking-tight uppercase sm:text-7xl">
        <span className="inline-block -rotate-2 rounded-xl border-3 border-ink bg-primary px-2 shadow-duo-secondary">
          Build
        </span>{' '}
        the good.
        <br />
        <span className="inline-block rotate-1 rounded-xl border-3 border-ink bg-secondary px-2 shadow-duo-primary">
          Break
        </span>{' '}
        the bad.
      </h1>
      <p className="w-fit rounded-base border-3 border-ink bg-surface px-4 py-3 font-mono shadow-brutal">
        API:{' '}
        {health.isPending
          ? 'checking...'
          : health.isError
            ? 'unreachable'
            : `${health.data.status} / db ${health.data.database}`}
      </p>
    </main>
  )
}
