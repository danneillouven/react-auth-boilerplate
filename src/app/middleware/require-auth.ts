import { redirect } from '@tanstack/react-router'
import { ensureSession } from '@/app/session'
import { useAuthStore } from '@/store/auth.store'
import { canEnter, landing } from '@/lib/permissions'
export async function requireAuth({
  location,
}: {
  location: { pathname: string; href: string }
}) {
  await ensureSession()
  const user = useAuthStore.getState().user
  if (!user)
    throw redirect({
      href: `/login?returnTo=${encodeURIComponent(location.href)}`,
    })
  if (user.changePassword && location.pathname !== '/change-password')
    throw redirect({ href: '/change-password' })
  if (!canEnter(user, location.pathname))
    throw redirect({ href: landing(user) })
}
export async function guestOnly() {
  await ensureSession()
  const user = useAuthStore.getState().user
  if (user) throw redirect({ href: landing(user) })
}
