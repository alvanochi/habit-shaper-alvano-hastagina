import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn.ts'

const fieldClasses = (invalid?: boolean) =>
  cn(
    'w-full rounded-base border-3 bg-surface px-3 py-2.5 text-base text-ink shadow-brutal transition-shadow',
    'placeholder:text-muted/70 focus:shadow-brutal-md',
    invalid ? 'animate-shake border-danger' : 'border-ink',
  )

type WithInvalid = { invalid?: boolean }

export function Input({
  invalid,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & WithInvalid) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(fieldClasses(invalid), className)}
      {...props}
    />
  )
}

export function Textarea({
  invalid,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & WithInvalid) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(fieldClasses(invalid), 'min-h-24 resize-y', className)}
      {...props}
    />
  )
}

export function Select({
  invalid,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & WithInvalid) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(fieldClasses(invalid), 'cursor-pointer', className)}
      {...props}
    >
      {children}
    </select>
  )
}
