import { useEffect } from 'react'
import { RouterProvider } from '@tanstack/react-router'
import { router } from '@/app/router'
import { Providers } from '@/app/providers'
import { useAuthStore } from '@/store/auth.store'
export function App() {
  useEffect(
    () =>
      useAuthStore.subscribe(() => {
        void router.invalidate()
      }),
    [],
  )
  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  )
}
