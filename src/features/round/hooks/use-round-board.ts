import { useMemo } from 'react'
import {
  useActiveMembers,
  useTodayRounds,
  type Member,
  type RoundWithMatches,
} from '../api/get-round-data'

export type RoundBoard = {
  members: Member[]
  /** 진행 중인(=가장 최근) 라운드. 오늘 첫 라운드 전이면 undefined */
  current: RoundWithMatches | undefined
  /** 다음 라운드를 편성해야 하는 상태인가 */
  needsNewRound: boolean
  nextSeq: number
  /** 현재 라운드에서 코트에 나가지 않은 명단 인원 */
  restingIds: string[]
  nameOf: (id: string) => string
  isPending: boolean
  error: unknown
}

const EMPTY_MEMBERS: Member[] = []

/**
 * 라운드 화면이 필요로 하는 서버 상태와 파생값을 한곳에 모은다.
 *
 * 화면 컴포넌트가 쿼리 조립·파생 계산·렌더를 모두 떠안으면
 * 어디를 고쳐야 하는지가 흐려진다. 데이터 조립은 여기서 끝낸다.
 */
export function useRoundBoard(date: string): RoundBoard {
  const members = useActiveMembers()
  const rounds = useTodayRounds(date)

  const memberList = members.data ?? EMPTY_MEMBERS

  const nameOf = useMemo(() => {
    const map = new Map(memberList.map((m) => [m.id, m.name]))
    return (id: string) => map.get(id) ?? '(알 수 없음)'
  }, [memberList])

  const current = rounds.data?.[0]

  // 'done'(기록 완료)과 'void'(미완) 모두 더 진행할 것이 없는 상태다.
  // void 를 빼먹으면 부상자가 나온 라운드에서 영원히 다음 라운드를 못 만든다.
  const settled = !!current && current.matches.every((m) => m.status !== 'scheduled')

  const playing = new Set(current?.matches.flatMap((m) => [m.a1, m.a2, m.b1, m.b2]) ?? [])

  return {
    members: memberList,
    current,
    needsNewRound: !current || settled,
    nextSeq: (current?.seq ?? 0) + 1,
    restingIds: current?.rosterIds.filter((id) => !playing.has(id)) ?? [],
    nameOf,
    isPending: members.isPending || rounds.isPending,
    error: members.error ?? rounds.error,
  }
}
