import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/database'
import { adminKeys, type Member } from './get-members'

function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: adminKeys.members })
    qc.invalidateQueries({ queryKey: adminKeys.accountEmails })
  }
}

export function useCreateMember() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (input: TablesInsert<'members'>) => {
      const { data, error } = await supabase.from('members').insert(input).select().single()
      if (error) throw error
      return data
    },
    onSuccess: invalidate,
  })
}

export function useUpdateMember() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & Partial<Member>) => {
      const { data, error } = await supabase
        .from('members')
        .update(patch)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: invalidate,
  })
}

/**
 * 계정 연결은 RPC 를 거친다.
 * 클라이언트는 auth.users 를 읽을 수 없어 이메일로 찾는 일을 서버가 해야 한다.
 */
export function useLinkAccount() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ memberId, email }: { memberId: string; email: string }) => {
      const { error } = await supabase.rpc('link_member_account', {
        p_member_id: memberId,
        p_email: email,
      })
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useUnlinkAccount() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase.rpc('unlink_member_account', { p_member_id: memberId })
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}
