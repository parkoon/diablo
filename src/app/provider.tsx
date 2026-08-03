import { useState, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v8'
import { createQueryClient } from '@/lib/react-query'

/**
 * 앱 전역 프로바이더.
 *
 * 상태 도구의 경계는 기술 스펙 §3 참조.
 *   React Query — Supabase 서버 상태
 *   Zustand     — 확정 전 클라이언트 상태
 *   nuqs        — URL 로 공유·복원할 상태
 */
export function AppProvider({ children }: { children: ReactNode }) {
  // StrictMode 의 이중 렌더에서 클라이언트가 새로 만들어지지 않도록 state 로 잡는다
  const [queryClient] = useState(createQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <NuqsAdapter>{children}</NuqsAdapter>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
