import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { queryClient } from '@/shared/api/queryClient'

/**
 * The application provider tree — EMP-0.
 *
 * Currently only React Query. Added later, in their own specs:
 *  - a session/auth bootstrap provider (EMP-1)
 *  - a toast/snackbar provider for mutation feedback (EMP-2)
 *
 * No auth bootstrap, no token reading and no API calls happen here today.
 */
interface AppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
