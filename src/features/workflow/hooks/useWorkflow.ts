import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/shared/api/queryKeys'

import { workflowApi } from '../api'
import { settlementKey } from '../lib/idempotency'
import type {
  CompanyArrivalRequest,
  DispatchOrderRequest,
  HandoverOrderRequest,
  InsuranceSettlement,
  OutboundCommandResult,
  ReturnPickupRequest,
  ReturnUnitEvidence,
  SettleInsuranceRequest,
} from '../types'

/**
 * Workflow mutations.
 *
 * None is optimistic. Each is irreversible from this app and each can be refused for
 * a reason the client cannot see (custody, payment state), so the UI shows a change
 * only once the server has agreed to it.
 *
 * What a command changes is always task state, so each one invalidates the whole
 * `tasks` family — list, groups and details refresh together.
 */

export function useDispatchOrder(orderId: string) {
  const queryClient = useQueryClient()

  return useMutation<OutboundCommandResult, unknown, DispatchOrderRequest>({
    mutationFn: (payload) => workflowApi.dispatchOrder(orderId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
  })
}

export function useHandoverOrder(orderId: string) {
  const queryClient = useQueryClient()

  return useMutation<OutboundCommandResult, unknown, HandoverOrderRequest>({
    mutationFn: (payload) => workflowApi.handoverOrder(orderId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
  })
}

/**
 * Whether this session recorded the unit as MISSING.
 *
 * The backend leaves a missing return ASSIGNED and offers no way to read the event
 * back, so after a reload the screen cannot know — a later attempt is refused with
 * RETURN_PICKUP_CONFLICT, which the screen then explains. Within a session the answer
 * is kept here so the employee is not offered a button that is certain to fail.
 */
export function useReportedMissing(taskId: string): boolean {
  const { data } = useQuery<boolean>({
    queryKey: queryKeys.workflow.reportedMissing(taskId),
    queryFn: () => false,
    staleTime: Infinity,
    gcTime: Infinity,
  })
  return data === true
}

export function useReturnPickup(taskId: string, orderId: string) {
  const queryClient = useQueryClient()

  return useMutation<ReturnUnitEvidence, unknown, ReturnPickupRequest>({
    mutationFn: (payload) => workflowApi.returnPickup(taskId, payload),
    onSuccess: (_result, payload) => {
      if (payload.outcome === 'MISSING') {
        queryClient.setQueryData(queryKeys.workflow.reportedMissing(taskId), true)
      } else {
        // Collecting the unit is what triggers the insurance settlement (AutoSettlement).
        queryClient.setQueryData(queryKeys.workflow.pendingSettlement(taskId), true)
      }
      // A PICKED_UP call creates the RETURN inspection on the server.
      void queryClient.invalidateQueries({ queryKey: queryKeys.inspections.byOrder(orderId) })
      return queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })
    },
  })
}

export function useCompanyArrival(taskId: string) {
  const queryClient = useQueryClient()

  return useMutation<ReturnUnitEvidence, unknown, CompanyArrivalRequest>({
    mutationFn: (payload) => workflowApi.companyArrival(taskId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
  })
}

/** The settlement recorded in this session for an item, or null. */
export function useSettlement(orderItemId: string): InsuranceSettlement | null {
  const { data } = useQuery<InsuranceSettlement | null>({
    queryKey: queryKeys.workflow.settlement(orderItemId),
    queryFn: () => null,
    staleTime: Infinity,
    gcTime: Infinity,
  })
  return data ?? null
}

interface SettleVariables {
  orderId: string
  orderItemId: string
  payload: SettleInsuranceRequest
}

/**
 * Settle one item's insurance.
 *
 * The idempotency key is derived, not random (see `lib/idempotency.ts`), so pressing
 * the button twice — or again after reopening the screen — replays the stored result
 * instead of settling twice. The result is cached because no endpoint reads it back.
 */
export function useSettleInsurance() {
  const queryClient = useQueryClient()

  return useMutation<InsuranceSettlement, unknown, SettleVariables>({
    mutationFn: ({ orderId, orderItemId, payload }) =>
      workflowApi.settleInsurance(
        orderId,
        orderItemId,
        payload,
        settlementKey(orderItemId, payload.conditionReportId, payload.cashReceivedConfirmed === true),
      ),
    onSuccess: (settlement) => {
      queryClient.setQueryData(queryKeys.workflow.settlement(settlement.orderItemId), settlement)
    },
  })
}

/**
 * Whether this session collected the unit and has not yet settled its insurance.
 *
 * Kept in memory only, on purpose: settlement moves money, so it runs right after the
 * employee confirms the pickup (the confirmation says so) and never merely because a
 * screen was opened.
 */
export function usePendingSettlement(taskId: string): { pending: boolean; clear: () => void } {
  const queryClient = useQueryClient()
  const { data } = useQuery<boolean>({
    queryKey: queryKeys.workflow.pendingSettlement(taskId),
    queryFn: () => false,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  return {
    pending: data === true,
    clear: () => queryClient.setQueryData(queryKeys.workflow.pendingSettlement(taskId), false),
  }
}
