import { defineStore } from 'pinia'
import { api, toApiError } from '@/services/api'

export type NextAction = 'mfa_challenge' | 'mfa_enroll' | 'verify_email' | 'authenticated'

export interface AdminIdentity {
  id: number
  full_name: string
  username: string
  email: string
  is_mfa_enabled: boolean
  roles: string[]
  permissions: string[]
}

/**
 * Server-session auth state. The server is the source of truth: this store
 * only mirrors GET /auth/me. Permissions drive menus only — every action is
 * authorised again by the API.
 */
export const useAuthStore = defineStore('auth', {
  state: () => ({
    admin: null as AdminIdentity | null,
    loaded: false,
  }),
  getters: {
    isAuthenticated: s => s.admin !== null,
    can: s => (permission?: string | string[]) => {
      if (!permission)
        return true
      const needed = Array.isArray(permission) ? permission : [permission]

      return needed.some(p => s.admin?.permissions.includes(p))
    },
  },
  actions: {
    async fetchMe(): Promise<void> {
      try {
        this.admin = (await api.get('/auth/me')).data.data
      }
      catch {
        this.admin = null
      }
      finally {
        this.loaded = true
      }
    },
    async login(email: string, password: string): Promise<NextAction> {
      const next = (await api.post('/auth/login', { email, password })).data.data.next_action as NextAction
      if (next === 'authenticated')
        await this.fetchMe()

      return next
    },
    async challenge(payload: { code?: string; recovery_code?: string }): Promise<NextAction> {
      const next = (await api.post('/auth/mfa/challenge', payload)).data.data.next_action as NextAction
      await this.fetchMe()

      return next
    },
    async startEnrollment(): Promise<{ secret: string; otpauth_url: string; qr_svg: string }> {
      return (await api.post('/auth/mfa/enroll')).data.data
    },
    async confirmEnrollment(code: string): Promise<string[]> {
      const data = (await api.post('/auth/mfa/confirm', { code })).data.data
      await this.fetchMe()

      return data.recovery_codes ?? []
    },
    async cancelPending(): Promise<void> {
      await api.post('/auth/mfa/cancel').catch(() => undefined)
    },
    async logout(): Promise<void> {
      await api.post('/auth/logout').catch(() => undefined)
      this.admin = null
    },
    async ensureCsrf(): Promise<void> {
      // Any GET through the web stack sets the XSRF-TOKEN cookie.
      await api.get('/auth/me').catch(e => toApiError(e))
    },
  },
})
