import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { DEFAULT_SKILL, DIVERSITY_WINDOW_SESSIONS, ROUND_POLL_MS } from '@/config/constants'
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

/**
 * 매칭에 적용할 고정 페어.
 *
 * `scope='round'` 인 페어는 특정 라운드에만 유효하므로 제외한다.
 * 필터가 없으면 다른 라운드용 페어까지 모든 매칭에 끌려 들어온다.
 */
export function useFixedPairs() {
  return useQuery({
    queryKey: roundKeys.pairs,
    queryFn: async (): Promise<PairConstraint[]> => {
      const { data, error } = await supabase
        .from('fixed_pairs')
        .select('member_a, member_b')
        .eq('scope', 'permanent')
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

/**
 * 오늘의 라운드 (매치 · 명단 포함), 최신순.
 *
 * 같은 라운드를 여러 명이 동시에 보고 각자 자기 코트를 기록하므로
 * 주기적으로 다시 읽는다. 이게 없으면 "3면이 다 끝났는지"를
 * 직접 새로고침해야만 알 수 있다.
 */
export function useTodayRounds(date: string) {
  return useQuery({
    queryKey: roundKeys.todayRounds(date),
    refetchInterval: ROUND_POLL_MS,
    refetchOnWindowFocus: true,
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
