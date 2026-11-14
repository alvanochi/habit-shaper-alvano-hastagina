import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/cn.ts'
import { Button } from '../atoms/Button.tsx'

const accentShadow = {
  build: 'shadow-duo-primary',
  break: 'shadow-duo-secondary',
  neutral: 'shadow-brutal-lg',
}

const FOCUSABLE =
  'input, select, textarea, button:not([data-modal-close]), [href], [tabindex]:not([tabindex="-1"])'

/**
 * Accessible dialog: rendered in a portal, closes on Escape or backdrop click, moves focus inside
 * on open and gives it back on close, and locks page scroll meanwhile.
 */
export function Modal({
  open,
  onClose,
  title,
  accent = 'neutral',
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  accent?: keyof typeof accentShadow
  children: ReactNode
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    ;(panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel)?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      previouslyFocused?.focus()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-40 grid animate-fade-in place-items-center overflow-y-auto bg-ink/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'grid w-full max-w-lg animate-modal-in gap-5 rounded-[14px] border-3 border-ink bg-surface p-6',
          accentShadow[accent],
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-xl font-extrabold uppercase">
            {title}
          </h2>
          <Button size="sm" data-modal-close onClick={onClose}>
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
