import { useQueryState } from 'nuqs'
import { Card, CardContent } from '@/components/ui/card'
import { DIVISION_LABEL, RESULT_LABEL } from '@/config/constants'
import { titleSummary, type Title } from '@/types/title'
import { toErrorMessage } from '@/utils/errors'
import { cn } from '@/utils/cn'
import { useRankings, useTitles, type RankingRow } from '@/features/ranking/api/get-rankings'
import { RankingRow as RankingRowItem } from '@/features/ranking/components/ranking-row'

/** 랭킹 탭은 URL 로 공유·복원한다 @see docs/TECH-SPEC.md §3 */
const TABS = [
  { key: 'total', label: '종합' },
  { key: 'title', label: '타이틀' },
  { key: 'club', label: '클럽 전적' },
] as const

export default function RankingRoute() {
  const [tab, setTab] = useQueryState('tab', { defaultValue: 'total' })
  const rankings = useRankings()
  const titles = useTitles()

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">랭킹</h2>

      <div role="tablist" aria-label="랭킹 종류" className="flex gap-1 rounded-lg bg-muted p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'h-10 flex-1 rounded-md text-sm transition-colors',
              tab === t.key
                ? 'bg-background font-medium shadow-sm'
                : 'text-muted-foreground active:bg-background/50',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {rankings.isPending && (
        <p className="py-8 text-center text-sm text-muted-foreground">불러오는 중…</p>
      )}

      {rankings.error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {toErrorMessage(rankings.error, '랭킹을 불러오지 못했습니다')}
        </p>
      )}

      {rankings.data && tab === 'total' && <TotalTab rows={rankings.data} />}
      {rankings.data && tab === 'club' && <ClubTab rows={rankings.data} />}
      {tab === 'title' && (
        <TitleTab rows={titles.data} pending={titles.isPending} error={titles.error} />
      )}
    </div>
  )
}

function Empty({ children }: { children: string }) {
  return (
    <Card>
      <CardContent className="py-10 text-center text-sm text-muted-foreground">
        {children}
      </CardContent>
    </Card>
  )
}

/** 종합 — 타이틀 + 클럽 누적. 탭하면 입상 내역이 펼쳐진다 */
function TotalTab({ rows }: { rows: RankingRow[] }) {
  const scored = rows.filter((r) => r.totalPoints > 0)
  if (scored.length === 0) {
    return <Empty>아직 기록이 없습니다. 경기를 마치면 점수가 쌓입니다.</Empty>
  }

  return (
    <Card className="py-0">
      <CardContent className="divide-y divide-border px-0">
        {scored.map((r, i) => (
          <RankingRowItem key={r.memberId} rank={i + 1} row={r} />
        ))}
      </CardContent>
    </Card>
  )
}

/** 클럽 전적 — 누적 승패와 득실률 */
function ClubTab({ rows }: { rows: RankingRow[] }) {
  const played = [...rows]
    .filter((r) => r.wins + r.losses > 0)
    .sort((a, b) => b.wins - a.wins || b.gameWinRate - a.gameWinRate)

  if (played.length === 0) {
    return <Empty>아직 치른 경기가 없습니다.</Empty>
  }

  return (
    <Card className="py-0">
      <CardContent className="divide-y divide-border px-0">
        {played.map((r, i) => (
          <div key={r.memberId} className="flex min-h-14 items-center gap-3 px-4 py-2.5">
            <span
              className={cn(
                'w-6 shrink-0 text-center text-sm tabular-nums',
                i < 3 ? 'font-semibold' : 'text-muted-foreground',
              )}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm">{r.name}</div>
              <div className="text-xs text-muted-foreground">
                {r.wins}승 {r.losses}패 · 득실률 {(r.gameWinRate * 100).toFixed(0)}%
              </div>
            </div>
            <span className="shrink-0 text-base font-semibold tabular-nums">{r.wins}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

/** 타이틀 — 등록된 전국대회 성적 전체 */
function TitleTab({
  rows,
  pending,
  error,
}: {
  rows: Title[] | undefined
  pending: boolean
  error: unknown
}) {
  if (pending) return <p className="py-8 text-center text-sm text-muted-foreground">불러오는 중…</p>
  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {toErrorMessage(error, '타이틀을 불러오지 못했습니다')}
      </p>
    )
  }
  if (!rows || rows.length === 0) {
    return <Empty>등록된 타이틀이 없습니다. 관리 화면에서 운영진이 등록합니다.</Empty>
  }

  return (
    <Card className="py-0">
      <CardContent className="divide-y divide-border px-0">
        {rows.map((t) => (
          <div key={t.id} className="flex min-h-14 items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm">{t.memberName}</span>
                <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                  {DIVISION_LABEL[t.division]}
                </span>
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {titleSummary(t, RESULT_LABEL)}
                {t.association && ` · ${t.association}`}
              </div>
            </div>
            <span className="shrink-0 text-base font-semibold tabular-nums">{t.points}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
