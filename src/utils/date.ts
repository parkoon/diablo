/**
 * 로컬 타임존 기준 오늘 (YYYY-MM-DD).
 *
 * `toISOString()` 을 그냥 쓰면 UTC 로 밀려서
 * 한국 시간 오전 9시 이전 경기가 어제 라운드로 붙는다.
 */
export function today(): string {
  const d = new Date()
  const tzOffsetMs = d.getTimezoneOffset() * 60_000
  return new Date(d.getTime() - tzOffsetMs).toISOString().slice(0, 10)
}
