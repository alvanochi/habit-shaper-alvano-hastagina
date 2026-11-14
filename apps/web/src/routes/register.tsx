import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import type { RegisterInput } from '@habit-shaper/shared'
import { RegisterPage } from '../components/pages/AuthPage.tsx'
import { meQueryOptions, useRegister } from '../hooks/useAuth.ts'
import { ApiError, errorMessage } from '../lib/api-client.ts'
import { safeRedirect } from '../lib/optimistic.ts'
import { toast } from '../stores/toast.store.ts'
import { authSearchSchema } from './login.tsx'

export const Route = createFileRoute('/register')({
  validateSearch: authSearchSchema,
  beforeLoad: async ({ context, search }) => {
    const user = await context.queryClient.ensureQueryData(meQueryOptions).catch(() => null)
    if (user) throw redirect({ href: safeRedirect(search.redirect) })
  },
  component: RegisterRoute,
})

function RegisterRoute() {
  const { redirect: target } = Route.useSearch()
  const navigate = useNavigate()
  const register = useRegister()
  const [formError, setFormError] = useState<string>()
  const fieldErrors =
    register.error instanceof ApiError && Object.keys(register.error.details).length > 0
      ? register.error.details
      : undefined

  return (
    <RegisterPage
      formError={formError}
      {...(fieldErrors ? { serverErrors: fieldErrors } : {})}
      onSubmit={async (values) => {
        setFormError(undefined)
        try {
          await register.mutateAsync(values as RegisterInput)
          toast.success('Welcome to Habit Shaper. Add your first habit.')
          await navigate({ href: safeRedirect(target) })
        } catch (error) {
          // A taken email is shown under the email field; other failures above the form.
          if (!(error instanceof ApiError && Object.keys(error.details).length > 0)) {
            setFormError(errorMessage(error))
          }
        }
      }}
    />
  )
}
