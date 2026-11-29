import { RouterProvider } from 'react-router-dom'

import { AppProviders } from './providers/AppProviders'
import { router } from './router/router'

/**
 * Composition root — EMP-0.
 *
 *   main.tsx -> App -> AppProviders (QueryClientProvider) -> RouterProvider -> RootLayout
 */
export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
