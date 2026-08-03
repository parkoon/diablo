import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import type { Member, PlayRate } from '../api/get-round-data'

type Props = {
  members: readonly Member[]
  selected: Record<string, boolean>
  playRates: Map<string, PlayRate> | undefined
  onToggle: (memberId: string) => void
  onSelectAll: () => void
  onClearAll: () => void
}

export function RosterPicker({
  members,
  selected,
  playRates,
  onToggle,
  onSelectAll,
  onClearAll,
}: Props) {
  const count = Object.values(selected).filter(Boolean).length

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button variant="secondary" size="lg" onClick={onSelectAll}>
            전체 선택
          </Button>
          <Button variant="secondary" size="lg" onClick={onClearAll}>
            전체 해제
          </Button>
        </div>
        <Badge variant="secondary">{count}명</Badge>
      </div>

      <Card className="py-2">
        <CardContent className="grid grid-cols-2 gap-x-1 px-2">
          {members.map((m) => {
            const rate = playRates?.get(m.id)?.playRate
            return (
              <label
                key={m.id}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 active:bg-muted"
              >
                <Checkbox
                  checked={!!selected[m.id]}
                  onCheckedChange={() => onToggle(m.id)}
                  aria-label={m.name}
                />
                <span className="truncate text-sm">{m.name}</span>
                {m.is_guest && (
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    G
                  </span>
                )}
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                  {rate === undefined ? '–' : Math.round(rate * 100)}
                </span>
              </label>
            )
          })}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        우측 숫자는 오늘 출전율(%)입니다. 낮을수록 먼저 배정됩니다.
      </p>
    </div>
  )
}
