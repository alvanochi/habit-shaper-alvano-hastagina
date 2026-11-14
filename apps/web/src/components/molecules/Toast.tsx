import type { Toast as ToastData } from '../../stores/toast.store.ts'
import { cn } from '../../lib/cn.ts'
import { Button } from '../atoms/Button.tsx'

const toneClasses: Record<ToastData['tone'], string> = {
  success: 'bg-success',
  error: 'bg-danger',
  info: 'bg-surface',
}

export function Toast({ toast, onDismiss }: { toast: ToastData; onDismiss: () => void }) {
  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex animate-toast-in items-center justify-between gap-3 rounded-base border-3 border-ink px-4 py-3 font-bold shadow-brutal',
        toneClasses[toast.tone],
      )}
    >
      <span className="min-w-0">{toast.message}</span>
      <div className="flex shrink-0 gap-2">
        {toast.action && (
          <Button
            size="sm"
            onClick={() => {
              toast.action?.onClick()
              onDismiss()
            }}
          >
            {toast.action.label}
          </Button>
        )}
        <Button size="sm" variant="ghost" aria-label="Dismiss notification" onClick={onDismiss}>
          Close
        </Button>
      </div>
    </div>
  )
}
