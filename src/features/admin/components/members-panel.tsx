import { useState } from 'react'
import { Pencil, Plus, UserPlus, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { MemberFormDrawer } from './member-form-drawer'
import { useAccountEmails, useMembers, type Member } from '../api/get-members'

export function MembersPanel() {
  const { data: members, isPending, error } = useMembers()
  const { data: emails } = useAccountEmails()
  const [editing, setEditing] = useState<Member | undefined>()
  const [asGuest, setAsGuest] = useState(false)
  const [open, setOpen] = useState(false)

  // 회원과 게스트는 등록 이후 서로 바꿀 수 없으므로 등록 입구를 나눈다
  const openNew = (guest: boolean) => {
    setEditing(undefined)
    setAsGuest(guest)
    setOpen(true)
  }
  const openEdit = (m: Member) => {
    setEditing(m)
    setAsGuest(m.is_guest)
    setOpen(true)
  }

  if (isPending) return <p className="py-8 text-center text-sm text-muted-foreground">불러오는 중…</p>
  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        회원을 불러오지 못했습니다: {error.message}
      </p>
    )
  }

  const active = members.filter((m) => m.active)
  const inactive = members.filter((m) => !m.active)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          회원 {active.filter((m) => !m.is_guest).length}명
          {active.some((m) => m.is_guest) &&
            ` · 게스트 ${active.filter((m) => m.is_guest).length}명`}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="lg" onClick={() => openNew(true)}>
            <UserPlus aria-hidden />
            게스트
          </Button>
          <Button size="lg" onClick={() => openNew(false)}>
            <Plus aria-hidden />
            회원
          </Button>
        </div>
      </div>

      {members.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            아직 등록된 회원이 없습니다.
            <br />
            우측 상단 추가 버튼으로 시작하세요.
          </CardContent>
        </Card>
      ) : (
        <Card className="py-0">
          <CardContent className="divide-y divide-border px-0">
            {[...active, ...inactive].map((m) => (
              <MemberRow
                key={m.id}
                member={m}
                email={emails?.get(m.id)}
                onEdit={() => openEdit(m)}
              />
            ))}
          </CardContent>
        </Card>
      )}

      <MemberFormDrawer
        open={open}
        onOpenChange={setOpen}
        member={editing}
        linkedEmail={editing ? emails?.get(editing.id) : undefined}
        asGuest={asGuest}
      />
    </div>
  )
}

function MemberRow({
  member,
  email,
  onEdit,
}: {
  member: Member
  email?: string
  onEdit: () => void
}) {
  // 행 전체를 탭 영역으로 쓴다 — 모바일에서 작은 아이콘만 노리게 하지 않는다
  return (
    <button
      type="button"
      onClick={onEdit}
      className="flex min-h-14 w-full items-center gap-2 px-4 py-2.5 text-left active:bg-muted"
      aria-label={`${member.name} 수정`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className={member.active ? '' : 'text-muted-foreground line-through'}>
            {member.name}
          </span>
          {member.role === 'admin' && <Tag>운영진</Tag>}
          {member.is_guest && <Tag>게스트</Tag>}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {member.is_guest ? (
            '계정 없음'
          ) : email ? (
            <span className="inline-flex items-center gap-1">
              <UserRound className="size-3" aria-hidden />
              {email}
            </span>
          ) : (
            '계정 미연결 — 로그인할 수 없습니다'
          )}
        </p>
      </div>

      <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  )
}

function Tag({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
      {children}
    </span>
  )
}
