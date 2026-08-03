import { useEffect, useState } from 'react'
import { Link2, Plus, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MAX_FIXED_PAIRS } from '@/config/constants'
import { toErrorMessage } from '@/utils/errors'
import { useMembers } from '../api/get-members'
import { usePairs, type PairRow } from '../api/get-pairs'
import { useCreatePair, useDeletePair } from '../api/mutate-pair'

export function PairsPanel() {
  const pairs = usePairs()
  const members = useMembers()
  const remove = useDeletePair()
  const [open, setOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<PairRow | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (pairs.isPending) {
    return <p className="py-8 text-center text-sm text-muted-foreground">불러오는 중…</p>
  }
  if (pairs.error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {toErrorMessage(pairs.error, '페어를 불러오지 못했습니다')}
      </p>
    )
  }

  const atLimit = pairs.data.length >= MAX_FIXED_PAIRS

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {pairs.data.length} / {MAX_FIXED_PAIRS}쌍
        </p>
        <Button size="lg" disabled={atLimit} onClick={() => setOpen(true)}>
          <Plus aria-hidden />
          추가
        </Button>
      </div>

      {atLimit && (
        <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
          최대 {MAX_FIXED_PAIRS}쌍입니다. 페어가 늘면 12명 배치의 자유도가 사라집니다.
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {pairs.data.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            등록된 고정 페어가 없습니다.
            <br />
            부부·부자처럼 항상 같은 팀이어야 하는 2인을 등록하세요.
          </CardContent>
        </Card>
      ) : (
        <Card className="py-0">
          <CardContent className="divide-y divide-border px-0">
            {pairs.data.map((p) => (
              <div key={p.id} className="flex min-h-14 items-center gap-2 px-4 py-2.5">
                <Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {p.nameA} · {p.nameB}
                </span>
                <button
                  type="button"
                  onClick={() => setPendingDelete(p)}
                  aria-label={`${p.nameA} ${p.nameB} 페어 삭제`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-muted"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <PairFormDrawer
        open={open}
        onOpenChange={setOpen}
        members={members.data ?? []}
        existing={pairs.data}
      />

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>페어를 해제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete &&
                `${pendingDelete.nameA} · ${pendingDelete.nameB} 두 사람이 다음 라운드부터 따로 배정됩니다.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!pendingDelete) return
                setError(null)
                try {
                  await remove.mutateAsync(pendingDelete.id)
                } catch (e) {
                  setError(toErrorMessage(e, '해제에 실패했습니다'))
                } finally {
                  setPendingDelete(null)
                }
              }}
            >
              해제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function PairFormDrawer({
  open,
  onOpenChange,
  members,
  existing,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  members: ReturnType<typeof useMembers>['data'] & {}
  existing: PairRow[]
}) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [error, setError] = useState<string | null>(null)
  const create = useCreatePair()

  useEffect(() => {
    if (!open) return
    setA('')
    setB('')
    setError(null)
  }, [open])

  // 게스트는 매 라운드 오지 않으므로 영구 페어 대상이 아니다
  const selectable = (members ?? []).filter((m) => !m.is_guest && m.active)

  // 이미 페어가 있는 사람은 다시 묶을 수 없다 — 한 사람이 두 페어에 속하면 배치가 불가능해진다
  const alreadyPaired = new Set(existing.flatMap((p) => [p.memberA, p.memberB]))

  const submit = async () => {
    setError(null)
    if (!a || !b) return setError('두 명을 모두 선택하세요')
    if (a === b) return setError('서로 다른 회원을 선택하세요')
    try {
      await create.mutateAsync({ a, b })
      onOpenChange(false)
    } catch (e) {
      setError(toErrorMessage(e, '등록에 실패했습니다'))
    }
  }

  const options = (exclude: string) =>
    selectable.filter((m) => m.id !== exclude && !alreadyPaired.has(m.id))

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>고정 페어 추가</DrawerTitle>
          <DrawerDescription className="sr-only">항상 같은 팀이 될 2인을 선택합니다</DrawerDescription>
        </DrawerHeader>

        <div className="space-y-4 overflow-y-auto px-4">
          <div className="space-y-1.5">
            <Label htmlFor="pair-a">회원 1</Label>
            <Select value={a} onValueChange={setA}>
              <SelectTrigger id="pair-a" className="h-11 w-full text-base">
                <SelectValue placeholder="선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {options(b).map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pair-b">회원 2</Label>
            <Select value={b} onValueChange={setB}>
              <SelectTrigger id="pair-b" className="h-11 w-full text-base">
                <SelectValue placeholder="선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {options(a).map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="px-1 text-xs text-muted-foreground">
            두 사람은 항상 같은 팀으로 배정됩니다. 한쪽이 명단에서 빠지면 페어는 자동으로
            해제되고 남은 한 명은 개인으로 참여합니다.
          </p>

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
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={create.isPending}
              onClick={submit}
            >
              {create.isPending ? '등록 중…' : '등록'}
            </Button>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
