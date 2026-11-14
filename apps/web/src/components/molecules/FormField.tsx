import { useId, type ReactNode } from 'react'
import { Label } from '../atoms/Label.tsx'

export interface FieldControlProps {
  id: string
  'aria-invalid': boolean | undefined
  'aria-describedby': string | undefined
  invalid: boolean
}

/**
 * Label + control + hint/error, wired for screen readers. The control is a render prop so any
 * atom (Input, Select, SegmentedControl) gets the right id and aria attributes.
 */
export function FormField({
  label,
  error,
  hint,
  children,
}: {
  label: string
  error?: string | undefined
  hint?: ReactNode
  children: (control: FieldControlProps) => ReactNode
}) {
  const id = useId()
  const messageId = `${id}-message`
  const hasMessage = Boolean(error || hint)

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        invalid: Boolean(error),
        'aria-invalid': error ? true : undefined,
        'aria-describedby': hasMessage ? messageId : undefined,
      })}
      {error ? (
        <p id={messageId} role="alert" className="text-sm font-bold text-danger-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
