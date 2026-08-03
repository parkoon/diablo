import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signInWithPassword } from '@/lib/auth'

const schema = z.object({
  email: z.email('이메일 형식이 올바르지 않습니다'),
  password: z.string().min(1, '비밀번호를 입력하세요'),
})

type FormValues = z.infer<typeof schema>

/**
 * 인증 에러를 사용자에게 보여줄 문구로 바꾼다.
 *
 * Supabase 가 항상 사람이 읽을 수 있는 message 를 주는 것은 아니다.
 * 서버가 500 을 내면 message 가 비거나 "{}" 같은 값이 들어와 그대로 노출된다.
 */
function toAuthMessage(e: unknown): string {
  const err = e as { message?: string; status?: number }
  const raw = (err?.message ?? '').trim()

  if (raw === 'Invalid login credentials') return '이메일 또는 비밀번호가 올바르지 않습니다'
  if (raw === 'Email not confirmed') {
    return '이메일 인증이 완료되지 않았습니다. 운영진에게 문의해 주세요'
  }
  if (err?.status && err.status >= 500) {
    return '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요'
  }
  if (!raw || raw.startsWith('{') || raw.startsWith('[')) {
    return '로그인에 실패했습니다. 잠시 후 다시 시도해 주세요'
  }
  return raw
}

export function LoginForm() {
  const [authError, setAuthError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setAuthError(null)
    try {
      await signInWithPassword(values.email, values.password)
    } catch (e) {
      setAuthError(toAuthMessage(e))
    }
  })

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="email">이메일</Label>
        {/* 16px 미만이면 iOS Safari 가 포커스 시 화면을 확대한다 */}
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-11 text-base"
          aria-invalid={!!errors.email}
          {...register('email')}
        />
        {errors.email && <p className="px-1 text-xs text-destructive">{errors.email.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          className="h-11 text-base"
          aria-invalid={!!errors.password}
          {...register('password')}
        />
        {errors.password && (
          <p className="px-1 text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      {authError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {authError}
        </p>
      )}

      <Button type="submit" size="lg" className="h-12 w-full" disabled={isSubmitting}>
        {isSubmitting ? '로그인 중…' : '로그인'}
      </Button>
    </form>
  )
}
