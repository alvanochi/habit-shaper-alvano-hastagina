import type { ReactNode } from 'react'
import { ConfirmDialog } from '../organisms/ConfirmDialog.tsx'
import { Navbar } from '../organisms/Navbar.tsx'
import { ToastViewport } from '../organisms/ToastViewport.tsx'

/** Shell for every signed-in page: navbar, content column, and the global toast + confirm layers. */
export function AppLayout({
  email,
  onLogout,
  loggingOut,
  children,
}: {
  email: string
  onLogout: () => void
  loggingOut?: boolean
  children: ReactNode
}) {
  return (
    <div className="min-h-dvh">
      <Navbar email={email} onLogout={onLogout} loggingOut={loggingOut ?? false} />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 pt-8 pb-24 sm:px-6">{children}</main>
      <ToastViewport />
      <ConfirmDialog />
    </div>
  )
}
