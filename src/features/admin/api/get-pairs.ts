import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export type PairRow = {
  id: string
  memberA: string
  memberB: string
  nameA: string
  nameB: string
}

export const pairKeys = {
  list: ['admin', 'pairs'] as const,
}

/** 영구 고정 페어 (라운드 한정 페어는 아직 쓰지 않는다) */
export function usePairs() {
  return useQuery({
    queryKey: pairKeys.list,
    queryFn: async (): Promise<PairRow[]> => {
      const { data, error } = await supabase
        .from('fixed_pairs')
        .select('id, member_a, member_b')
        .eq('scope', 'permanent')
        .order('created_at')
      if (error) throw error
      if (data.length === 0) return []

      const ids = [...new Set(data.flatMap((p) => [p.member_a, p.member_b]))]
      const { data: members, error: memberErr } = await supabase
        .from('members')
        .select('id, name')
        .in('id', ids)
      if (memberErr) throw memberErr

      const nameOf = new Map(members.map((m) => [m.id, m.name]))
      return data.map((p) => ({
        id: p.id,
        memberA: p.member_a,
        memberB: p.member_b,
        nameA: nameOf.get(p.member_a) ?? '(알 수 없음)',
        nameB: nameOf.get(p.member_b) ?? '(알 수 없음)',
      }))
    },
  })
}
