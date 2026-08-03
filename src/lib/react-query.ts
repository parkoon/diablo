import { QueryClient } from '@tanstack/react-query'

export const queryConfig = {
  queries: {
    staleTime: 30_000,
    retry: 1,
    refetchOnWindowFocus: false,
  },
} as const

export function createQueryClient() {
  return new QueryClient({ defaultOptions: queryConfig })
}
