import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/shared/api/queryKeys'

import { inspectionsApi } from '../api'
import type { ConditionInspection, CreateInspectionRequest } from '../types'

/**
 * Every inspection recorded on one order, both stages.
 *
 * A 404 here means the employee has no task on the order; an empty array means they
 * do, and nothing has been inspected yet.
 */
export function useOrderInspections(orderId: string) {
  return useQuery<ConditionInspection[]>({
    queryKey: queryKeys.inspections.byOrder(orderId),
    queryFn: () => inspectionsApi.listOrderInspections(orderId),
  })
}

/** One inspection in full. */
export function useInspection(inspectionId: string) {
  return useQuery<ConditionInspection>({
    queryKey: queryKeys.inspections.detail(inspectionId),
    queryFn: () => inspectionsApi.getInspection(inspectionId),
  })
}

interface CreateInspectionVariables {
  orderId: string
  orderItemId: string
  payload: CreateInspectionRequest
}

/**
 * Record the pre-delivery inspection for one item.
 *
 * No optimistic update: this write is irreversible — there is no update or delete
 * endpoint — and it can be rejected for reasons the client cannot see (the unit's
 * custody state). Showing it as done before the server agrees would be a lie the UI
 * then has to retract.
 *
 * On success the order's inspection list is invalidated, which is what flips the
 * form page over to its read-only summary, and the task list is invalidated because
 * inspecting every item is what unlocks dispatch.
 */
export function useCreateInspection() {
  const queryClient = useQueryClient()

  return useMutation<ConditionInspection, unknown, CreateInspectionVariables>({
    mutationFn: ({ orderId, orderItemId, payload }) =>
      inspectionsApi.createInspection(orderId, orderItemId, payload),

    onSuccess: (inspection, variables) => {
      queryClient.setQueryData(queryKeys.inspections.detail(inspection.id), inspection)
      void queryClient.invalidateQueries({
        queryKey: queryKeys.inspections.byOrder(variables.orderId),
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })
    },
  })
}
