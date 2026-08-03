import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { DEFAULT_SKILL, DIVERSITY_WINDOW_SESSIONS } from '@/config/constants'
import { encounterKey, type Candidate, type PairConstraint } from '@/lib/matching/types'
import type { Tables } from '@/types/database'

export type Member = Tables<'members'>
export type Round = Tables<'rounds'>
export type Match = Tables<'matches'>

export const roundKeys = {
  members: ['round', 'members'] as const,
  stats: ['round', 'stats'] as const,
  playRates: (date: string) => ['round', 'play-rates', date] as const,
  pairs: ['round', 'pairs'] as const,
  encounters: ['round', 'encounters'] as const,
  todayRounds: (date: string) => ['round', 'today', date] as const,
}

/** 활동 중인 회원 (게스트 포함) */
export function useActiveMembers() {
  return useQuery({
    queryKey: roundKeys.members,
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('active', true)
        .order('name')
      if (error) throw error
      return data
    },
  })
}

/** 실력점수 (shrinkage 적용된 값) */
export function useSkills() {
  return useQuery({
    queryKey: roundKeys.stats,
    queryFn: async (): Promise<Map<string, number>> => {
      const { data, error } = await supabase.from('member_stats').select('member_id, skill')
      if (error) throw error
      const map = new Map<string, number>()
      for (const row of data) {
        if (row.member_id) map.set(row.member_id, row.skill ?? DEFAULT_SKILL)
      }
      return map
    },
  })
}

export type PlayRate = { playRate: number; idleRounds: number }

/** 그날 출전율. 아직 명단에 오른 적 없으면 행이 없다 */
export function usePlayRates(date: string) {
  return useQuery({
    queryKey: roundKeys.playRates(date),
    queryFn: async (): Promise<Map<string, PlayRate>> => {
      const { data, error } = await supabase.rpc('daily_play_rates', { p_date: date })
      if (error) throw error
      return new Map(
        data.map((r) => [r.member_id, { playRate: r.play_rate, idleRounds: r.idle_rounds }]),
      )
    },
  })
}

/** 고정 페어 — 영구 페어 + 오늘 라운드 페어 */
export function useFixedPairs() {
  return useQuery({
    queryKey: roundKeys.pairs,
    queryFn: async (): Promise<PairConstraint[]> => {
      const { data, error } = await supabase.from('fixed_pairs').select('member_a, member_b')
      if (error) throw error
      return data.map((p) => ({ a: p.member_a, b: p.member_b }))
    },
  })
}

/** 최근 3세션 만남 횟수 */
export function useEncounters() {
  return useQuery({
    queryKey: roundKeys.encounters,
    queryFn: async (): Promise<Map<string, number>> => {
      const { data, error } = await supabase.rpc('recent_encounters', {
        p_sessions: DIVERSITY_WINDOW_SESSIONS,
      })
      if (error) throw error
      // 엔진과 같은 키 규칙으로 정규화한다
      return new Map(data.map((r) => [encounterKey(r.member_a, r.member_b), r.cnt]))
    },
  })
}

export type RoundWithMatches = Round & { matches: Match[]; rosterIds: string[] }

/** 오늘의 라운드 (매치 · 명단 포함), 최신순 */
export function useTodayRounds(date: string) {
  return useQuery({
    queryKey: roundKeys.todayRounds(date),
    queryFn: async (): Promise<RoundWithMatches[]> => {
      const { data: rounds, error } = await supabase
        .from('rounds')
        .select('*')
        .eq('play_date', date)
        .order('seq', { ascending: false })
      if (error) throw error
      if (rounds.length === 0) return []

      const ids = rounds.map((r) => r.id)

      const [matchesRes, rostersRes] = await Promise.all([
        supabase.from('matches').select('*').in('round_id', ids).order('court_no'),
        supabase.from('round_rosters').select('round_id, member_id').in('round_id', ids),
      ])
      if (matchesRes.error) throw matchesRes.error
      if (rostersRes.error) throw rostersRes.error

      return rounds.map((r) => ({
        ...r,
        matches: matchesRes.data.filter((m) => m.round_id === r.id),
        rosterIds: rostersRes.data.filter((x) => x.round_id === r.id).map((x) => x.member_id),
      }))
    },
  })
}

/** 매칭 엔진 입력값 조립 */
export function buildCandidates(
  members: Member[],
  selectedIds: Set<string>,
  skills: Map<string, number> | undefined,
  playRates: Map<string, PlayRate> | undefined,
): Candidate[] {
  return members
    .filter((m) => selectedIds.has(m.id))
    .map((m) => ({
      memberId: m.id,
      skill: skills?.get(m.id) ?? DEFAULT_SKILL,
      playRate: playRates?.get(m.id)?.playRate ?? 0,
      idleRounds: playRates?.get(m.id)?.idleRounds ?? 0,
      isGuest: m.is_guest,
    }))
}
