import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

/**
 * 인증 로직은 lib 에 둔다.
 *
 * 모든 feature 가 "지금 누구인가 · 운영진인가"를 필요로 하는데,
 * 이걸 feature 안에 두면 feature 끼리 서로를 import 하게 되어
 * 단방향 레이어 규칙이 깨진다.
 *
 * 라우트 가드 컴포넌트는 `auth-guards.tsx` 로 분리했다 —
 * 훅과 컴포넌트를 한 파일에 두면 HMR(Fast Refresh)이 동작하지 않는다.
 */

export type Member = Tables<'members'>

export const authKeys = {
  session: ['auth', 'session'] as const,
  me: ['auth', 'me'] as const,
}

/** 현재 로그인 세션. onAuthStateChange 로 캐시를 갱신한다 */
export function useSession() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: authKeys.session,
    queryFn: async (): Promise<Session | null> => {
      const { data, error } = await supabase.auth.getSession()
      if (error) throw error
      return data.session
    },
    staleTime: Infinity,
  })

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      qc.setQueryData(authKeys.session, session)
      qc.invalidateQueries({ queryKey: authKeys.me })
    })
    return () => data.subscription.unsubscribe()
  }, [qc])

  return query
}

/**
 * 로그인한 사용자의 members 행.
 *
 * 계정(auth.users)과 회원(members)은 별개다.
 * 계정은 있는데 members 에 연결되지 않았으면 null 이 된다.
 */
export function useMe() {
  const { data: session } = useSession()

  return useQuery({
    queryKey: authKeys.me,
    enabled: !!session,
    queryFn: async (): Promise<Member | null> => {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('auth_id', session!.user.id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useIsAdmin() {
  const { data: me } = useMe()
  return me?.role === 'admin'
}

/**
 * 로그아웃.
 *
 * 캐시를 비우지 않으면 다른 계정으로 다시 로그인했을 때 이전 사용자가
 * 보던 데이터가 잠깐 그대로 보인다. 세션을 끊는 것과 화면에서 지우는 것은
 * 별개의 일이라 둘 다 해줘야 한다.
 */
export function useSignOut() {
  const qc = useQueryClient()

  return async () => {
    await supabase.auth.signOut()
    qc.clear()
    resetClientState()
  }
}

/**
 * 로그인 사용자에 묶인 클라이언트 상태를 비운다.
 *
 * Zustand 스토어는 React Query 캐시와 달리 `qc.clear()` 로 지워지지 않는다.
 * 여기에 등록해두면 로그아웃이 한 곳에서 전부 정리한다.
 */
const clientStateResets = new Set<() => void>()

export function registerClientStateReset(reset: () => void) {
  clientStateResets.add(reset)
}

function resetClientState() {
  for (const reset of clientStateResets) reset()
}

export async function signInWithPassword(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}
