import { createRouter } from '@tanstack/react-router'
import { rootRoute } from '@/app/routes/root.route'
import {
  appLayoutRoute,
  indexRoute,
  usersRoute,
  permissionsRoute,
  changePasswordRoute,
  forbiddenRoute,
} from '@/app/routes/app.route'
import {
  loginRoute,
  forgotRoute,
  resetRoute,
  verifyRoute,
} from '@/app/routes/auth.route'
export const router = createRouter({
  routeTree: rootRoute.addChildren([
    loginRoute,
    forgotRoute,
    resetRoute,
    verifyRoute,
    appLayoutRoute.addChildren([
      indexRoute,
      usersRoute,
      permissionsRoute,
      changePasswordRoute,
      forbiddenRoute,
    ]),
  ]),
  defaultPreload: 'intent',
})
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
