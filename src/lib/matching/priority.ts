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
 * **이 값은 매칭 점수의 공정성 항(§6.4)에만 쓴다.** 명단 정렬에는 쓰지 않는다 —
 * 정렬은 `sortByPriority` 의 계층 비교가 담당한다.
 *
 * 점수화가 따로 필요한 이유는 조합을 비교할 때 연속값이 있어야 하기 때문이다.
 * "출전율 0.4인 사람 하나"와 "0.5인 사람 둘" 중 어느 조합이 더 공정한지는
 * 순위만으로는 답할 수 없다.
 */
export function priorityScore(c: Candidate): number {
  const byPlayRate = 1 - clamp01(c.playRate)
  const byIdle = Math.min(c.idleRounds, IDLE_CAP) / IDLE_CAP
  return byPlayRate * PLAY_RATE_WEIGHT + byIdle * IDLE_WEIGHT
}

/**
 * 명단 정렬 — 앵커를 고르는 순서다.
 *
 * 기획서 §4.2 의 동점 처리 규칙을 **계층적으로** 적용한다.
 * 가중합으로 섞으면 출전율이 더 높은 사람이 앞설 수 있어
 * "출전율 편차 ≤ 0.15"(§11 성공 지표)와 반대로 작동한다.
 *
 *   1. 출전율 낮은 순      — 그날 얼마나 못 뛰었나
 *   2. 오래 쉰 순          — 동점일 때만
 *   3. memberId           — 결정성 확보
 *
 * 3번이 필요한 이유는 첫 라운드에 전원이 `playRate 0 · idleRounds 0` 으로
 * 완전히 동률이기 때문이다. 이게 없으면 같은 입력에 다른 결과가 나온다.
 */
export function sortByPriority(candidates: readonly Candidate[]): Candidate[] {
  return [...candidates].sort((x, y) => {
    const byPlayRate = clamp01(x.playRate) - clamp01(y.playRate)
    if (Math.abs(byPlayRate) > 1e-9) return byPlayRate

    const byIdle = y.idleRounds - x.idleRounds
    if (byIdle !== 0) return byIdle

    return x.memberId < y.memberId ? -1 : x.memberId > y.memberId ? 1 : 0
  })
}

function clamp01(n: number): number {
  return Math.min(Math.max(n, 0), 1)
}
