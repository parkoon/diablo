/**
 * 대기 우선순위.
 *
 * 시각(timestamp)을 쓰지 않는다. 라운드 번호가 시간 축이다.
 * @see docs/PLANNING.md §4.2, §6.3
 */
import type { Candidate } from './types'

/** idleRounds 를 0~1 로 정규화할 때의 상한. 이보다 오래 쉬어도 더 오르지 않는다 */
const IDLE_CAP = 5

/** 우선순위 점수에서 출전율이 차지하는 비중 */
const PLAY_RATE_WEIGHT = 0.8
const IDLE_WEIGHT = 1 - PLAY_RATE_WEIGHT

/**
 * 우선순위 점수 (0~1). 높을수록 먼저 출전해야 한다.
 *
 * - 출전율이 낮을수록 높다 — "그날 얼마나 못 뛰었나"
 * - 동률이면 오래 쉰 쪽이 높다
 */
export function priorityScore(c: Candidate): number {
  const byPlayRate = 1 - clamp01(c.playRate)
  const byIdle = Math.min(c.idleRounds, IDLE_CAP) / IDLE_CAP
  return byPlayRate * PLAY_RATE_WEIGHT + byIdle * IDLE_WEIGHT
}

/**
 * 우선순위 내림차순 정렬.
 *
 * memberId 를 마지막 tie-break 로 써서 **항상 같은 입력에 같은 출력**이 나오게 한다.
 * 첫 라운드에는 전원이 `playRate 0 · idleRounds 0` 으로 완전히 동률이므로
 * 이 tie-break 가 없으면 결과가 비결정적이 된다.
 */
export function sortByPriority(candidates: readonly Candidate[]): Candidate[] {
  return [...candidates].sort((x, y) => {
    const diff = priorityScore(y) - priorityScore(x)
    if (Math.abs(diff) > 1e-9) return diff
    return x.memberId < y.memberId ? -1 : x.memberId > y.memberId ? 1 : 0
  })
}

function clamp01(n: number): number {
  return Math.min(Math.max(n, 0), 1)
}
