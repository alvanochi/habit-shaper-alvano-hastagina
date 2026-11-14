import { Button } from '../atoms/Button.tsx'
import { Card } from '../atoms/Card.tsx'

/** A failed load: says what happened and offers a retry instead of a blank page. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card role="alert" className="grid justify-items-start gap-3 bg-danger/20">
      <h2 className="text-lg font-bold">Could not load this page.</h2>
      <p>{message}</p>
      <Button size="sm" onClick={onRetry}>
        Try again
      </Button>
    </Card>
  )
}
