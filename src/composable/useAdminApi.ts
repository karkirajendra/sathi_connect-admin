import { api, toApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'

/**
 * Runs an admin API call, surfacing safe API messages as toasts. A 403
 * REAUTH_REQUIRED means a fresh MFA code is needed (sensitive staff actions).
 */
export const useAdminApi = () => {
  const toast = useToastStore()
  const busy = ref(false)
  const needsStepUp = ref(false)

  const run = async <T>(fn: () => Promise<T>, success?: string): Promise<T | undefined> => {
    busy.value = true
    try {
      const out = await fn()
      if (success)
        toast.success(success)

      return out
    }
    catch (e) {
      const err = toApiError(e)
      if (err.code === 'REAUTH_REQUIRED')
        needsStepUp.value = true
      const first = Object.values(err.errors)[0]?.[0]
      toast.error(first ?? err.message)

      return undefined
    }
    finally {
      busy.value = false
    }
  }

  return { api, run, busy, needsStepUp }
}
