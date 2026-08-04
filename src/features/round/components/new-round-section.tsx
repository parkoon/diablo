import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { COURTS, PLAYERS_PER_COURT } from '@/config/constants'
import { toErrorMessage } from '@/utils/errors'
import {
  buildCandidates,
  useEncounters,
  useFixedPairs,
  usePlayRates,
  useSkills,
  type Member,
} from '../api/get-round-data'
import { useCreateRound } from '../api/mutate-round'
import { selectedIdSet, useRoundStore } from '../stores/round-store'
import { MatchingPreview } from './matching-preview'
import { RosterPicker } from './roster-picker'

type Props = {
  date: string
  isAdmin: boolean
  nextSeq: number
  members: Member[]
  nameOf: (id: string) => string
}

/**
 * 다음 라운드 편성 — 명단 선택 → 매칭 실행 → 확정.
 *
 * 매칭에만 필요한 쿼리(실력·출전율·페어·만남)는 이 컴포넌트가 직접 가진다.
 * 라운드 화면이 대신 받아서 내려주면 props 가 계속 불어난다.
 */
export function NewRoundSection({ date, isAdmin, nextSeq, members, nameOf }: Props) {
  const skills = useSkills()
  const playRates = usePlayRates(date)
  const pairs = useFixedPairs()
  const encounters = useEncounters()
  const createRound = useCreateRound(date)

  const selected = useRoundStore((s) => s.selected)
  const draft = useRoundStore((s) => s.draft)
  const toggle = useRoundStore((s) => s.toggle)
  const setSelection = useRoundStore((s) => s.setSelection)
  const clearSelection = useRoundStore((s) => s.clearSelection)
  const runMatching = useRoundStore((s) => s.runMatching)
  const clearDraft = useRoundStore((s) => s.clearDraft)

  const [error, setError] = useState<string | null>(null)

  // 처음 열면 전원 선택 상태로 시작한다.
  // 두 번째 라운드부터는 직전 선택이 남아 있으므로 건드리지 않는다 (기획서 §2)
  const hasSelection = Object.keys(selected).length > 0
  useEffect(() => {
    if (members.length > 0 && !hasSelection) {
      setSelection(members.map((m) => m.id))
    }
  }, [members, hasSelection, setSelection])

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          다음 라운드는 운영진이 시작합니다.
        </CardContent>
      </Card>
    )
  }

  const ids = selectedIdSet(selected)
  const canMatch = ids.size >= PLAYERS_PER_COURT

  const confirm = async () => {
    if (!draft) return
    setError(null)
    try {
      await createRound.mutateAsync({ seq: nextSeq, rosterIds: [...ids], result: draft })
      // 확정된 결과가 스토어에 남으면 다음 라운드 편성 화면에
      // 방금 저장한 배정이 그대로 다시 떠서, 매칭을 돌리지 않고
      // 같은 조합을 한 번 더 확정할 수 있게 된다.
      clearDraft()
    } catch (e) {
      setError(toErrorMessage(e, '라운드를 만들지 못했습니다'))
    }
  }

  return (
    <section aria-label="새 라운드" className="space-y-4 border-t border-border pt-5">
      <h3 className="text-base font-medium">라운드 {nextSeq} 명단</h3>

      <RosterPicker
        members={members}
        selected={selected}
        playRates={playRates.data}
        onToggle={toggle}
        onSelectAll={() => setSelection(members.map((m) => m.id))}
        onClearAll={clearSelection}
      />

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {!draft ? (
        <>
          <Button
            className="h-12 w-full text-base"
            size="lg"
            disabled={!canMatch}
            onClick={() =>
              runMatching(buildCandidates(members, ids, skills.data, playRates.data), {
                pairs: pairs.data,
                encounters: encounters.data,
              })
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
          confirming={createRound.isPending}
          onRetry={clearDraft}
          onConfirm={confirm}
        />
      )}
    </section>
  )
}
