/**
 * 에러 → 사용자에게 보여줄 문구.
 *
 * Supabase 는 `Error` 인스턴스가 아니라 `{ message, code, details, hint }` 형태의
 * 평범한 객체를 던진다. `e instanceof Error` 로 거르면 RPC 가 준 구체적인 안내가
 * 통째로 버려지고 "실패했습니다" 같은 무의미한 문구만 남는다.
 */

const PG_CODE_MESSAGE: Record<string, string> = {
  '23505': '이미 등록된 값입니다',
  '23514': '입력값이 규칙에 맞지 않습니다',
  '23503': '연결된 데이터가 있어 처리할 수 없습니다',
  '42501': '권한이 없습니다',
  '42P01': '데이터를 찾을 수 없습니다',
}

function readMessage(e: unknown): string {
  if (typeof e === 'string') return e
  if (e && typeof e === 'object') {
    const obj = e as { message?: unknown; error_description?: unknown; code?: unknown }
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim()
    if (typeof obj.error_description === 'string' && obj.error_description.trim()) {
      return obj.error_description.trim()
    }
    if (typeof obj.code === 'string' && PG_CODE_MESSAGE[obj.code]) {
      return PG_CODE_MESSAGE[obj.code]
    }
  }
  return ''
}

/**
 * @param fallback 알아볼 수 있는 메시지가 없을 때 보여줄 문구
 */
export function toErrorMessage(e: unknown, fallback = '처리에 실패했습니다'): string {
  const raw = readMessage(e)
  if (!raw) return fallback

  // 사람이 읽을 수 없는 형태(JSON 조각 등)는 노출하지 않는다
  if (raw.startsWith('{') || raw.startsWith('[')) return fallback

  return raw
}
