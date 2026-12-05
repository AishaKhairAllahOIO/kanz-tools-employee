import { Navigate, createBrowserRouter } from 'react-router-dom'

import { RequireAuth, authRoutes } from '@/features/auth'
import { inspectionRoutes } from '@/features/inspections'
import { profileRoutes } from '@/features/profile'
import { taskRoutes } from '@/features/tasks'
import { visitRoutes } from '@/features/visits'
import { workflowRoutes } from '@/features/workflow'
import { paths } from '@/shared/config/paths'

import { NotFoundPage } from '../components/NotFoundPage'
import { RootLayout } from '../components/RootLayout'
import { RouteError } from '../components/RouteError'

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
 *     /orders/:id/visit          RequireAuth -> VisitPage            } features/visits
 *     /orders/:id/items/:id/…    RequireAuth -> InspectionFormPage   } features/
 *     /inspections/:id           RequireAuth -> InspectionDetailPage } inspections
 *     /login                     PublicOnly  -> LoginPage            } features/auth,
 *     /forgot-password           PublicOnly  -> ForgotPasswordPage   } guarded there
 *     /forgot-password/…         PublicOnly  -> VerifyOtpPage        }
 *     /reset-password            PublicOnly  -> ResetPasswordPage    }
 *     *                          NotFoundPage
 *
 * Navigation between the work list and the account lives in the app bar's account
 * menu (features/account), not in a layout here.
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
          ...taskRoutes,
          ...profileRoutes,
          ...inspectionRoutes,
          ...workflowRoutes,
          ...visitRoutes,
        ],
      },

      ...authRoutes,

      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
