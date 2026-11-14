import { create } from 'zustand'
import type { HabitType } from '@habit-shaper/shared'

/** Which form modal is open. Forms are global so any page (or the navbar) can open them. */
export type ModalState =
  | { kind: 'habit-form'; habitId?: number; defaultType?: HabitType }
  | { kind: 'goal-form'; goalId?: number }
  | null

export interface ConfirmRequest {
  title: string
  message: string
  confirmLabel: string
  tone?: 'danger' | 'primary'
}

interface UiState {
  modal: ModalState
  openModal: (modal: Exclude<ModalState, null>) => void
  closeModal: () => void

  confirmRequest: (ConfirmRequest & { resolve: (ok: boolean) => void }) | null
  /** Opens the confirm dialog and resolves with the user's answer: `if (await confirm(...))`. */
  confirm: (request: ConfirmRequest) => Promise<boolean>
  answerConfirm: (ok: boolean) => void
}

export const useUiStore = create<UiState>()((set, get) => ({
  modal: null,
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: null }),

  confirmRequest: null,
  confirm: (request) =>
    new Promise<boolean>((resolve) => {
      get().confirmRequest?.resolve(false) // a newer question cancels an unanswered one
      set({ confirmRequest: { ...request, resolve } })
    }),
  answerConfirm: (ok) => {
    get().confirmRequest?.resolve(ok)
    set({ confirmRequest: null })
  },
}))
