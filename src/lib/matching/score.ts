/**
 * 매칭 점수.
 *
 *   S = 0.35·공정성 + 0.25·팀밸런스 + 0.20·다양성 + 0.20·레벨응집  − 게스트 편중 감점
 *
 * @see docs/PLANNING.md §6.4
 */
import {
  GUEST_SAME_TEAM_PENALTY,
  PARTNER_ENCOUNTER_WEIGHT,
  WEIGHTS,
} from '@/config/constants'
import { priorityScore } from './priority'
import { encounterKey, type Candidate, type EncounterMap } from './types'

/** 팀 실력합의 최대 격차. skill 이 0~1 이고 팀당 2명이므로 2 */
const MAX_SKILL_GAP = 2

/** 레벨 응집을 0~1 로 정규화할 때 쓰는 표준편차 상한 */
const MAX_STDDEV = 0.5

export type ScoredSplit = {
  teamA: readonly [Candidate, Candidate]
  teamB: readonly [Candidate, Candidate]
  score: number
}

/**
 * 공정성 — 4명의 우선순위 점수 평균.
 * 오래 못 뛴 사람이 많이 포함될수록 높다.
 */
export function fairness(group: readonly Candidate[]): number {
  const sum = group.reduce((acc, c) => acc + priorityScore(c), 0)
  return sum / group.length
}

/**
 * 팀 밸런스 — 두 팀의 실력합 격차가 작을수록 높다.
 * 예측 승률 50%에 가까울수록 1에 수렴한다.
 */
export function balance(
  teamA: readonly [Candidate, Candidate],
  teamB: readonly [Candidate, Candidate],
): number {
  const gap = Math.abs(sumSkill(teamA) - sumSkill(teamB))
  return 1 - Math.min(gap / MAX_SKILL_GAP, 1)
}

/**
 * 레벨 응집 — 4명의 실력 편차가 작을수록 높다.
 * 랠리가 이어지는 경기를 만든다.
 */
export function cohesion(group: readonly Candidate[]): number {
  const mean = group.reduce((acc, c) => acc + c.skill, 0) / group.length
  const variance =
    group.reduce((acc, c) => acc + (c.skill - mean) ** 2, 0) / group.length
  return 1 - Math.min(Math.sqrt(variance) / MAX_STDDEV, 1)
}

/**
 * 다양성 — 최근에 자주 만난 조합일수록 낮다.
 *
 * 16명 규모에서는 5세트면 전원과 한 번씩 만나므로
 * "처음 만나는가"가 아니라 **"얼마나 자주 만났는가"** 를 센다.
 * 파트너로 만난 것은 상대로 만난 것보다 무겁게 본다.
 */
export function diversity(
  teamA: readonly [Candidate, Candidate],
  teamB: readonly [Candidate, Candidate],
  encounters: EncounterMap | undefined,
): number {
  if (!encounters || encounters.size === 0) return 1

  const partner =
    lookup(encounters, teamA[0], teamA[1]) + lookup(encounters, teamB[0], teamB[1])

  let opponent = 0
  for (const a of teamA) {
    for (const b of teamB) {
      opponent += lookup(encounters, a, b)
    }
  }

  // 파트너 2쌍 · 상대 4쌍
  const weighted = partner * PARTNER_ENCOUNTER_WEIGHT + opponent
  const weightTotal = 2 * PARTNER_ENCOUNTER_WEIGHT + 4
  const avg = weighted / weightTotal

  // 만남이 늘수록 0 에 수렴한다
  return 1 / (1 + avg)
}

/** 게스트 2명이 한 팀에 몰리면 감점 */
export function guestPenalty(
  teamA: readonly [Candidate, Candidate],
  teamB: readonly [Candidate, Candidate],
): number {
  const clustered =
    (teamA[0].isGuest && teamA[1].isGuest) || (teamB[0].isGuest && teamB[1].isGuest)
  return clustered ? GUEST_SAME_TEAM_PENALTY : 0
}

/** 팀 분할 하나의 총점 */
export function scoreSplit(
  teamA: readonly [Candidate, Candidate],
  teamB: readonly [Candidate, Candidate],
  encounters?: EncounterMap,
): number {
  const group = [...teamA, ...teamB]
  return (
    WEIGHTS.fairness * fairness(group) +
    WEIGHTS.balance * balance(teamA, teamB) +
    WEIGHTS.diversity * diversity(teamA, teamB, encounters) +
    WEIGHTS.cohesion * cohesion(group) -
    guestPenalty(teamA, teamB)
  )
}

function sumSkill(team: readonly Candidate[]): number {
  return team.reduce((acc, c) => acc + c.skill, 0)
}

function lookup(map: EncounterMap, a: Candidate, b: Candidate): number {
  return map.get(encounterKey(a.memberId, b.memberId)) ?? 0
}
