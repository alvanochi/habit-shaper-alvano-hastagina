import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn.ts'

export type ButtonVariant = 'primary' | 'secondary' | 'neutral' | 'danger' | 'success' | 'ghost'

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary press',
  secondary: 'bg-secondary press',
  neutral: 'bg-surface press',
  danger: 'bg-danger press',
  success: 'bg-success press',
  ghost:
    'border-transparent bg-transparent shadow-none hover:border-ink hover:bg-surface hover:shadow-brutal-sm',
}

const sizeClasses = {
  md: 'px-4 py-3 text-sm',
  sm: 'px-3 py-2 text-xs',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: keyof typeof sizeClasses
  block?: boolean
  /** Disables the button and swaps the label while a request is in flight. */
  loading?: boolean
  loadingLabel?: string
}

export function Button({
  variant = 'neutral',
  size = 'md',
  block = false,
  loading = false,
  loadingLabel = 'Saving...',
  type = 'button',
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-base border-3 border-ink font-bold tracking-wide text-ink uppercase shadow-brutal',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none',
        variantClasses[variant],
        sizeClasses[size],
        block && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? loadingLabel : children}
    </button>
  )
}
