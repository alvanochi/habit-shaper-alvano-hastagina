import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import type { LoginInput } from '@habit-shaper/shared'
import { LoginPage } from '../components/pages/AuthPage.tsx'
import { meQueryOptions, useLogin } from '../hooks/useAuth.ts'
import { ApiError, errorMessage } from '../lib/api-client.ts'
import { safeRedirect } from '../lib/optimistic.ts'

export const authSearchSchema = z.object({ redirect: z.string().optional().catch(undefined) })

export const Route = createFileRoute('/login')({
  validateSearch: authSearchSchema,
  // Already signed in: skip the form.
  beforeLoad: async ({ context, search }) => {
    const user = await context.queryClient.ensureQueryData(meQueryOptions).catch(() => null)
    if (user) throw redirect({ href: safeRedirect(search.redirect) })
  },
  component: LoginRoute,
})

function LoginRoute() {
  const { redirect: target } = Route.useSearch()
  const navigate = useNavigate()
  const login = useLogin()
  const [formError, setFormError] = useState<string>()
  const fieldErrors =
    login.error instanceof ApiError && Object.keys(login.error.details).length > 0
      ? login.error.details
      : undefined

  return (
    <LoginPage
      formError={formError}
      {...(fieldErrors ? { serverErrors: fieldErrors } : {})}
      onSubmit={async (values) => {
        setFormError(undefined)
        try {
          await login.mutateAsync(values as LoginInput)
          await navigate({ href: safeRedirect(target) })
        } catch (error) {
          // Wrong email or password: one message above the form. Field problems show under fields.
          if (!(error instanceof ApiError && Object.keys(error.details).length > 0)) {
            setFormError(errorMessage(error))
          }
        }
      }}
    />
  )
}
