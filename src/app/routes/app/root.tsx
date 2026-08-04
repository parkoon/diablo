import { NavLink, Outlet } from 'react-router'
import { CalendarDays, LogOut, Settings, Trophy } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useIsAdmin, useMe, useSignOut } from '@/lib/auth'

const NAV = [
  { to: '/round', label: '라운드', icon: CalendarDays, adminOnly: false },
  { to: '/ranking', label: '랭킹', icon: Trophy, adminOnly: false },
  { to: '/admin', label: '관리', icon: Settings, adminOnly: true },
] as const

/**
 * 모바일 전용 레이아웃.
 *
 * 폭은 `MOBILE_WIDTH` 한 곳에서만 정의하고 헤더·본문·하단탭이 모두 같은 값을 쓴다.
 * 데스크톱에서는 그 폭이 가운데 정렬되어 폰 화면처럼 보인다.
 */
const MOBILE_WIDTH = 'mx-auto w-full max-w-[26rem]'

export default function AppRoot() {
  const { data: me } = useMe()
  const isAdmin = useIsAdmin()
  const signOut = useSignOut()
  const nav = NAV.filter((item) => !item.adminOnly || isAdmin)

  return (
    <div className={cn(MOBILE_WIDTH, 'flex min-h-dvh flex-col border-x border-border bg-background')}>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur-md">
        <span className="flex-1 truncate font-medium">테니스 클럽 매칭</span>
        {me && (
          <>
            <span className="text-sm text-muted-foreground">{me.name}</span>
            <button
              type="button"
              onClick={signOut}
              aria-label="로그아웃"
              className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted-foreground active:bg-muted"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </>
        )}
      </header>

      {/* 하단 탭(56px) + 홈 인디케이터 높이만큼 비워 마지막 요소가 가리지 않게 한다 */}
      <main className="flex-1 px-4 pt-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>

      <nav
        aria-label="주요 메뉴"
        className={cn(
          MOBILE_WIDTH,
          'fixed inset-x-0 bottom-0 z-20 border-x border-t bg-background/95 backdrop-blur-md',
        )}
      >
        <ul className="flex items-stretch pb-[env(safe-area-inset-bottom)]">
          {nav.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors active:bg-muted',
                    isActive ? 'text-foreground' : 'text-muted-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('size-5', isActive && 'stroke-[2.25]')} aria-hidden />
                    <span className={cn(isActive && 'font-medium')}>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
