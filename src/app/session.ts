import axios from 'axios'
import { refreshSession } from '@/api/axios'
import { useAuthStore } from '@/store/auth.store'
let bootstrap: Promise<void> | null = null
export function ensureSession() {
  if (useAuthStore.getState().ready) return Promise.resolve()
  return (bootstrap ??= refreshSession()
    .catch((error) => {
      if (
        axios.isAxiosError(error) &&
        [401, 403].includes(error.response?.status ?? 0)
      )
        useAuthStore.getState().clear()
      else throw error
    })
    .finally(() => {
      bootstrap = null
    }))
}
