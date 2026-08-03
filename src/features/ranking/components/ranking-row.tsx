import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { DIVISION_LABEL, RESULT_LABEL } from '@/config/constants'
import { titleSummary } from '@/types/title'
import { cn } from '@/utils/cn'
import type { RankingRow as Row } from '../api/get-rankings'

/**
 * 종합 랭킹 한 줄.
 *
 * 총점은 오른쪽에 이미 있으므로 "타이틀 X · 클럽 Y" 같은 분해값은 보여주지 않는다.
 * 대신 최근 입상 대회를 요약하고, 탭하면 전체 목록과 배점을 펼친다.
 */
export function RankingRow({ rank, row }: { rank: number; row: Row }) {
  const [open, setOpen] = useState(false)
  const hasTitles = row.titles.length > 0
  const panelId = `titles-${row.memberId}`

  return (
    <div>
      <button
        type="button"
        disabled={!hasTitles}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={hasTitles ? open : undefined}
        aria-controls={hasTitles ? panelId : undefined}
        className={cn(
          'flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left',
          hasTitles && 'active:bg-muted',
        )}
      >
        <span
          className={cn(
            'w-6 shrink-0 text-center text-sm tabular-nums',
            rank <= 3 ? 'font-semibold' : 'text-muted-foreground',
          )}
        >
          {rank}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{row.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{subtitle(row)}</span>
        </span>

        <span className="shrink-0 text-base font-semibold tabular-nums">{row.totalPoints}</span>

        {hasTitles && (
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180',
            )}
            aria-hidden
          />
        )}
      </button>

      {open && hasTitles && (
        <ul id={panelId} className="space-y-1.5 bg-muted/40 px-4 py-3">
          {row.titles.map((t) => (
            <li key={t.id} className="flex items-start gap-2 text-xs">
              <span className="min-w-0 flex-1">
                <span className="block truncate">{titleSummary(t, RESULT_LABEL)}</span>
                <span className="block text-muted-foreground">
                  {DIVISION_LABEL[t.division]}
                  {t.tier === 'non_ranking' && ' · 비랭킹'}
                  {t.association && ` · ${t.association}`}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">{t.points}</span>
            </li>
          ))}

          {row.wins > 0 && (
            <li className="flex items-center gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
              <span className="flex-1">클럽 {row.wins}승</span>
              <span className="tabular-nums">{row.clubPoints}</span>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

/** "2025 이투데이오픈 · 우승 외 4건" */
function subtitle(row: Row): string {
  if (row.titles.length === 0) {
    return row.wins > 0 ? `클럽 ${row.wins}승` : '기록 없음'
  }

  const [latest, ...rest] = row.titles
  const head = titleSummary(latest, RESULT_LABEL)
  return rest.length > 0 ? `${head} 외 ${rest.length}건` : head
}
