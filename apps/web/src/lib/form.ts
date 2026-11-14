/** Minimal view of a TanStack Form field, enough to decide which message to show. */
interface FieldLike {
  state: { meta: { errors: unknown[]; isBlurred: boolean } }
}

const messageOf = (error: unknown): string | undefined => {
  if (typeof error === 'string') return error
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return typeof error.message === 'string' ? error.message : undefined
  }
  return undefined
}

/**
 * The message under a field: the client-side zod error once the user has left the field or tried
 * to submit, otherwise the server's error for that field, if any.
 *
 * `submitted` must come from a subscription in the form component
 * (`useStore(form.store, (s) => s.submissionAttempts > 0)`): a field's render prop does not
 * re-render on form-level state, so reading `field.form.state` here would miss the first submit
 * when the field's error already existed from typing.
 */
export const fieldError = (
  field: FieldLike,
  {
    submitted,
    serverErrors,
    name,
  }: { submitted: boolean; serverErrors?: Record<string, string[]> | undefined; name?: string },
): string | undefined => {
  const { errors, isBlurred } = field.state.meta
  const clientError = isBlurred || submitted ? errors.map(messageOf).find(Boolean) : undefined
  return clientError ?? (name ? serverErrors?.[name]?.[0] : undefined)
}
