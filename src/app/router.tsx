import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AdminRoute, ProtectedRoute } from '@/lib/auth-guards'

/**
 * 라우트마다 별도 청크로 쪼갠다.
 *
 * 관리 화면은 운영진 5명만 쓰는데, 분할하지 않으면 회원 27명 전원이
 * 첫 진입에서 그 코드까지 내려받는다. 모바일에서 체감되는 낭비다.
 *
 * 레이아웃(root)은 모든 화면의 껍데기이므로 분할하지 않는다 —
 * 쪼개면 첫 페인트가 한 단계 늦어지기만 한다.
 */
import AppRoot from './routes/app/root'

const LoginRoute = lazy(() => import('./routes/login'))
const RoundRoute = lazy(() => import('./routes/app/round'))
const RankingRoute = lazy(() => import('./routes/app/ranking'))
const AdminRoute_ = lazy(() => import('./routes/app/admin'))

function Fallback() {
  return <div className="px-4 py-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Fallback />}>{children}</Suspense>
}

export function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Lazy>
            <LoginRoute />
          </Lazy>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppRoot />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/round" replace />} />
        <Route
          path="/round"
          element={
            <Lazy>
              <RoundRoute />
            </Lazy>
          }
        />
        <Route
          path="/ranking"
          element={
            <Lazy>
              <RankingRoute />
            </Lazy>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <Lazy>
                <AdminRoute_ />
              </Lazy>
            </AdminRoute>
          }
        />
        <Route path="*" element={<Navigate to="/round" replace />} />
      </Route>
    </Routes>
  )
}
