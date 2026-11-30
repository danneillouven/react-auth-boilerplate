import { createRoute } from '@tanstack/react-router'
import { rootRoute } from '@/app/routes/root.route'
import { guestOnly } from '@/app/middleware/require-auth'
import AuthScreen from '@/features/auth/auth-screen'
export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: guestOnly,
  component: () => <AuthScreen kind="login" />,
})
export const forgotRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  component: () => <AuthScreen kind="forgot-password" />,
})
export const resetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  component: () => <AuthScreen kind="reset-password" />,
})
export const verifyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/verify-email',
  component: () => <AuthScreen kind="verify-email" />,
})
