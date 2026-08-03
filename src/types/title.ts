/**
 * 타이틀 도메인 타입.
 *
 * admin(등록)과 ranking(조회) 두 feature 가 같은 개념을 쓰는데,
 * feature 끼리는 서로 import 할 수 없으므로 공유 레이어에 둔다.
 */

export type TitleTier = 'ranking' | 'non_ranking'
export type TitleDivision = 'open' | 'rookie'
export type TitleResult =
  | 'winner'
  | 'runner_up'
  | 'semifinal'
  | 'quarterfinal'
  | 'main_draw'

/** DB 의 title_points 뷰 한 행 */
export type Title = {
  id: string
  memberId: string
  memberName: string
  name: string
  tier: TitleTier
  division: TitleDivision
  association: string | null
  result: TitleResult
  year: number
  points: number
}

/**
 * "2025 전국동호인대회 · 우승" 형태의 한 줄 요약.
 *
 * 대회명에 연도가 이미 들어 있으면 앞에 또 붙이지 않는다 —
 * "2025 전국동호인대회" 처럼 입력하는 경우가 흔하다.
 */
export function titleSummary(
  t: Pick<Title, 'name' | 'year' | 'result'>,
  resultLabel: Record<TitleResult, string>,
): string {
  const head = t.name.trim().startsWith(String(t.year)) ? t.name : `${t.year} ${t.name}`
  return `${head} · ${resultLabel[t.result] ?? t.result}`
}

/** 최근 연도 우선, 같은 해면 점수가 높은 것 우선 */
export function byRecency(a: Title, b: Title): number {
  return b.year - a.year || b.points - a.points
}
