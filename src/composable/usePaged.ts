import { api, toApiError, type ApiError } from '@/services/api'

export interface SortItem { key: string; order?: 'asc' | 'desc' | boolean }

/**
 * Server-paginated, server-sorted list against an admin endpoint
 * ({data, meta:{total,…}}). Bind to VDataTableServer with
 * `v-model:page`, `v-model:items-per-page`, `v-model:sort-by` and
 * `@update:options="onOptions"`. Sorting is sent as `sort` + `direction`;
 * the API allowlists sortable columns.
 */
export const usePaged = <T = Record<string, any>>(
  url: string | (() => string),
  initialFilters: Record<string, unknown> = {},
  initialSort: SortItem[] = [],
) => {
  const items = ref<T[]>([]) as Ref<T[]>
  const total = ref(0)
  const page = ref(1)
  const perPage = ref(20)
  const sortBy = ref<SortItem[]>(initialSort)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const filters = reactive({ ...initialFilters })
  let lastRequest = 0

  const load = async () => {
    const requestId = ++lastRequest
    loading.value = true
    error.value = null
    try {
      const sort = sortBy.value[0]
      const params = Object.fromEntries(Object.entries({
        ...filters,
        page: page.value,
        per_page: perPage.value,
        sort: sort?.key,
        direction: sort ? (sort.order === 'asc' ? 'asc' : 'desc') : undefined,
      }).filter(([, v]) => (v as unknown) !== '' && v !== null && v !== undefined))
      const res = (await api.get(typeof url === 'function' ? url() : url, { params })).data
      if (requestId !== lastRequest) return // a newer request superseded this one
      items.value = res.data
      total.value = res.meta?.total ?? res.data.length
    }
    catch (e) {
      if (requestId !== lastRequest) return
      error.value = toApiError(e)
      items.value = []
    }
    finally {
      if (requestId === lastRequest) loading.value = false
    }
  }

  /** VDataTableServer @update:options — page/size/sort changed. */
  const onOptions = (options: { page: number; itemsPerPage: number; sortBy: SortItem[] }) => {
    page.value = options.page
    perPage.value = options.itemsPerPage
    sortBy.value = options.sortBy
    load()
  }

  watchDebounced(filters, () => { page.value = 1; load() }, { debounce: 300, deep: true })

  return { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions }
}
