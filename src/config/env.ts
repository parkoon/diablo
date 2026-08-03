import { z } from 'zod'

/**
 * 환경변수는 여기서 한 번만 검증한다.
 *
 * 앱 어디서도 `import.meta.env` 를 직접 읽지 않는다 —
 * 오타나 누락이 런타임 한복판이 아니라 부팅 시점에 드러나야 한다.
 */
const schema = z.object({
  VITE_SUPABASE_URL: z.url('VITE_SUPABASE_URL 이 올바른 URL 이 아닙니다'),
  VITE_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1, 'VITE_SUPABASE_PUBLISHABLE_KEY 가 비어 있습니다'),
})

const parsed = schema.safeParse({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
})

if (!parsed.success) {
  const detail = parsed.error.issues.map((i) => `- ${i.message}`).join('\n')
  throw new Error(`환경변수 설정이 잘못되었습니다. .env.local 을 확인하세요.\n${detail}`)
}

export const env = parsed.data
