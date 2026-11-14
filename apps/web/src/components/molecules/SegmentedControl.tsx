import type { CSSProperties } from 'react'
import { cn } from '../../lib/cn.ts'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  /** Background of the sliding thumb while this option is selected, e.g. 'bg-primary'. */
  thumbClass: string
}

/** Two or more mutually exclusive choices with a thumb that springs to the selected one. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  id,
  'aria-describedby': describedBy,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
  id?: string
  'aria-describedby'?: string | undefined
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const selected = options[index]

  return (
    <div
      id={id}
      role="group"
      aria-describedby={describedBy}
      className={cn(
        'relative grid overflow-hidden rounded-base border-3 border-ink bg-surface shadow-brutal',
        disabled && 'opacity-60',
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-0 left-0 transition-transform duration-240 ease-(--ease-pop)',
          selected?.thumbClass,
        )}
        style={
          {
            width: `${100 / options.length}%`,
            transform: `translateX(${index * 100}%)`,
          } as CSSProperties
        }
      />
      {options.map((option, optionIndex) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'relative px-3 py-3 text-sm font-bold tracking-wide uppercase disabled:cursor-not-allowed',
            optionIndex > 0 && 'border-l-3 border-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
