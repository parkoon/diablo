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
 * 세 insert 를 클라이언트에서 순차 실행하면 중간 실패 시 매치 없는
 * 유령 라운드가 남고, 그 명단이 출전율의 분모로 잡혀 이후 우선순위를
 * 왜곡한다. 그래서 한 트랜잭션으로 묶는 RPC 를 거친다.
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
      const { data, error } = await supabase.rpc('create_round', {
        p_play_date: date,
        p_seq: seq,
        p_roster_ids: rosterIds,
        p_matches: result.assignments.map((a) => ({
          court_no: a.courtNo,
          a1: a.teamA[0],
          a2: a.teamA[1],
          b1: a.teamB[0],
          b2: a.teamB[1],
        })),
      })
      if (error) throw error
      return data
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
 *
 * 0행의 원인은 두 가지다 — 참가자가 아니거나, 이미 기록됐거나.
 * 둘을 구분할 수 없으므로 양쪽을 모두 안내한다. 동시에 두 명이
 * 기록하면 진 쪽이 이 메시지를 보게 되는데, 폴링이 곧 결과를 채운다.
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
        throw new Error('기록할 수 없습니다 — 이미 기록됐거나 이 매치의 참가자가 아닙니다')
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

/**
 * 미완 매치 처리 — 부상·급 퇴장으로 세트를 끝내지 못한 코트.
 *
 * 전적에 반영되지 않고, 그 코트는 라운드에서 제외된다.
 * 실수로 눌렀을 때 되돌릴 수 있어야 하므로 `scheduled` 복귀도 함께 둔다.
 * @see docs/PLANNING.md §10
 */
export function useSetMatchVoid(date: string) {
  const invalidate = useInvalidateRound(date)

  return useMutation({
    mutationFn: async ({ matchId, voided }: { matchId: string; voided: boolean }) => {
      const { data, error } = await supabase
        .from('matches')
        .update({
          status: voided ? 'void' : 'scheduled',
          games_a: null,
          games_b: null,
        })
        .eq('id', matchId)
        .select()
      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('운영진만 미완 처리를 할 수 있습니다')
      }
      return data[0]
    },
    onSuccess: invalidate,
  })
}
