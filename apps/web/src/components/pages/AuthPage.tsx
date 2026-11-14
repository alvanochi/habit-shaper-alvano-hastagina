import type { LoginInput, RegisterInput } from '@habit-shaper/shared'
import { AuthForm } from '../organisms/AuthForm.tsx'
import { AuthLayout } from '../templates/AuthLayout.tsx'

export interface AuthPageProps {
  formError?: string | undefined
  serverErrors?: Record<string, string[]>
  onSubmit: (values: LoginInput | RegisterInput) => Promise<unknown>
}

export function LoginPage(props: AuthPageProps) {
  return (
    <AuthLayout>
      <AuthForm mode="login" {...props} />
    </AuthLayout>
  )
}

export function RegisterPage(props: AuthPageProps) {
  return (
    <AuthLayout>
      <AuthForm mode="register" {...props} />
    </AuthLayout>
  )
}
