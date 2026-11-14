import { create } from 'zustand'

export type ToastTone = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  message: string
  tone: ToastTone
  /** Optional inline action, e.g. Undo after a relapse. */
  action?: { label: string; onClick: () => void }
}

interface ToastState {
  toasts: Toast[]
  push: (toast: Omit<Toast, 'id'>) => number
  dismiss: (id: number) => void
}

/** At most this many toasts on screen; the oldest goes first. */
const MAX_TOASTS = 3
let nextId = 1

/** Global client-only state: toasts can be raised from any hook or component. */
export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  push: (toast) => {
    const id = nextId++
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }].slice(-MAX_TOASTS) }))
    return id
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}))

/** Shorthand usable outside React (mutation callbacks, the API layer). */
export const toast = {
  success: (message: string, action?: Toast['action']) =>
    useToastStore.getState().push({ message, tone: 'success', ...(action ? { action } : {}) }),
  error: (message: string) => useToastStore.getState().push({ message, tone: 'error' }),
  info: (message: string) => useToastStore.getState().push({ message, tone: 'info' }),
}
