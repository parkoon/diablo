import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { MatchingResult } from '@/lib/matching/types'
import { roundKeys } from './get-round-data'

function useInvalidateRound(date: string) {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: roundKeys.todayRounds(date) })
    qc.invalidateQueries({ queryKey: roundKeys.playRates(date) })
    qc.invalidateQueries({ queryKey: roundKeys.stats })
    qc.invalidateQueries({ queryKey: roundKeys.encounters })
  }
}

/**
 * 라운드 확정 — rounds · round_rosters · matches 를 함께 만든다.
 *
 * 명단(roster)에는 **휴식 인원까지 전부** 넣는다.
 * 명단에 오른 횟수가 출전율의 분모이기 때문이다.
 */
export function useCreateRound(date: string) {
  const invalidate = useInvalidateRound(date)

  return useMutation({
    mutationFn: async ({
      seq,
      rosterIds,
      result,
    }: {
      seq: number
      rosterIds: string[]
      result: MatchingResult
    }) => {
      const { data: round, error: roundErr } = await supabase
        .from('rounds')
        .insert({ play_date: date, seq, status: 'confirmed' })
        .select()
        .single()
      if (roundErr) throw roundErr

      const { error: rosterErr } = await supabase
        .from('round_rosters')
        .insert(rosterIds.map((member_id) => ({ round_id: round.id, member_id })))
      if (rosterErr) throw rosterErr

      const { error: matchErr } = await supabase.from('matches').insert(
        result.assignments.map((a) => ({
          round_id: round.id,
          court_no: a.courtNo,
          a1: a.teamA[0],
          a2: a.teamA[1],
          b1: a.teamB[0],
          b2: a.teamB[1],
        })),
      )
      if (matchErr) throw matchErr

      return round
    },
    onSuccess: invalidate,
  })
}

/**
 * 스코어 기록.
 *
 * RLS 가 "참가자 본인 + scheduled 상태"만 통과시킨다.
 * 권한이 없으면 에러가 아니라 **0행 갱신**으로 조용히 끝나므로,
 * 반환 행 수를 직접 확인해서 사용자에게 알린다.
 */
export function useRecordScore(date: string) {
  const invalidate = useInvalidateRound(date)

  return useMutation({
    mutationFn: async ({
      matchId,
      gamesA,
      gamesB,
    }: {
      matchId: string
      gamesA: number
      gamesB: number
    }) => {
      const { data, error } = await supabase
        .from('matches')
        .update({ games_a: gamesA, games_b: gamesB, status: 'done' })
        .eq('id', matchId)
        .select()

      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('이 매치의 참가자만 기록할 수 있습니다')
      }
      return data[0]
    },
    onSuccess: invalidate,
  })
}

/** 운영진 정정 — 이미 기록된 스코어를 고친다 */
export function useAmendScore(date: string) {
  const invalidate = useInvalidateRound(date)

  return useMutation({
    mutationFn: async ({
      matchId,
      gamesA,
      gamesB,
    }: {
      matchId: string
      gamesA: number
      gamesB: number
    }) => {
      const { data, error } = await supabase
        .from('matches')
        .update({ games_a: gamesA, games_b: gamesB, status: 'done' })
        .eq('id', matchId)
        .select()
      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('운영진만 기록을 수정할 수 있습니다')
      }
      return data[0]
    },
    onSuccess: invalidate,
  })
}
