import { createBrowserRouter } from 'react-router-dom'

import { authRoutes } from '@/features/auth'
import { ordersRoutes } from '@/features/orders'
import { profileRoutes } from '@/features/profile'
import { paths } from '@/shared/config/paths'

import { FoundationPlaceholder } from '../components/FoundationPlaceholder'
import { NotFoundPage } from '../components/NotFoundPage'
import { RootLayout } from '../components/RootLayout'
import { RouteError } from '../components/RouteError'

/**
 * Route composition — EMP-0.
 *
 * The "app" layer owns the router. Features contribute `RouteObject[]` through their
 * public API and never build the router themselves. All three arrays are empty at
 * EMP-0; they fill up as each feature spec is implemented.
 */
export const router = createBrowserRouter([
  {
    path: paths.root,
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      // TODO(EMP-1): replace this placeholder with the real index redirect
      // (authenticated -> /orders, guest -> /login).
      { index: true, element: <FoundationPlaceholder /> },

      ...authRoutes,
      ...ordersRoutes,
      ...profileRoutes,

      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
