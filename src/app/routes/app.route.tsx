import {
  createRoute,
  lazyRouteComponent,
  Outlet,
  redirect,
} from '@tanstack/react-router'
import { rootRoute } from '@/app/routes/root.route'
import { requireAuth } from '@/app/middleware/require-auth'
import { AppLayout } from '@/app/layout/app-layout'
import { useAuthStore } from '@/store/auth.store'
import { landing } from '@/lib/permissions'
import AuthScreen from '@/features/auth/auth-screen'
import { EntityPageLoading } from '@/components/entity-page-loading'
export const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: requireAuth,
  component: () => (
    <AppLayout>
      <Outlet />
    </AppLayout>
  ),
})
export const indexRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ href: landing(useAuthStore.getState().user!) })
  },
})
export const usersRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/users',
  beforeLoad: requireAuth,
  component: lazyRouteComponent(() => import('@/features/users/users-screen')),
  pendingComponent: () => <EntityPageLoading />,
})
export const permissionsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/permissions',
  beforeLoad: requireAuth,
  component: lazyRouteComponent(
    () => import('@/features/permissions/permissions-screen'),
  ),
  pendingComponent: () => <EntityPageLoading />,
})
export const changePasswordRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/change-password',
  component: () => <AuthScreen kind="change-password" />,
})
export const forbiddenRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/forbidden',
  component: () => (
    <div className="p-6">
      <h2 className="text-xl font-semibold">Access restricted</h2>
      <p className="mt-2 text-muted-foreground">
        Your account has no access to the management pages. Contact an
        administrator.
      </p>
    </div>
  ),
})
