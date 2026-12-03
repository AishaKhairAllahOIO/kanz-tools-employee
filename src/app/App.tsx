import { RouterProvider } from 'react-router-dom'

import { AppProviders } from './providers/AppProviders'
import { router } from './router/router'
import { setupAuthBridge } from './setupAuthBridge'

/**
 * Composition root — EMP-1.
 *
 *   main.tsx -> App -> AppProviders (QueryClientProvider) -> RouterProvider -> RootLayout
 *
 * The auth bridge is wired at module scope, before the first render, so the Axios
 * interceptor can never fire against an unconfigured bridge.
 */
setupAuthBridge()

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
