import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Title, TitleDivision, TitleResult, TitleTier } from '@/types/title'

export const titleKeys = {
  list: ['admin', 'titles'] as const,
}

export function useTitles() {
  return useQuery({
    queryKey: titleKeys.list,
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
