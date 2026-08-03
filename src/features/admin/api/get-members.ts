import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

export type Member = Tables<'members'>

export const adminKeys = {
  members: ['admin', 'members'] as const,
  accountEmails: ['admin', 'account-emails'] as const,
}

export function useMembers() {
  return useQuery({
    queryKey: adminKeys.members,
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .order('is_guest', { ascending: true })
        .order('name', { ascending: true })
      if (error) throw error
      return data
    },
  })
}

/** 회원 → 연결된 계정 이메일. 운영진이 아니면 빈 맵이 온다 */
export function useAccountEmails() {
  return useQuery({
    queryKey: adminKeys.accountEmails,
    queryFn: async (): Promise<Map<string, string>> => {
      const { data, error } = await supabase.rpc('member_account_emails')
      if (error) throw error
      return new Map(data.map((row) => [row.member_id, row.email]))
    },
  })
}
