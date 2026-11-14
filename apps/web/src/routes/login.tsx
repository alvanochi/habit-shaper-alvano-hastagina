import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { LoginPage } from '../components/pages/AuthPage.tsx'
import { toast } from '../stores/toast.store.ts'

export const Route = createFileRoute('/login')({
  component: LoginRoute,
})

function LoginRoute() {
  const navigate = useNavigate()
  return (
    <LoginPage
      onSubmit={async () => {
        toast.success('Welcome back (demo).')
        await navigate({ to: '/' })
      }}
    />
  )
}
