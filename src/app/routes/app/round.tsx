import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { COURTS, PLAYERS_PER_COURT } from '@/config/constants'
import { useIsAdmin, useMe } from '@/lib/auth'
import { toErrorMessage } from '@/utils/errors'
import { today } from '@/utils/date'
import { MatchCard } from '@/features/round/components/match-card'
import {
  MatchingPreview,
  RestingRow,
} from '@/features/round/components/matching-preview'
import { RosterPicker } from '@/features/round/components/roster-picker'
import { selectedIdSet, useRoundStore } from '@/features/round/stores/round-store'
import {
  buildCandidates,
  useActiveMembers,
  useEncounters,
  useFixedPairs,
  usePlayRates,
  useSkills,
  useTodayRounds,
  type Member,
} from '@/features/round/api/get-round-data'
import { useCreateRound, useRecordScore } from '@/features/round/api/mutate-round'

/** 참조가 매 렌더 바뀌지 않도록 모듈 스코프에 둔다 */
const EMPTY_MEMBERS: Member[] = []

export default function RoundRoute() {
  const date = useMemo(today, [])

  const { data: me } = useMe()
  const isAdmin = useIsAdmin()

  const members = useActiveMembers()
  const skills = useSkills()
  const playRates = usePlayRates(date)
  const pairs = useFixedPairs()
  const encounters = useEncounters()
  const rounds = useTodayRounds(date)

  const createRound = useCreateRound(date)
  const recordScore = useRecordScore(date)

  const [error, setError] = useState<string | null>(null)

  const nameOf = useMemo(() => {
    const map = new Map((members.data ?? []).map((m) => [m.id, m.name]))
    return (id: string) => map.get(id) ?? '(알 수 없음)'
  }, [members.data])

  const current = rounds.data?.[0]
  const allDone = !!current && current.matches.every((m) => m.status === 'done')
  const needsNewRound = !current || allDone
  const nextSeq = (rounds.data?.[0]?.seq ?? 0) + 1

  if (members.isPending || rounds.isPending) {
    return <p className="py-10 text-center text-sm text-muted-foreground">불러오는 중…</p>
  }

  if (members.error || rounds.error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        데이터를 불러오지 못했습니다: {toErrorMessage(members.error ?? rounds.error)}
      </p>
    )
  }

  const playing = new Set(current?.matches.flatMap((m) => [m.a1, m.a2, m.b1, m.b2]) ?? [])
  const resting = current?.rosterIds.filter((id) => !playing.has(id)) ?? []

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">
          {current ? `라운드 ${current.seq}` : '오늘의 첫 라운드'}
        </h2>
        <span className="text-xs text-muted-foreground">{date}</span>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {current && (
        <section aria-label="진행 중인 코트" className="space-y-3">
          {current.matches.map((m) => (
            <MatchCard
              key={m.id}
              match={m}
              nameOf={nameOf}
              myId={me?.id}
              isAdmin={isAdmin}
              onRecord={(gamesA, gamesB) =>
                recordScore.mutateAsync({ matchId: m.id, gamesA, gamesB })
              }
            />
          ))}
          <RestingRow ids={resting} nameOf={nameOf} />
        </section>
      )}

      {needsNewRound && (
        <NewRoundSection
          isAdmin={isAdmin}
          nextSeq={nextSeq}
          members={members.data ?? EMPTY_MEMBERS}
          skills={skills.data}
          playRates={playRates.data}
          pairs={pairs.data}
          encounters={encounters.data}
          creating={createRound.isPending}
          onConfirm={async (rosterIds, result) => {
            setError(null)
            try {
              await createRound.mutateAsync({ seq: nextSeq, rosterIds, result })
            } catch (e) {
              setError(toErrorMessage(e, '라운드를 만들지 못했습니다'))
            }
          }}
        />
      )}
    </div>
  )
}

type NewRoundProps = {
  isAdmin: boolean
  nextSeq: number
  members: Member[]
  skills: Map<string, number> | undefined
  playRates: ReturnType<typeof usePlayRates>['data']
  pairs: ReturnType<typeof useFixedPairs>['data']
  encounters: Map<string, number> | undefined
  creating: boolean
  onConfirm: (
    rosterIds: string[],
    result: NonNullable<ReturnType<typeof useRoundStore.getState>['draft']>,
  ) => Promise<void>
}

function NewRoundSection({
  isAdmin,
  nextSeq,
  members,
  skills,
  playRates,
  pairs,
  encounters,
  creating,
  onConfirm,
}: NewRoundProps) {
  const selected = useRoundStore((s) => s.selected)
  const draft = useRoundStore((s) => s.draft)
  const toggle = useRoundStore((s) => s.toggle)
  const setSelection = useRoundStore((s) => s.setSelection)
  const clearSelection = useRoundStore((s) => s.clearSelection)
  const runMatching = useRoundStore((s) => s.runMatching)
  const clearDraft = useRoundStore((s) => s.clearDraft)

  // 처음 열면 전원 선택 상태로 시작한다
  const hasSelection = Object.keys(selected).length > 0
  useEffect(() => {
    if (members.length > 0 && !hasSelection) {
      setSelection(members.map((m) => m.id))
    }
  }, [members, hasSelection, setSelection])

  const ids = selectedIdSet(selected)
  const canMatch = ids.size >= PLAYERS_PER_COURT
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? id

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          다음 라운드는 운영진이 시작합니다.
        </CardContent>
      </Card>
    )
  }

  return (
    <section aria-label="새 라운드" className="space-y-4 border-t border-border pt-5">
      <h3 className="text-base font-medium">라운드 {nextSeq} 명단</h3>

      <RosterPicker
        members={members}
        selected={selected}
        playRates={playRates}
        onToggle={toggle}
        onSelectAll={() => setSelection(members.map((m) => m.id))}
        onClearAll={clearSelection}
      />

      {!draft ? (
        <>
          <Button
            className="h-12 w-full text-base"
            size="lg"
            disabled={!canMatch}
            onClick={() =>
              runMatching(buildCandidates(members, ids, skills, playRates), { pairs, encounters })
            }
          >
            매칭 실행
          </Button>
          {!canMatch && (
            <p className="text-center text-sm text-muted-foreground">
              최소 {PLAYERS_PER_COURT}명이 필요합니다 · 코트 {COURTS}면
            </p>
          )}
        </>
      ) : (
        <MatchingPreview
          draft={draft}
          nameOf={nameOf}
          confirming={creating}
          onRetry={clearDraft}
          onConfirm={() => onConfirm([...ids], draft)}
        />
      )}
    </section>
  )
}
