import type { Router } from 'vue-router'
import { setSessionLostHandler } from '@/services/api'
import { useAuthStore } from '@/store/auth'

export const setupGuards = (router: Router) => {
  setSessionLostHandler(() => {
    useAuthStore().admin = null
    if (router.currentRoute.value.name !== 'login')
      router.replace({ name: 'login', query: { expired: '1' } })
  })

  router.beforeEach(async to => {
    const auth = useAuthStore()
    if (!auth.loaded)
      await auth.fetchMe()

    document.title = `${(to.meta.title as string) ?? 'Admin'} · SathiConnect`

    if (to.meta.public) {
      // Signed-in admins have no business on the sign-in screens.
      return auth.isAuthenticated && to.name === 'login' ? { name: 'dashboard' } : true
    }
    if (!auth.isAuthenticated)
      return { name: 'login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} }
    if (!auth.can(to.meta.permission as string | string[] | undefined))
      return { name: 'forbidden' }

    return true
  })
}
