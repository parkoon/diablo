/**
 * 매칭 엔진 타입.
 *
 * 이 모듈은 Supabase를 전혀 모른다. 순수 입출력만 다룬다.
 * @see docs/PLANNING.md §6
 */

/** 매칭 후보 1명 */
export type Candidate = {
  memberId: string
  /** 실력점수 0~1 (게임 득실률, 표본 부족 시 0.5로 shrinkage 적용된 값) */
  skill: number
  /** 그날 출전율 = 출전 라운드 / 명단 포함 라운드. 명단 첫 등장이면 0 */
  playRate: number
  /** 마지막 출전 이후 쉰 라운드 수 */
  idleRounds: number
  isGuest: boolean
}

/** 같은 팀으로 묶여야 하는 2인 */
export type PairConstraint = {
  a: string
  b: string
}

/**
 * 최근 N세션 누적 만남 횟수.
 * 키는 `encounterKey(a, b)` 로 만든다 (순서 무관).
 */
export type EncounterMap = ReadonlyMap<string, number>

/** 코트 1면 배정 결과 */
export type MatchAssignment = {
  courtNo: number
  teamA: readonly [string, string]
  teamB: readonly [string, string]
  /** 이 배정의 매칭 점수 (튜닝·디버깅용) */
  score: number
}

export type MatchingResult = {
  assignments: MatchAssignment[]
  /** 이번 라운드 휴식 인원 */
  resting: string[]
  /** 배정 점수 합계 */
  totalScore: number
}

export type BuildRoundOptions = {
  pairs?: readonly PairConstraint[]
  encounters?: EncounterMap
  /** 사용할 코트 수. 기본값은 상수 COURTS. 인원이 부족하면 자동으로 줄어든다 */
  courts?: number
}

/** 순서에 무관한 2인 조합 키 */
export function encounterKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`
}
