import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/shared/api/queryKeys'
import type { AccountProfile } from '@/shared/types/api'

import { accountApi } from '../api'
import type { UpdateProfileRequest } from '../types'

/**
 * The signed-in employee's profile.
 *
 * Not a startup bootstrap: the app renders from the token's claims alone, and this
 * query runs only where the name or phone is actually shown. A 401 here is handled
 * by the shared interceptor like any other protected request.
 */
export function useAccount() {
  return useQuery<AccountProfile>({
    queryKey: queryKeys.account.me(),
    queryFn: () => accountApi.getMe(),
    // The header reads this on every screen, and each screen mounts its own header.
    // The only change the app makes itself is a rename, which writes the answer into
    // the cache, so refetching on every navigation buys nothing.
    staleTime: 5 * 60_000,
  })
}

/** Rename the signed-in account. Writes the server's answer straight into the cache. */
export function useUpdateAccount() {
  const queryClient = useQueryClient()

  return useMutation<AccountProfile, unknown, UpdateProfileRequest>({
    mutationFn: (payload) => accountApi.updateMe(payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.account.me(), profile)
    },
  })
}
