import { createFileRoute } from '@tanstack/react-router'

// Route skeleton so typed links resolve; the page is built in the design-to-code step.
export const Route = createFileRoute('/goals')({
  component: () => <main className="p-8 font-bold">Goals</main>,
})
