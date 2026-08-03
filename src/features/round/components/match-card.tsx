import { useState } from 'react'
import { Check, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { VALID_LOSER_GAMES, WINNING_GAMES } from '@/config/constants'
import { toErrorMessage } from '@/utils/errors'
import { cn } from '@/utils/cn'
import type { Match } from '../api/get-round-data'

type Props = {
  match: Match
  nameOf: (id: string) => string
  /** 지금 로그인한 사람의 members.id */
  myId: string | undefined
  isAdmin: boolean
  onRecord: (gamesA: number, gamesB: number) => Promise<unknown>
}

export function MatchCard({ match, nameOf, myId, isAdmin, onRecord }: Props) {
  const [winner, setWinner] = useState<'A' | 'B' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const done = match.status === 'done'
  const isParticipant = !!myId && [match.a1, match.a2, match.b1, match.b2].includes(myId)
  const canRecord = !done && (isParticipant || isAdmin)

  const submit = async (loserGames: number) => {
    if (!winner) return
    setSaving(true)
    setError(null)
    try {
      const a = winner === 'A' ? WINNING_GAMES : loserGames
      const b = winner === 'B' ? WINNING_GAMES : loserGames
      await onRecord(a, b)
      setWinner(null)
    } catch (e) {
      setError(toErrorMessage(e, '기록에 실패했습니다'))
    } finally {
      setSaving(false)
    }
  }

  const teamAWon = done && (match.games_a ?? 0) > (match.games_b ?? 0)

  return (
    <Card className="gap-0 py-4">
      <CardContent className="space-y-3 px-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-[0.1em] text-primary">
            코트 {match.court_no}
          </span>
          {done && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Check className="size-3" aria-hidden />
              기록 완료
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className={cn('flex-1 text-sm leading-tight', done && teamAWon && 'font-semibold')}>
            <div>{nameOf(match.a1)}</div>
            <div>{nameOf(match.a2)}</div>
          </div>

          <div className="text-center">
            {done ? (
              <span className="text-lg font-semibold tabular-nums">
                {match.games_a} : {match.games_b}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">vs</span>
            )}
          </div>

          <div
            className={cn(
              'flex-1 text-right text-sm leading-tight',
              done && !teamAWon && 'font-semibold',
            )}
          >
            <div>{nameOf(match.b1)}</div>
            <div>{nameOf(match.b2)}</div>
          </div>
        </div>

        {!done && !canRecord && (
          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Lock className="size-3" aria-hidden />이 매치 참가자만 기록할 수 있어요
          </p>
        )}

        {canRecord && (
          <div className="space-y-2 border-t border-border pt-3">
            {!winner ? (
              <>
                <p className="text-xs text-muted-foreground">이긴 팀을 고르세요</p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="h-12 flex-1 whitespace-normal leading-tight"
                    onClick={() => setWinner('A')}
                  >
                    {nameOf(match.a1)} · {nameOf(match.a2)}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    className="h-12 flex-1 whitespace-normal leading-tight"
                    onClick={() => setWinner('B')}
                  >
                    {nameOf(match.b1)} · {nameOf(match.b2)}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">진 팀이 얻은 게임 수</p>
                  <Button variant="ghost" size="sm" onClick={() => setWinner(null)}>
                    다시
                  </Button>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {VALID_LOSER_GAMES.map((g) => (
                    <Button
                      key={g}
                      size="lg"
                      className="h-12 text-base tabular-nums"
                      disabled={saving}
                      onClick={() => submit(g)}
                      aria-label={`${WINNING_GAMES} 대 ${g}`}
                    >
                      {g}
                    </Button>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  6게임 선취 · 5:5 면 타이브레이크로 6:5
                </p>
              </>
            )}

            {error && (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
