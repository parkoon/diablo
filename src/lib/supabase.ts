import { createClient } from '@supabase/supabase-js'
import { env } from '@/config/env'
import type { Database } from '@/types/database'

/**
 * Supabase 클라이언트.
 *
 * publishable key 는 **클라이언트에 노출되도록 설계된 값**이다.
 * 실제 방어선은 RLS 이며 이 키만으로는 정책을 우회할 수 없다.
 * service_role 키는 어떤 경우에도 프런트엔드에 두지 않는다.
 */
export const supabase = createClient<Database>(
  env.VITE_SUPABASE_URL,
  env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  },
)
