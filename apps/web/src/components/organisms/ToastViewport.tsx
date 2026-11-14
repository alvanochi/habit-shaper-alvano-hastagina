import { useEffect } from 'react'
import { useToastStore, type Toast as ToastData } from '../../stores/toast.store.ts'
import { Toast } from '../molecules/Toast.tsx'

// Toasts with an action (Undo) stay longer so there is time to use it.
const durationFor = (toast: ToastData) => (toast.action ? 7000 : 4500)

function TimedToast({ toast }: { toast: ToastData }) {
  const dismiss = useToastStore((state) => state.dismiss)
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), durationFor(toast))
    return () => window.clearTimeout(timer)
  }, [toast, dismiss])
  return <Toast toast={toast} onDismiss={() => dismiss(toast.id)} />
}

/** Bottom-right stack of toasts from the global store. Mounted once in the app layout. */
export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts)
  return (
    <div
      aria-live="polite"
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 grid w-[min(22rem,calc(100vw-2rem))] gap-2.5"
    >
      {toasts.map((toast) => (
        <TimedToast key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
