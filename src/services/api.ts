import axios, { AxiosError } from 'axios'

/**
 * Same-origin admin API client (blueprint §12.1): the browser's host-only
 * session cookie authenticates; Laravel's XSRF-TOKEN cookie is echoed as
 * X-XSRF-TOKEN. No bearer tokens, nothing in localStorage.
 */
export const api = axios.create({
  baseURL: '/api/v1/admin',
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
})

export interface ApiError {
  status: number
  code: string
  message: string
  errors: Record<string, string[]>
}

export const toApiError = (e: unknown): ApiError => {
  const err = e as AxiosError<{ message?: string; code?: string; errors?: Record<string, string[]> }>

  return {
    status: err.response?.status ?? 0,
    code: err.response?.data?.code ?? (err.response ? 'HTTP_ERROR' : 'NETWORK_ERROR'),
    message: err.response?.data?.message ?? (err.response ? 'Request failed.' : 'Cannot reach the server.'),
    errors: err.response?.data?.errors ?? {},
  }
}

/** Unauthenticated / expired / revoked sessions send the admin back to sign-in. */
let onSessionLost: (() => void) | null = null
export const setSessionLostHandler = (fn: () => void) => { onSessionLost = fn }

api.interceptors.response.use(
  r => r,
  (error: AxiosError) => {
    const url = error.config?.url ?? ''
    if (error.response?.status === 401 && !url.startsWith('/auth/'))
      onSessionLost?.()

    return Promise.reject(error)
  },
)
