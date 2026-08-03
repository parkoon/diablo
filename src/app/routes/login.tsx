import { Navigate } from 'react-router'
import { LoginForm } from '@/features/auth/components/login-form'
import { useSession } from '@/lib/auth'

export default function LoginRoute() {
  const { data: session, isPending } = useSession()

  if (isPending) return null
  if (session) return <Navigate to="/round" replace />

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[26rem] flex-col justify-center px-6">
      <h1 className="mb-1 text-2xl font-semibold">테니스 클럽 매칭</h1>
      <p className="mb-8 text-sm text-muted-foreground">계정은 운영진이 발급합니다.</p>
      <LoginForm />
    </div>
  )
}
