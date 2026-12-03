import { Navigate, createBrowserRouter } from 'react-router-dom'

import { RequireAuth, authRoutes } from '@/features/auth'
import { inspectionRoutes } from '@/features/inspections'
import { profileRoutes } from '@/features/profile'
import { taskRoutes } from '@/features/tasks'
import { workflowRoutes } from '@/features/workflow'
import { paths } from '@/shared/config/paths'

import { NotFoundPage } from '../components/NotFoundPage'
import { RootLayout } from '../components/RootLayout'
import { RouteError } from '../components/RouteError'
import { TabLayout } from '../components/TabLayout'

/**
 * Route composition.
 *
 * The "app" layer owns the router. Features contribute `RouteObject[]` through their
 * public API and never build the router themselves.
 *
 * Shape:
 *   /                            RootLayout (Suspense + route error boundary)
 *     index                      RequireAuth -> redirect to /tasks
 *     /tasks                     RequireAuth -> TasksPage            } features/tasks
 *     /tasks/:taskId             RequireAuth -> TaskDetailPage       }
 *     /profile                   RequireAuth -> ProfilePage          } features/profile
 *     /orders/:id/items/:id/…    RequireAuth -> InspectionFormPage   } features/
 *     /inspections/:id           RequireAuth -> InspectionDetailPage } inspections
 *     /login                     PublicOnly  -> LoginPage            } features/auth,
 *     /forgot-password           PublicOnly  -> ForgotPasswordPage   } guarded there
 *     /forgot-password/…         PublicOnly  -> VerifyOtpPage        }
 *     /reset-password            PublicOnly  -> ResetPasswordPage    }
 *     *                          NotFoundPage
 *
 * Signed-in screens sit in `TabLayout`, which adds the bottom navigation on /tasks and
 * /profile only.
 *
 * The root index redirects rather than rendering the list in two places, so
 * `/tasks` is the one canonical URL for the work list.
 */
export const router = createBrowserRouter([
  {
    path: paths.root,
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          { index: true, element: <Navigate to={paths.tasks} replace /> },
          {
            element: <TabLayout />,
            children: [...taskRoutes, ...profileRoutes, ...inspectionRoutes, ...workflowRoutes],
          },
        ],
      },

      ...authRoutes,

      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
