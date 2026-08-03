import { useQueryState } from 'nuqs'
import { cn } from '@/utils/cn'
import { MembersPanel } from '@/features/admin/components/members-panel'
import { TitlesPanel } from '@/features/admin/components/titles-panel'
import { PairsPanel } from '@/features/admin/components/pairs-panel'

const TABS = [
  { key: 'members', label: '회원' },
  { key: 'titles', label: '타이틀' },
  { key: 'pairs', label: '페어' },
] as const

export default function AdminRoute() {
  const [tab, setTab] = useQueryState('tab', { defaultValue: 'members' })

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">관리</h2>

      <div role="tablist" aria-label="관리 항목" className="flex gap-1 rounded-lg bg-muted p-1">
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

      {tab === 'members' && <MembersPanel />}
      {tab === 'titles' && <TitlesPanel />}
      {tab === 'pairs' && <PairsPanel />}
    </div>
  )
}
