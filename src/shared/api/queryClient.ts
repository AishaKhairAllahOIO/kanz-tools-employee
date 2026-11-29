import { QueryClient } from '@tanstack/react-query'

import { getErrorStatus } from '@/shared/api/errors'

/**
 * The shared QueryClient — EMP-0.
 *
 * Conservative defaults chosen for a field user on mobile data. No queries or
 * mutations are defined anywhere yet: the API contract is
 * TBD — API contract not available yet.
 */
const MAX_SERVER_RETRIES = 2

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Lists go stale quickly; a per-query override raises this where it makes sense.
      staleTime: 30_000,
      // The user is on a phone. Refocus churn costs them data for no benefit.
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        const status = getErrorStatus(error)
        // Never auto-retry a 4xx — it will fail again the same way.
        if (status !== undefined && status < 500) return false
        return failureCount < MAX_SERVER_RETRIES
      },
    },
    mutations: {
      // A mutation changes state. Retrying it automatically risks doing it twice.
      retry: false,
    },
  },
})
