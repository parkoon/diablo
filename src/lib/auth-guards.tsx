import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useIsAdmin, useMe, useSession, useSignOut } from './auth'

function Loading() {
  return <div className="px-4 py-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
}

/** 로그인하지 않으면 로그인 화면으로 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession()
  const { data: me, isPending: mePending } = useMe()
  const signOut = useSignOut()

  if (isPending) return <Loading />
  if (!session) return <Navigate to="/login" replace />
  if (mePending) return <Loading />

  // 계정은 살아있는데 members 행이 없는 경우 (연결 전이거나 회원이 삭제됨).
  // 로그아웃 버튼이 없으면 사용자가 이 화면에 갇힌다.
  if (!me) {
    return (
      <div className="mx-auto max-w-[26rem] px-6 py-12 text-center">
        <p className="mb-2">회원 정보가 연결되지 않았습니다.</p>
        <p className="mb-6 text-sm text-muted-foreground">운영진에게 문의해 주세요.</p>
        <button
          type="button"
          onClick={signOut}
          className="h-11 rounded-md bg-secondary px-6 text-sm text-secondary-foreground active:bg-muted"
        >
          로그아웃
        </button>
      </div>
    )
  }

  return <>{children}</>
}

/** 운영진이 아니면 라운드 화면으로 되돌린다 */
export function AdminRoute({ children }: { children: ReactNode }) {
  const isAdmin = useIsAdmin()
  const { isPending } = useMe()

  if (isPending) return <Loading />
  if (!isAdmin) return <Navigate to="/round" replace />

  return <>{children}</>
}
