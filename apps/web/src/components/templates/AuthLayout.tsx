import type { ReactNode } from 'react'
import { Marquee } from '../molecules/Marquee.tsx'

const SLOGANS = ['Build the good', 'Break the bad']

/** Login / register skeleton: slogan strip, a bold hero, and the form card. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <Marquee items={SLOGANS} />
      <main className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <section className="grid gap-6">
          <h1 className="text-[clamp(2.75rem,8vw,5.5rem)] leading-[0.92] font-extrabold tracking-[-0.03em] uppercase">
            <span className="inline-block -rotate-[1.5deg] rounded-xl border-3 border-ink bg-primary px-[0.14em] shadow-duo-secondary">
              Build
            </span>{' '}
            the good.
            <br />
            <span className="mt-3 inline-block rotate-[1.2deg] rounded-xl border-3 border-ink bg-secondary px-[0.14em] shadow-duo-primary">
              Break
            </span>{' '}
            the bad.
          </h1>
          <p className="max-w-[46ch] text-lg">
            Check in once a day. Keep the streak for the habits you want, count clean days for the
            ones you are leaving behind.
          </p>
        </section>
        <section className="w-full max-w-md justify-self-center lg:justify-self-end">
          {children}
        </section>
      </main>
    </div>
  )
}
