import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toErrorMessage } from '@/utils/errors'
import {
  useCreateMember,
  useLinkAccount,
  useUnlinkAccount,
  useUpdateMember,
} from '../api/mutate-member'
import type { Member } from '../api/get-members'

const schema = z.object({
  name: z.string().trim().min(1, '이름을 입력하세요').max(20, '20자 이내로 입력하세요'),
  isAdmin: z.boolean(),
  active: z.boolean(),
  email: z.string().trim(),
})

type FormValues = z.infer<typeof schema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 없으면 신규 등록 */
  member?: Member
  linkedEmail?: string
  /** 신규 등록을 게스트로 할 것인가. 수정 시에는 무시된다 */
  asGuest?: boolean
}

/**
 * 회원·게스트 등록/수정.
 *
 * **게스트 여부는 등록할 때 정해지고 이후 바뀌지 않는다.**
 * 계정이 연결된 회원을 게스트로 바꾸면 DB 의 `guest_has_no_account` 제약에
 * 걸려 저장 자체가 실패한다. 전환을 막고 등록 경로를 둘로 나누는 편이
 * "계정을 조용히 끊는" 것보다 안전하다.
 *
 * 모바일에서는 다이얼로그보다 바텀 시트가 자연스럽다.
 */
export function MemberFormDrawer({
  open,
  onOpenChange,
  member,
  linkedEmail,
  asGuest = false,
}: Props) {
  const isEdit = !!member
  const isGuest = isEdit ? member.is_guest : asGuest
  const [error, setError] = useState<string | null>(null)

  const create = useCreateMember()
  const update = useUpdateMember()
  const link = useLinkAccount()
  const unlink = useUnlinkAccount()

  const { register, handleSubmit, watch, setValue, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', isAdmin: false, active: true, email: '' },
  })

  useEffect(() => {
    if (!open) return
    setError(null)
    reset({
      name: member?.name ?? '',
      isAdmin: member?.role === 'admin',
      active: member?.active ?? true,
      email: linkedEmail ?? '',
    })
  }, [open, member, linkedEmail, reset])

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      // 게스트는 계정도 운영진 권한도 가질 수 없다 (DB CHECK 제약과 동일)
      const payload = {
        name: values.name.trim(),
        is_guest: isGuest,
        role: !isGuest && values.isAdmin ? 'admin' : 'member',
        active: values.active,
      }

      const saved = isEdit
        ? await update.mutateAsync({ id: member.id, ...payload })
        : await create.mutateAsync(payload)

      // 계정 연결은 별도 RPC — 이메일이 바뀌었을 때만 호출한다
      const nextEmail = values.email.trim()
      const prevEmail = linkedEmail ?? ''
      if (!isGuest && nextEmail !== prevEmail) {
        if (nextEmail) await link.mutateAsync({ memberId: saved.id, email: nextEmail })
        else await unlink.mutateAsync(saved.id)
      }

      onOpenChange(false)
    } catch (e) {
      setError(toErrorMessage(e, '저장에 실패했습니다'))
    }
  })

  const title = isEdit ? (isGuest ? '게스트 수정' : '회원 수정') : isGuest ? '게스트 추가' : '회원 추가'

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription className="sr-only">
            {isGuest ? '게스트 이름을 설정합니다' : '회원 정보와 로그인 계정을 설정합니다'}
          </DrawerDescription>
        </DrawerHeader>

        <form onSubmit={onSubmit} className="space-y-4 overflow-y-auto px-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="member-name">이름</Label>
            <Input
              id="member-name"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="h-11 text-base"
              {...register('name')}
            />
            {formState.errors.name && (
              <p className="px-1 text-xs text-destructive">{formState.errors.name.message}</p>
            )}
          </div>

          {isGuest && (
            <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              게스트는 계정 없이 매칭에만 참여하고 랭킹에 노출되지 않습니다. 회원과 게스트는
              등록할 때 정해지며 서로 바꿀 수 없습니다.
            </p>
          )}

          {!isGuest && (
            <>
              <ToggleRow
                label="운영진"
                hint="라운드 생성과 회원 관리를 할 수 있습니다"
                checked={watch('isAdmin')}
                onChange={(v) => setValue('isAdmin', v, { shouldDirty: true })}
              />

              <div className="space-y-1.5">
                <Label htmlFor="member-email">로그인 계정 이메일</Label>
                <Input
                  id="member-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-11 text-base"
                  placeholder="비워두면 연결 해제"
                  {...register('email')}
                />
                <p className="px-1 text-xs text-muted-foreground">
                  Supabase 대시보드에서 먼저 계정을 만든 뒤 그 이메일을 입력하세요.
                </p>
              </div>
            </>
          )}

          {isEdit && (
            <ToggleRow
              label="활동 중"
              hint="끄면 명단에 나타나지 않습니다"
              checked={watch('active')}
              onChange={(v) => setValue('active', v, { shouldDirty: true })}
            />
          )}

          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <DrawerFooter className="flex-row gap-2 px-0">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              취소
            </Button>
            <Button type="submit" size="lg" className="flex-1" disabled={formState.isSubmitting}>
              {formState.isSubmitting ? '저장 중…' : '저장'}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}

/** 터치 영역을 행 전체로 넓힌 토글 */
function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg py-1 active:bg-muted">
      <span className="min-w-0">
        <span className="block text-sm">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  )
}
