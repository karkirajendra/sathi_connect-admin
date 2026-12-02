import { api, toApiError, type ApiError } from '@/services/api'

/** Server-paginated list against an admin endpoint ({data, meta:{total,…}}). */
export const usePaged = <T = Record<string, any>>(url: string | (() => string), initialFilters: Record<string, unknown> = {}) => {
  const items = ref<T[]>([]) as Ref<T[]>
  const total = ref(0)
  const page = ref(1)
  const perPage = ref(20)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const filters = reactive({ ...initialFilters })

  const load = async () => {
    loading.value = true
    error.value = null
    try {
      const params = Object.fromEntries(Object.entries({ ...filters, page: page.value, per_page: perPage.value })
        .filter(([, v]) => (v as unknown) !== '' && v !== null && v !== undefined))
      const res = (await api.get(typeof url === 'function' ? url() : url, { params })).data
      items.value = res.data
      total.value = res.meta?.total ?? res.data.length
    }
    catch (e) {
      error.value = toApiError(e)
      items.value = []
    }
    finally {
      loading.value = false
    }
  }

  watchDebounced(filters, () => { page.value = 1; load() }, { debounce: 300, deep: true })

  return { items, total, page, perPage, loading, error, filters, load }
}
