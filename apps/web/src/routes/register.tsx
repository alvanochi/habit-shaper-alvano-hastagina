import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { RegisterPage } from '../components/pages/AuthPage.tsx'
import { toast } from '../stores/toast.store.ts'

export const Route = createFileRoute('/register')({
  component: RegisterRoute,
})

function RegisterRoute() {
  const navigate = useNavigate()
  return (
    <RegisterPage
      onSubmit={async () => {
        toast.success('Account created (demo).')
        await navigate({ to: '/' })
      }}
    />
  )
}
