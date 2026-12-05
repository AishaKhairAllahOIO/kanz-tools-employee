import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/shared/api/queryKeys'

import { visitsApi } from '../api'
import type { CompleteVisitRequest, TechnicianVisit, VisitCompletion } from '../types'

/** One visit, by order id. A 404 means "no such visit" or "not yours" — see the api file. */
export function useVisit(orderId: string) {
  return useQuery<TechnicianVisit>({
    queryKey: queryKeys.visits.detail(orderId),
    queryFn: () => visitsApi.getVisit(orderId),
  })
}

/**
 * Report the visit's outcome.
 *
 * Not optimistic: the result is final, and the server can refuse it for reasons the
 * client cannot see (the visit not yet confirmed, the fee payment). On success the
 * visit is re-read so the screen shows the stored outcome and the new status.
 */
export function useCompleteVisit(orderId: string) {
  const queryClient = useQueryClient()

  return useMutation<VisitCompletion, unknown, CompleteVisitRequest>({
    mutationFn: (payload) => visitsApi.completeVisit(orderId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.visits.detail(orderId) }),
  })
}
