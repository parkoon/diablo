/**
 * 기획서에서 확정된 고정 상수.
 * 설정값이 아니다 — 화면에서 바꿀 수 없고 코드에 박는다.
 * @see docs/PLANNING.md §2
 */

/** 코트 수. 3면 고정 */
export const COURTS = 3

/** 한 코트당 인원 (복식) */
export const PLAYERS_PER_COURT = 4

/** 고정 페어 상한 (라운드당). DB 의 enforce_pair_limit 트리거가 함께 강제한다 */
export const MAX_FIXED_PAIRS = 3

/** 표본이 없을 때의 기본 실력점수 */
export const DEFAULT_SKILL = 0.5

/** 다양성 페널티 집계 범위 (최근 N세션) @see PLANNING §6.4 */
export const DIVERSITY_WINDOW_SESSIONS = 3

/**
 * 라운드 화면 폴링 주기 (ms).
 *
 * 3면이 각자 자기 코트를 기록하므로 남의 기록이 보여야 한다.
 * 세션 3시간 × 4회/분 ≈ 720회 조회인데, 라운드당 행이 3개뿐이라
 * 무료 티어 대역폭(5GB/월)에 미치는 영향은 무시할 수준이다.
 */
export const ROUND_POLL_MS = 15_000

/** 매칭 점수 가중치 @see PLANNING §6.4 */
export const WEIGHTS = {
  fairness: 0.35,
  balance: 0.25,
  diversity: 0.2,
  cohesion: 0.2,
} as const

/**
 * 게스트 2명이 한 팀에 몰릴 때의 감점.
 * 가중치 항이 아니라 별도 페널티다. @see PLANNING §6.2
 */
export const GUEST_SAME_TEAM_PENALTY = 0.05

/** 파트너로 만난 횟수를 상대로 만난 횟수보다 몇 배로 볼 것인가 @see PLANNING §6.4 */
export const PARTNER_ENCOUNTER_WEIGHT = 2

/** 세트에서 이긴 쪽이 반드시 획득하는 게임 수 */
export const WINNING_GAMES = 6

/**
 * 유효한 최종 스코어 (패자 게임 수).
 * 6게임 선취 · 5:5 에서 타이브레이크 → 6:5 종료.
 * 7:5 / 7:6 은 이 룰에서 존재하지 않는다.
 * @see docs/PLANNING.md §5.3
 */
export const VALID_LOSER_GAMES = [0, 1, 2, 3, 4, 5] as const

/**
 * 타이틀 배점 — 대회 구분 × 부서.
 *
 * 오픈부 우승과 신인부 우승은 난이도가 다르므로 부서를 배점에 반영한다.
 * 신인부는 오픈부의 0.6배지만, 반올림 방향이 흔들리지 않도록 값을 직접 박는다.
 * DB 의 title_points 뷰와 반드시 같은 값을 유지해야 한다.
 *
 * @see PLANNING §7.2.1
 */
export const TITLE_POINTS = {
  ranking: {
    open: { winner: 100, runner_up: 60, semifinal: 35, quarterfinal: 20, main_draw: 10 },
    rookie: { winner: 60, runner_up: 36, semifinal: 21, quarterfinal: 12, main_draw: 6 },
  },
  non_ranking: {
    open: { winner: 50, runner_up: 30, semifinal: 18, quarterfinal: 10, main_draw: 5 },
    rookie: { winner: 30, runner_up: 18, semifinal: 11, quarterfinal: 6, main_draw: 3 },
  },
} as const

/**
 * ⚠️ 클라이언트에 두지 않는 값
 *
 *   실력점수 shrinkage 기준 표본 K = 10   →  member_stats 뷰
 *   클럽 누적 점수 (승 1회당 1점)         →  member_rankings 뷰
 *
 * 둘 다 DB 가 계산해서 내려주므로 여기에 상수로 두면
 * "고쳤는데 아무것도 안 바뀐다"는 함정이 된다.
 * @see PLANNING §7.1, §7.2.2
 */

/** 타이틀 표시 문구 — 등록 화면과 랭킹 화면이 같은 어휘를 쓴다 */
export const TIER_LABEL = {
  ranking: '랭킹대회',
  non_ranking: '비랭킹대회',
} as const

export const DIVISION_LABEL = {
  open: '오픈부',
  rookie: '신인부',
} as const

export const RESULT_LABEL = {
  winner: '우승',
  runner_up: '준우승',
  semifinal: '4강',
  quarterfinal: '8강',
  main_draw: '본선',
} as const
