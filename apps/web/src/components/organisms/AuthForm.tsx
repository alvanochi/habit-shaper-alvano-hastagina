import { useForm, useStore } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import type { LoginInput, RegisterInput } from '@habit-shaper/shared'
import { loginFormSchema, registerFormSchema, type AuthFormValues } from '../../lib/form-schemas.ts'
import { fieldError } from '../../lib/form.ts'
import { Button } from '../atoms/Button.tsx'
import { Card } from '../atoms/Card.tsx'
import { Input } from '../atoms/Input.tsx'
import { FormField } from '../molecules/FormField.tsx'

const COPY = {
  login: {
    title: 'Log in',
    submit: 'Log in',
    pending: 'Logging in...',
    switchText: 'No account yet?',
    switchLink: 'Create one',
    switchTo: '/register',
  },
  register: {
    title: 'Create account',
    submit: 'Create account',
    pending: 'Creating account...',
    switchText: 'Already have an account?',
    switchLink: 'Log in',
    switchTo: '/login',
  },
} as const

/** Login and register share one card; register adds a confirmation field. */
export function AuthForm({
  mode,
  formError,
  serverErrors,
  onSubmit,
}: {
  mode: 'login' | 'register'
  /** Message for the whole form, e.g. "Email or password is incorrect." */
  formError?: string | undefined
  serverErrors?: Record<string, string[]>
  onSubmit: (values: LoginInput | RegisterInput) => Promise<unknown>
}) {
  const copy = COPY[mode]
  const schema = mode === 'login' ? loginFormSchema : registerFormSchema
  const defaultValues: AuthFormValues = { email: '', password: '', confirmPassword: '' }
  const form = useForm({
    defaultValues,
    validators: { onChange: schema, onSubmit: schema },
    onSubmit: async ({ value }) => {
      const { email, password } = schema.parse(value)
      await onSubmit({ email, password })
    },
  })
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0)

  return (
    <Card className="grid gap-6 p-6 shadow-duo-primary sm:p-8">
      <h2 className="text-2xl font-extrabold uppercase">{copy.title}</h2>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        {formError && (
          <p
            role="alert"
            className="rounded-base border-3 border-ink bg-danger px-3 py-2 font-bold"
          >
            {formError}
          </p>
        )}

        <form.Field name="email">
          {(field) => (
            <FormField
              label="Email"
              error={fieldError(field, { submitted, serverErrors, name: 'email' })}
            >
              {(control) => (
                <Input
                  {...control}
                  type="email"
                  autoComplete="email"
                  autoFocus
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              )}
            </FormField>
          )}
        </form.Field>

        <form.Field name="password">
          {(field) => (
            <FormField
              label="Password"
              hint={mode === 'register' ? 'At least 8 characters.' : undefined}
              error={fieldError(field, { submitted, serverErrors, name: 'password' })}
            >
              {(control) => (
                <Input
                  {...control}
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              )}
            </FormField>
          )}
        </form.Field>

        {mode === 'register' && (
          <form.Field name="confirmPassword">
            {(field) => (
              <FormField label="Confirm password" error={fieldError(field, { submitted })}>
                {(control) => (
                  <Input
                    {...control}
                    type="password"
                    autoComplete="new-password"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                  />
                )}
              </FormField>
            )}
          </form.Field>
        )}

        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              variant="primary"
              block
              loading={isSubmitting}
              loadingLabel={copy.pending}
            >
              {copy.submit}
            </Button>
          )}
        </form.Subscribe>
      </form>
      <p className="text-sm">
        {copy.switchText}{' '}
        <Link to={copy.switchTo} className="font-bold underline decoration-3 underline-offset-4">
          {copy.switchLink}
        </Link>
      </p>
    </Card>
  )
}
