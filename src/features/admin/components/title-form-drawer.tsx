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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DIVISION_LABEL,
  RESULT_LABEL,
  TIER_LABEL,
  TITLE_POINTS,
} from '@/config/constants'
import type { TitleDivision, TitleResult, TitleTier } from '@/types/title'
import { toErrorMessage } from '@/utils/errors'
import { cn } from '@/utils/cn'
import type { Member } from '../api/get-members'
import { useCreateTitle } from '../api/mutate-title'

const TIERS: TitleTier[] = ['ranking', 'non_ranking']
const DIVISIONS: TitleDivision[] = ['open', 'rookie']
const RESULTS: TitleResult[] = ['winner', 'runner_up', 'semifinal', 'quarterfinal', 'main_draw']

const currentYear = new Date().getFullYear()

/**
 * 연도는 input[type=number] 에서 문자열로 들어온다.
 * zod 4 의 `coerce.number()` 는 입력 타입이 unknown 이라 RHF 의 제네릭과 어긋나므로,
 * 문자열로 받아서 명시적으로 검증한다.
 */
const schema = z.object({
  memberId: z.string().min(1, '회원을 선택하세요'),
  name: z.string().trim().min(1, '대회명을 입력하세요').max(60, '60자 이내로 입력하세요'),
  association: z.string().trim().max(20, '20자 이내로 입력하세요'),
  tier: z.enum(['ranking', 'non_ranking']),
  division: z.enum(['open', 'rookie']),
  result: z.enum(['winner', 'runner_up', 'semifinal', 'quarterfinal', 'main_draw']),
  year: z
    .string()
    .refine((v) => /^\d{4}$/.test(v.trim()), '연도 4자리를 입력하세요')
    .refine((v) => Number(v) >= 1980, '1980년 이후만 입력할 수 있습니다')
    .refine((v) => Number(v) <= currentYear, '미래 연도는 입력할 수 없습니다'),
})

type FormValues = z.infer<typeof schema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  members: Member[]
}

export function TitleFormDrawer({ open, onOpenChange, members }: Props) {
  const [error, setError] = useState<string | null>(null)
  const create = useCreateTitle()

  const { register, handleSubmit, watch, setValue, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      memberId: '',
      name: '',
      association: '',
      tier: 'ranking',
      division: 'rookie',
      result: 'winner',
      year: String(currentYear),
    },
  })

  useEffect(() => {
    if (!open) return
    setError(null)
    reset({
      memberId: '',
      name: '',
      association: '',
      tier: 'ranking',
      division: 'rookie',
      result: 'winner',
      year: String(currentYear),
    })
  }, [open, reset])

  const tier = watch('tier')
  const division = watch('division')
  const result = watch('result')
  // 어떤 점수가 들어가는지 입력 중에 바로 보여준다
  const points = TITLE_POINTS[tier][division][result]

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      await create.mutateAsync({ ...values, year: Number(values.year) })
      onOpenChange(false)
    } catch (e) {
      setError(toErrorMessage(e, '등록에 실패했습니다'))
    }
  })

  // 게스트는 랭킹에 노출되지 않으므로 타이틀 대상이 아니다
  const selectable = members.filter((m) => !m.is_guest && m.active)

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>타이틀 등록</DrawerTitle>
          <DrawerDescription className="sr-only">
            전국대회 성적을 등록합니다
          </DrawerDescription>
        </DrawerHeader>

        <form onSubmit={onSubmit} className="space-y-4 overflow-y-auto px-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="title-member">회원</Label>
            <Select
              value={watch('memberId')}
              onValueChange={(v) => setValue('memberId', v, { shouldValidate: true })}
            >
              <SelectTrigger id="title-member" className="h-11 w-full text-base">
                <SelectValue placeholder="선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {selectable.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formState.errors.memberId && (
              <p className="px-1 text-xs text-destructive">{formState.errors.memberId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title-name">대회명</Label>
            <Input
              id="title-name"
              autoComplete="off"
              className="h-11 text-base"
              placeholder="예) 2026 전국동호인테니스대회"
              {...register('name')}
            />
            {formState.errors.name && (
              <p className="px-1 text-xs text-destructive">{formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>대회 구분</Label>
            <div className="grid grid-cols-2 gap-2">
              {TIERS.map((t) => (
                <Button
                  key={t}
                  type="button"
                  variant={tier === t ? 'default' : 'secondary'}
                  size="lg"
                  className="h-11"
                  onClick={() => setValue('tier', t)}
                >
                  {TIER_LABEL[t]}
                </Button>
              ))}
            </div>
            <p className="px-1 text-xs text-muted-foreground">
              공인 랭킹 포인트가 부여되면 랭킹대회, 애매하면 비랭킹대회로 등록합니다.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>부서</Label>
            <div className="grid grid-cols-2 gap-2">
              {DIVISIONS.map((d) => (
                <Button
                  key={d}
                  type="button"
                  variant={division === d ? 'default' : 'secondary'}
                  size="lg"
                  className="h-11"
                  onClick={() => setValue('division', d)}
                >
                  {DIVISION_LABEL[d]}
                </Button>
              ))}
            </div>
            <p className="px-1 text-xs text-muted-foreground">
              마스터스부는 오픈부, 챌린저부는 신인부로 등록합니다.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title-assoc">협회 (선택)</Label>
            <Input
              id="title-assoc"
              autoComplete="off"
              className="h-11 text-base"
              placeholder="예) KATO"
              {...register('association')}
            />
          </div>

          <div className="space-y-1.5">
            <Label>성적</Label>
            <div className="grid grid-cols-3 gap-2">
              {RESULTS.map((r) => (
                <Button
                  key={r}
                  type="button"
                  variant={result === r ? 'default' : 'secondary'}
                  size="lg"
                  className="h-11"
                  onClick={() => setValue('result', r)}
                >
                  {RESULT_LABEL[r]}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title-year">연도</Label>
            <Input
              id="title-year"
              type="number"
              inputMode="numeric"
              className="h-11 text-base"
              {...register('year')}
            />
            {formState.errors.year && (
              <p className="px-1 text-xs text-destructive">{formState.errors.year.message}</p>
            )}
          </div>

          <div className={cn('rounded-lg bg-muted px-4 py-3 text-sm')}>
            <span className="text-muted-foreground">이 타이틀의 배점 </span>
            <span className="font-semibold tabular-nums">{points}점</span>
          </div>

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
              {formState.isSubmitting ? '등록 중…' : '등록'}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}
