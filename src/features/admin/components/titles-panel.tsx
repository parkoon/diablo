import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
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
import { toErrorMessage } from '@/utils/errors'
import { useMembers } from '../api/get-members'
import { DIVISION_LABEL, RESULT_LABEL } from '@/config/constants'
import { titleSummary, type Title } from '@/types/title'
import { useTitles } from '../api/get-titles'
import { useDeleteTitle } from '../api/mutate-title'
import { TitleFormDrawer } from './title-form-drawer'

export function TitlesPanel() {
  const titles = useTitles()
  const members = useMembers()
  const remove = useDeleteTitle()
  const [open, setOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Title | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (titles.isPending) {
    return <p className="py-8 text-center text-sm text-muted-foreground">불러오는 중…</p>
  }
  if (titles.error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {toErrorMessage(titles.error, '타이틀을 불러오지 못했습니다')}
      </p>
    )
  }

  const total = titles.data.reduce((sum, t) => sum + t.points, 0)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {titles.data.length}건 · 합계 {total}점
        </p>
        <Button size="lg" onClick={() => setOpen(true)}>
          <Plus aria-hidden />
          등록
        </Button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {titles.data.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            등록된 타이틀이 없습니다.
            <br />
            전국대회 성적을 등록하면 랭킹에 반영됩니다.
          </CardContent>
        </Card>
      ) : (
        <Card className="py-0">
          <CardContent className="divide-y divide-border px-0">
            {titles.data.map((t) => (
              <div key={t.id} className="flex min-h-14 items-center gap-2 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm">{t.memberName}</span>
                    <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {DIVISION_LABEL[t.division]}
                    </span>
                    {t.tier === 'non_ranking' && (
                      <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        비랭킹
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {titleLine(t)}
                  </p>
                </div>
                <span className="shrink-0 text-base font-semibold tabular-nums">{t.points}</span>
                <button
                  type="button"
                  onClick={() => setPendingDelete(t)}
                  aria-label={`${t.memberName} ${t.name} 삭제`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-muted"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <TitleFormDrawer open={open} onOpenChange={setOpen} members={members.data ?? []} />

      {/* 삭제는 되돌릴 수 없고 랭킹 점수가 즉시 바뀐다 */}
      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>타이틀을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete && (
                <>
                  {pendingDelete.memberName} · {titleLine(pendingDelete)}
                  <br />
                  랭킹에서 {pendingDelete.points}점이 즉시 빠집니다. 되돌릴 수 없습니다.
                </>
              )}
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
                  setError(toErrorMessage(e, '삭제에 실패했습니다'))
                } finally {
                  setPendingDelete(null)
                }
              }}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** 요약 한 줄에 협회를 덧붙인다 */
function titleLine(t: Title): string {
  const head = titleSummary(t, RESULT_LABEL)
  return t.association ? `${head} · ${t.association}` : head
}
