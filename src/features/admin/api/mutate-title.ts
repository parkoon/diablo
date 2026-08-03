import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TitleDivision, TitleResult, TitleTier } from '@/types/title'
import { titleKeys } from './get-titles'

/** 랭킹 뷰가 타이틀 점수를 합산하므로 함께 무효화한다 */
function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: titleKeys.list })
    qc.invalidateQueries({ queryKey: ['ranking'] })
  }
}

export type TitleInput = {
  memberId: string
  name: string
  tier: TitleTier
  division: TitleDivision
  association?: string | null
  result: TitleResult
  year: number
}

export function useCreateTitle() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (input: TitleInput) => {
      const { data, error } = await supabase
        .from('titles')
        .insert({
          member_id: input.memberId,
          name: input.name,
          tier: input.tier,
          division: input.division,
          association: input.association?.trim() || null,
          result: input.result,
          year: input.year,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: invalidate,
  })
}

export function useDeleteTitle() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('titles').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}
