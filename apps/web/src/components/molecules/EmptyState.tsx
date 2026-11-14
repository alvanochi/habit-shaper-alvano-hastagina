import type { ReactNode } from 'react'
import { Card } from '../atoms/Card.tsx'

/** Shown instead of an empty list: says what goes here and offers the first action. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <Card className="grid justify-items-start gap-3 border-dashed shadow-none">
      <h3 className="text-lg font-bold">{title}</h3>
      {children && <p className="text-muted">{children}</p>}
      {action}
    </Card>
  )
}
