/**
 * 매칭 엔진 — 순차 앵커 3회.
 *
 * 라운드 방식이라 전탐색이 불가능하다.
 *   16명 중 12명을 3코트에 배치 = 쉴 4명(1,820) × 3그룹 분할(5,775) × 팀 분할(27)
 *   ≈ 2억 8천만 가지
 *
 * 대신 코트별로 앵커 방식을 순차 적용한다.
 *   코트1: 앵커 = 1순위,          나머지 3명 전탐색  C(15,3) × 3 = 1,365
 *   코트2: 앵커 = 남은 것 중 1순위,                  C(11,3) × 3 =   495
 *   코트3: 앵커 = 남은 것 중 1순위,                  C(7,3)  × 3 =   105
 *                                            합계 약 1,965 케이스
 *
 * 최적해를 보장하지는 않지만 즉시 끝나고 설명이 된다.
 * **우선순위가 가장 높은 사람은 반드시 출전한다.**
 *
 * @see docs/PLANNING.md §6.1
 */
import { COURTS, PLAYERS_PER_COURT } from '@/config/constants'
import { sortByPriority } from './priority'
import { scoreSplit } from './score'
import type {
  BuildRoundOptions,
  Candidate,
  MatchAssignment,
  MatchingResult,
  PairConstraint,
} from './types'

type Group4 = readonly [Candidate, Candidate, Candidate, Candidate]

/** 4인 그룹을 두 팀으로 나누는 3가지 방법 (인덱스) */
const TEAM_SPLITS = [
  [0, 1, 2, 3],
  [0, 2, 1, 3],
  [0, 3, 1, 2],
] as const

/**
 * 한 라운드의 코트 배정을 만든다.
 *
 * @param candidates 이번 라운드 명단
 * @returns 코트별 배정 + 휴식 인원
 */
export function buildRound(
  candidates: readonly Candidate[],
  options: BuildRoundOptions = {},
): MatchingResult {
  const { encounters } = options
  const pairs = normalizePairs(options.pairs ?? [], candidates)

  // 인원이 부족하면 코트 수가 자동으로 줄어든다
  const requested = options.courts ?? COURTS
  const courts = Math.min(requested, Math.floor(candidates.length / PLAYERS_PER_COURT))

  if (courts <= 0) {
    return {
      assignments: [],
      resting: candidates.map((c) => c.memberId),
      totalScore: 0,
    }
  }

  let pool = sortByPriority(candidates)
  const assignments: MatchAssignment[] = []
  let totalScore = 0

  for (let courtNo = 1; courtNo <= courts; courtNo++) {
    const best = pickBestForCourt(pool, pairs, encounters)
    if (!best) break

    assignments.push({
      courtNo,
      teamA: [best.teamA[0].memberId, best.teamA[1].memberId],
      teamB: [best.teamB[0].memberId, best.teamB[1].memberId],
      score: best.score,
    })
    totalScore += best.score

    const used = new Set([...best.teamA, ...best.teamB].map((c) => c.memberId))
    pool = pool.filter((c) => !used.has(c.memberId))
  }

  return {
    assignments,
    resting: pool.map((c) => c.memberId),
    totalScore,
  }
}

type CourtPick = {
  teamA: readonly [Candidate, Candidate]
  teamB: readonly [Candidate, Candidate]
  score: number
}

/**
 * 코트 1면을 채운다.
 *
 * 앵커(pool[0])는 **반드시 포함**된다. 나머지 3명만 전탐색한다.
 * 앵커가 고정 페어의 일원이면 파트너도 강제로 들어간다.
 *
 * 앵커로 유효한 조합을 만들 수 없으면 다음 순위를 앵커로 삼아 재시도한다.
 * 페어 제약 때문에 최상위가 배치 불가능해지는 희귀한 경우인데,
 * **4명을 앉히는 것이 0명보다 낫다**고 본다.
 */
function pickBestForCourt(
  pool: readonly Candidate[],
  pairs: readonly PairConstraint[],
  encounters: BuildRoundOptions['encounters'],
): CourtPick | null {
  if (pool.length < PLAYERS_PER_COURT) return null

  for (let anchorIdx = 0; anchorIdx <= pool.length - PLAYERS_PER_COURT; anchorIdx++) {
    const found = bestWithAnchor(pool, anchorIdx, pairs, encounters)
    if (found) return found
  }
  return null
}

function bestWithAnchor(
  pool: readonly Candidate[],
  anchorIdx: number,
  pairs: readonly PairConstraint[],
  encounters: BuildRoundOptions['encounters'],
): CourtPick | null {
  const anchor = pool[anchorIdx]
  const rest = pool.filter((_, i) => i !== anchorIdx)

  let best: CourtPick | null = null

  for (const trio of combinations(rest, 3)) {
    const group: Group4 = [anchor, trio[0], trio[1], trio[2]]
    if (!satisfiesPairMembership(group, pairs)) continue

    for (const [a1, a2, b1, b2] of TEAM_SPLITS) {
      const teamA = [group[a1], group[a2]] as const
      const teamB = [group[b1], group[b2]] as const
      if (!satisfiesPairTeams(teamA, teamB, pairs)) continue

      const score = scoreSplit(teamA, teamB, encounters)
      if (!best || score > best.score) {
        best = { teamA, teamB, score }
      }
    }
  }

  return best
}

/**
 * 고정 페어 멤버십 검사.
 *
 * 페어 중 한 명만 그룹에 있으면 무효다 — 페어는 분리할 수 없다.
 * 둘 다 없는 것은 정상이다.
 */
function satisfiesPairMembership(
  group: Group4,
  pairs: readonly PairConstraint[],
): boolean {
  const ids = new Set(group.map((c) => c.memberId))
  for (const pair of pairs) {
    const hasA = ids.has(pair.a)
    const hasB = ids.has(pair.b)
    if (hasA !== hasB) return false
  }
  return true
}

/** 고정 페어는 반드시 같은 팀이어야 한다 */
function satisfiesPairTeams(
  teamA: readonly [Candidate, Candidate],
  teamB: readonly [Candidate, Candidate],
  pairs: readonly PairConstraint[],
): boolean {
  const aIds = new Set(teamA.map((c) => c.memberId))
  const bIds = new Set(teamB.map((c) => c.memberId))
  for (const pair of pairs) {
    const bothInA = aIds.has(pair.a) && aIds.has(pair.b)
    const bothInB = bIds.has(pair.a) && bIds.has(pair.b)
    const involved = aIds.has(pair.a) || bIds.has(pair.a)
    if (involved && !bothInA && !bothInB) return false
  }
  return true
}

/**
 * 명단에 양쪽 다 있는 페어만 남긴다.
 *
 * 한쪽이 명단에서 빠지면 페어는 해제되고 남은 1명은 개인으로 참여한다.
 * @see docs/PLANNING.md §8.1
 */
function normalizePairs(
  pairs: readonly PairConstraint[],
  candidates: readonly Candidate[],
): PairConstraint[] {
  const ids = new Set(candidates.map((c) => c.memberId))
  return pairs.filter((p) => ids.has(p.a) && ids.has(p.b) && p.a !== p.b)
}

/** k개 조합 생성 (제너레이터 — 전체 배열을 메모리에 올리지 않는다) */
function* combinations<T>(items: readonly T[], k: number): Generator<T[]> {
  const n = items.length
  if (k > n) return

  const idx = Array.from({ length: k }, (_, i) => i)
  for (;;) {
    yield idx.map((i) => items[i])

    let i = k - 1
    while (i >= 0 && idx[i] === n - k + i) i--
    if (i < 0) return

    idx[i]++
    for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1
  }
}
