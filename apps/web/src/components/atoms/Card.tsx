import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn.ts'

export type CardTone = 'surface' | 'build' | 'break' | 'success' | 'primary' | 'secondary'

const toneClasses: Record<CardTone, string> = {
  surface: 'bg-surface',
  build: 'bg-primary-soft',
  break: 'bg-secondary-soft',
  success: 'bg-success',
  primary: 'bg-primary',
  secondary: 'bg-secondary',
}

export interface CardProps extends HTMLAttributes<HTMLElement> {
  tone?: CardTone
  /** Lifts on hover; use for cards that are themselves a link or hold the main action. */
  interactive?: boolean
  as?: 'div' | 'article' | 'section'
}

export function Card({
  tone = 'surface',
  interactive = false,
  as: Element = 'div',
  className,
  ...props
}: CardProps) {
  return (
    <Element
      className={cn(
        'min-w-0 rounded-base border-3 border-ink p-5 shadow-brutal',
        toneClasses[tone],
        interactive && 'lift',
        className,
      )}
      {...props}
    />
  )
}
