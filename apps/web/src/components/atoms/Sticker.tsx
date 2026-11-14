import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../lib/cn.ts'

export type StickerTone = 'build' | 'break' | 'goal' | 'success' | 'neutral'

const toneClasses: Record<StickerTone, string> = {
  build: 'bg-primary',
  break: 'bg-secondary',
  goal: 'bg-accent',
  success: 'bg-success',
  neutral: 'bg-surface',
}

// Break stickers lean the other way so build and break read differently even side by side.
const defaultTilt: Record<StickerTone, string> = {
  build: '-3deg',
  break: '3deg',
  goal: '-2deg',
  success: '2deg',
  neutral: '-2deg',
}

/** Tilted text badge (no icons): marks a habit type or a status. Wiggles on hover. */
export function Sticker({
  tone = 'neutral',
  tilt,
  className,
  children,
}: {
  tone?: StickerTone
  tilt?: string
  className?: string
  children: ReactNode
}) {
  return (
    <span
      style={{ '--tilt': tilt ?? defaultTilt[tone] } as CSSProperties}
      className={cn(
        'inline-block shrink-0 rotate-(--tilt) rounded-full border-2 border-ink px-2.5 py-1 text-xs leading-none font-bold tracking-wider uppercase shadow-brutal-sm hover:animate-wiggle',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
