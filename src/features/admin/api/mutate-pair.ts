import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { pairKeys } from './get-pairs'

/** 페어가 바뀌면 다음 매칭 결과가 달라지므로 라운드 데이터도 무효화한다 */
function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: pairKeys.list })
    qc.invalidateQueries({ queryKey: ['round'] })
  }
}

export function useCreatePair() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ a, b }: { a: string; b: string }) => {
      // DB 의 ordered_pair 제약과 맞춘다 — (a,b) 와 (b,a) 중복 등록을 막는 규칙이다
      const [member_a, member_b] = a < b ? [a, b] : [b, a]

      const { data, error } = await supabase
        .from('fixed_pairs')
        .insert({ member_a, member_b, scope: 'permanent' })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: invalidate,
  })
}

export function useDeletePair() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('fixed_pairs').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}
