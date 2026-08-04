import { useState } from 'react'
import { Ban, Check, Lock, Pencil, Undo2 } from 'lucide-react'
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
  /** 운영진 정정 — 이미 기록된 스코어를 고친다 */
  onAmend: (gamesA: number, gamesB: number) => Promise<unknown>
  /** 미완 처리 / 되돌리기 */
  onSetVoid: (voided: boolean) => Promise<unknown>
}

export function MatchCard({
  match,
  nameOf,
  myId,
  isAdmin,
  onRecord,
  onAmend,
  onSetVoid,
}: Props) {
  const [winner, setWinner] = useState<'A' | 'B' | null>(null)
  const [amending, setAmending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const done = match.status === 'done'
  const voided = match.status === 'void'
  const isParticipant = !!myId && [match.a1, match.a2, match.b1, match.b2].includes(myId)

  // 기록은 참가자 본인 또는 운영진(대신 기록)만. 정정은 운영진만.
  const canRecord = !done && !voided && (isParticipant || isAdmin)
  const entryOpen = canRecord || amending

  const run = async (fn: () => Promise<unknown>, fallback: string) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      setWinner(null)
      setAmending(false)
    } catch (e) {
      setError(toErrorMessage(e, fallback))
    } finally {
      setBusy(false)
    }
  }

  const submitScore = (loserGames: number) => {
    if (!winner) return
    const a = winner === 'A' ? WINNING_GAMES : loserGames
    const b = winner === 'B' ? WINNING_GAMES : loserGames
    return run(
      () => (amending ? onAmend(a, b) : onRecord(a, b)),
      amending ? '정정에 실패했습니다' : '기록에 실패했습니다',
    )
  }

  const teamAWon = done && (match.games_a ?? 0) > (match.games_b ?? 0)

  return (
    <Card className={cn('gap-0 py-4', voided && 'opacity-60')}>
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
          {voided && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Ban className="size-3" aria-hidden />
              미완 · 전적 미반영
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

        {!done && !voided && !canRecord && (
          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Lock className="size-3" aria-hidden />이 매치 참가자만 기록할 수 있어요
          </p>
        )}

        {entryOpen && (
          <div className="space-y-2 border-t border-border pt-3">
            {!winner ? (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {amending ? '정정할 승자를 고르세요' : '이긴 팀을 고르세요'}
                  </p>
                  {amending && (
                    <Button variant="ghost" size="sm" onClick={() => setAmending(false)}>
                      취소
                    </Button>
                  )}
                </div>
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
                      disabled={busy}
                      onClick={() => submitScore(g)}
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
          </div>
        )}

        {isAdmin && !amending && (
          <div className="flex gap-2 border-t border-border pt-3">
            {done && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setWinner(null)
                  setAmending(true)
                }}
              >
                <Pencil className="size-3.5" aria-hidden />
                기록 정정
              </Button>
            )}
            {!done && !voided && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => run(() => onSetVoid(true), '미완 처리에 실패했습니다')}
              >
                <Ban className="size-3.5" aria-hidden />
                미완 처리
              </Button>
            )}
            {voided && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => run(() => onSetVoid(false), '되돌리기에 실패했습니다')}
              >
                <Undo2 className="size-3.5" aria-hidden />
                되돌리기
              </Button>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
