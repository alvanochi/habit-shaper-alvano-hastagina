import { useUiStore } from '../../stores/ui.store.ts'
import { Button } from '../atoms/Button.tsx'
import { Modal } from './Modal.tsx'

/** The single confirm dialog behind `useUiStore.getState().confirm(...)`. Mounted once in the app layout. */
export function ConfirmDialog() {
  const request = useUiStore((state) => state.confirmRequest)
  const answer = useUiStore((state) => state.answerConfirm)

  return (
    <Modal open={request !== null} onClose={() => answer(false)} title={request?.title ?? ''}>
      <p>{request?.message}</p>
      <div className="flex flex-wrap justify-end gap-3">
        <Button onClick={() => answer(false)}>Cancel</Button>
        <Button
          variant={request?.tone === 'primary' ? 'primary' : 'danger'}
          onClick={() => answer(true)}
        >
          {request?.confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
