import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { MatchingResult } from '@/lib/matching/types'

type Props = {
  draft: MatchingResult
  nameOf: (id: string) => string
  confirming: boolean
  onRetry: () => void
  onConfirm: () => void
}

/** 확정 전 매칭 결과 미리보기 */
export function MatchingPreview({ draft, nameOf, confirming, onRetry, onConfirm }: Props) {
  return (
    <div className="space-y-3">
      {draft.assignments.map((a) => (
        <Card key={a.courtNo} className="gap-0 py-4">
          <CardContent className="px-4">
            <div className="mb-2 text-xs text-muted-foreground">코트 {a.courtNo}</div>
            <div className="flex items-center gap-3">
              <div className="flex-1 text-sm leading-tight">
                {a.teamA.map((id) => (
                  <div key={id}>{nameOf(id)}</div>
                ))}
              </div>
              <div className="text-xs text-muted-foreground">vs</div>
              <div className="flex-1 text-right text-sm leading-tight">
                {a.teamB.map((id) => (
                  <div key={id}>{nameOf(id)}</div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <RestingRow ids={draft.resting} nameOf={nameOf} />

      {/* 27명 명단을 끝까지 스크롤하지 않아도 확정할 수 있게 하단에 붙인다 */}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] flex gap-2 rounded-xl bg-background/95 py-2 backdrop-blur-md">
        <Button variant="secondary" size="lg" className="h-12 flex-1" onClick={onRetry}>
          다시
        </Button>
        <Button size="lg" className="h-12 flex-1" disabled={confirming} onClick={onConfirm}>
          {confirming ? '확정 중…' : '확정'}
        </Button>
      </div>
    </div>
  )
}

export function RestingRow({
  ids,
  nameOf,
}: {
  ids: readonly string[]
  nameOf: (id: string) => string
}) {
  return (
    <div className="rounded-lg bg-muted px-4 py-3 text-sm">
      <span className="font-medium">휴식 </span>
      <span className="text-muted-foreground">
        {ids.length === 0 ? '없음' : ids.map(nameOf).join(' · ')}
      </span>
    </div>
  )
}
