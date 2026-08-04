/**
 * 확정 전 클라이언트 상태.
 *
 * 명단 선택과 매칭 결과는 운영진이 확정을 누르기 전까지 여기에 있다.
 * 확정하면 Supabase 로 넘어가고 그때부터 React Query 가 소유한다.
 * @see docs/TECH-SPEC.md §3
 */
import { create } from 'zustand'
import { registerClientStateReset } from '@/lib/auth'
import { buildRound } from '@/lib/matching/engine'
import type { Candidate, MatchingResult, PairConstraint } from '@/lib/matching/types'

type RoundState = {
  /** 명단 체크 상태 */
  selected: Record<string, boolean>
  /** 아직 확정되지 않은 매칭 결과 */
  draft: MatchingResult | null

  toggle: (memberId: string) => void
  setSelection: (memberIds: string[]) => void
  clearSelection: () => void
  runMatching: (
    candidates: Candidate[],
    options?: { pairs?: PairConstraint[]; encounters?: Map<string, number> },
  ) => void
  clearDraft: () => void
  reset: () => void
}

export const useRoundStore = create<RoundState>((set) => ({
  selected: {},
  draft: null,

  toggle: (memberId) =>
    set((s) => ({
      selected: { ...s.selected, [memberId]: !s.selected[memberId] },
      // 명단이 바뀌면 기존 매칭 결과는 무효다
      draft: null,
    })),

  setSelection: (memberIds) =>
    set({
      selected: Object.fromEntries(memberIds.map((id) => [id, true])),
      draft: null,
    }),

  clearSelection: () => set({ selected: {}, draft: null }),

  runMatching: (candidates, options) =>
    set({ draft: buildRound(candidates, options) }),

  clearDraft: () => set({ draft: null }),

  reset: () => set({ selected: {}, draft: null }),
}))

// 로그아웃하면 이 스토어도 함께 비워진다
registerClientStateReset(() => useRoundStore.getState().reset())

export function selectedIdSet(selected: Record<string, boolean>): Set<string> {
  return new Set(Object.entries(selected).filter(([, on]) => on).map(([id]) => id))
}
