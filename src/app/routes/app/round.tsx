import { useMemo } from 'react'
import { useIsAdmin, useMe } from '@/lib/auth'
import { toErrorMessage } from '@/utils/errors'
import { today } from '@/utils/date'
import { MatchCard } from '@/features/round/components/match-card'
import { RestingRow } from '@/features/round/components/matching-preview'
import { NewRoundSection } from '@/features/round/components/new-round-section'
import { useRoundBoard } from '@/features/round/hooks/use-round-board'
import {
  useAmendScore,
  useRecordScore,
  useSetMatchVoid,
} from '@/features/round/api/mutate-round'

export default function RoundRoute() {
  const date = useMemo(today, [])

  const { data: me } = useMe()
  const isAdmin = useIsAdmin()

  const board = useRoundBoard(date)
  const recordScore = useRecordScore(date)
  const amendScore = useAmendScore(date)
  const setVoid = useSetMatchVoid(date)

  if (board.isPending) {
    return <p className="py-10 text-center text-sm text-muted-foreground">불러오는 중…</p>
  }

  if (board.error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        데이터를 불러오지 못했습니다: {toErrorMessage(board.error)}
      </p>
    )
  }

  const { current } = board

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">
          {current ? `라운드 ${current.seq}` : '오늘의 첫 라운드'}
        </h2>
        <span className="text-xs text-muted-foreground">{date}</span>
      </div>

      {current && (
        <section aria-label="진행 중인 코트" className="space-y-3">
          {current.matches.map((m) => (
            <MatchCard
              key={m.id}
              match={m}
              nameOf={board.nameOf}
              myId={me?.id}
              isAdmin={isAdmin}
              onRecord={(gamesA, gamesB) =>
                recordScore.mutateAsync({ matchId: m.id, gamesA, gamesB })
              }
              onAmend={(gamesA, gamesB) =>
                amendScore.mutateAsync({ matchId: m.id, gamesA, gamesB })
              }
              onSetVoid={(voided) => setVoid.mutateAsync({ matchId: m.id, voided })}
            />
          ))}
          <RestingRow ids={board.restingIds} nameOf={board.nameOf} />
        </section>
      )}

      {board.needsNewRound && (
        <NewRoundSection
          date={date}
          isAdmin={isAdmin}
          nextSeq={board.nextSeq}
          members={board.members}
          nameOf={board.nameOf}
        />
      )}
    </div>
  )
}
