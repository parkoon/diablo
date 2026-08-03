import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { byRecency, type Title, type TitleDivision, type TitleResult, type TitleTier } from '@/types/title'

export type RankingRow = {
  memberId: string
  name: string
  titlePoints: number
  clubPoints: number
  totalPoints: number
  wins: number
  losses: number
  gameWinRate: number
  /** 최근순으로 정렬된 이 회원의 타이틀 */
  titles: Title[]
}

export const rankingKeys = {
  rankings: ['ranking', 'total'] as const,
  titles: ['ranking', 'titles'] as const,
}

/** 등록된 전국대회 타이틀 전체 (배점 포함) */
export function useTitles() {
  return useQuery({
    queryKey: rankingKeys.titles,
    queryFn: async (): Promise<Title[]> => {
      const { data, error } = await supabase
        .from('title_points')
        .select('*, members(name)')
        .order('year', { ascending: false })
      if (error) throw error

      return data
        .filter((t): t is typeof t & { id: string; member_id: string } => !!t.id && !!t.member_id)
        .map((t) => ({
          id: t.id,
          memberId: t.member_id,
          memberName: (t.members as { name: string } | null)?.name ?? '(알 수 없음)',
          name: t.name ?? '',
          tier: (t.tier === 'ranking' ? 'ranking' : 'non_ranking') as TitleTier,
          division: (t.division === 'open' ? 'open' : 'rookie') as TitleDivision,
          association: t.association ?? null,
          result: (t.result ?? 'main_draw') as TitleResult,
          year: t.year ?? 0,
          points: t.points ?? 0,
        }))
    },
  })
}

/**
 * 랭킹 = 타이틀 점수 + 누적 승수.
 *
 * 회원별 타이틀 목록을 함께 붙여서 화면이 펼치기를 위해 다시 조회하지 않게 한다.
 * 62건 규모라 한 번에 받아서 클라이언트에서 묶는 편이 왕복보다 싸다.
 */
export function useRankings() {
  const titles = useTitles()

  const query = useQuery({
    queryKey: rankingKeys.rankings,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('member_rankings')
        .select('*')
        .order('total_points', { ascending: false })
      if (error) throw error
      return data
    },
  })

  const byMember = new Map<string, Title[]>()
  for (const t of titles.data ?? []) {
    const list = byMember.get(t.memberId)
    if (list) list.push(t)
    else byMember.set(t.memberId, [t])
  }
  for (const list of byMember.values()) list.sort(byRecency)

  const rows: RankingRow[] = (query.data ?? [])
    .filter((r): r is typeof r & { member_id: string; name: string } => !!r.member_id && !!r.name)
    .map((r) => ({
      memberId: r.member_id,
      name: r.name,
      titlePoints: r.title_points ?? 0,
      clubPoints: r.club_points ?? 0,
      totalPoints: r.total_points ?? 0,
      wins: r.wins ?? 0,
      losses: r.losses ?? 0,
      gameWinRate: r.game_win_rate ?? 0.5,
      titles: byMember.get(r.member_id) ?? [],
    }))

  return {
    data: query.data ? rows : undefined,
    isPending: query.isPending || titles.isPending,
    error: query.error ?? titles.error,
  }
}
