<script setup lang="ts">
import MapPicker from '@/components/MapPicker.vue'
import { useAuthStore } from '@/store/auth'

const route = useRoute()
const auth = useAuthStore()
const { api, run, busy } = useAdminApi()
const catalog = computed(() => route.params.catalog as 'categories' | 'interests' | 'locations')
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged(() => `/catalog/${catalog.value}`, { q: '', active: null }, [{ key: 'name', order: 'asc' }])
onMounted(load)
watch(catalog, () => load())

const titles = { categories: 'Activity categories', interests: 'Interests', locations: 'Public meeting places' }
const icons = { categories: 'ri-apps-2-line', interests: 'ri-heart-3-line', locations: 'ri-map-pin-2-line' }
const kindIcon: Record<string, string> = { local: 'ri-walk-line', trip: 'ri-landscape-line', ride: 'ri-car-line' }
const canManage = computed(() => auth.can('catalog.manage'))
const editing = ref<Record<string, any> | null>(null)
const form = reactive<Record<string, any>>({})

const headers = computed(() => [
  { title: 'Name', key: 'name', sortable: true }, { title: 'Slug', key: 'slug', sortable: false },
  ...(catalog.value === 'categories' ? [{ title: 'Kind', key: 'kind', sortable: false }] : []),
  ...(catalog.value === 'locations' ? [{ title: 'District', key: 'district', sortable: false }, { title: 'Coordinates', key: 'coords', sortable: false }] : []),
  { title: 'Status', key: 'is_active', sortable: true },
  ...(canManage.value ? [{ title: '', key: 'actions', sortable: false, align: 'end' as const }] : []),
])

const open = (row: Record<string, any> | null) => {
  editing.value = row ?? {}
  Object.keys(form).forEach(k => delete form[k])
  Object.assign(form, row ? { name: row.name, kind: row.kind, district: row.district, latitude: row.latitude, longitude: row.longitude } : { kind: 'local' })
}
const save = async () => {
  const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== undefined && v !== null && v !== ''))
  const ok = editing.value?.id
    ? await run(() => api.patch(`/catalog/${catalog.value}/${editing.value!.id}`, payload), 'Saved.')
    : await run(() => api.post(`/catalog/${catalog.value}`, payload), 'Created.')
  if (ok) { editing.value = null; await load() }
}
// Map picker for meeting places: search or click to set coordinates.
const picked = computed<[number, number] | null>(() =>
  typeof form.latitude === 'number' && typeof form.longitude === 'number' ? [form.latitude, form.longitude] : null)
const mapCenter = computed<[number, number]>(() => picked.value ?? [27.7, 85.32])
const pickPoint = (point: [number, number]) => { form.latitude = point[0]; form.longitude = point[1] }
const usePlaceName = (place: { name: string }) => { if (!form.name) form.name = place.name }

const setActive = async (row: Record<string, any>) => {
  if (await run(() => api.post(`/catalog/${catalog.value}/${row.id}/${row.is_active ? 'archive' : 'restore'}`), row.is_active ? 'Archived: hidden from new use, history kept.' : 'Restored.'))
    await load()
}
</script>

<template>
  <VCard>
    <PageHeader :title="titles[catalog]" :icon="icons[catalog]" :count="total" :loading="loading"
      subtitle="Archived entries stay on existing records but can't be chosen again. Nothing is ever deleted." @refresh="load">
      <template #actions><VBtn v-if="canManage" prepend-icon="ri-add-line" @click="open(null)">Add</VBtn></template>
    </PageHeader>
    <div class="filter-bar">
      <VTextField v-model="filters.q" class="filter-bar__search" prepend-inner-icon="ri-search-line" placeholder="Search" density="compact" hide-details clearable />
      <VSelect v-model="filters.active" :items="[{ title: 'Active & archived', value: null }, { title: 'Active', value: 1 }, { title: 'Archived', value: 0 }]" density="compact" hide-details style="min-inline-size: 170px" />
    </div>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" @update:options="onOptions">
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.name="{ item }"><span class="cell-primary">{{ item.name }}</span></template>
      <template #item.slug="{ item }"><code class="text-caption text-medium-emphasis">{{ item.slug }}</code></template>
      <template #item.kind="{ item }">
        <div class="d-flex align-center gap-2"><VIcon :icon="kindIcon[item.kind] ?? 'ri-question-line'" size="16" class="text-medium-emphasis" /><span class="text-capitalize">{{ item.kind }}</span></div>
      </template>
      <template #item.coords="{ item }">
        <a :href="`https://www.openstreetmap.org/?mlat=${item.latitude}&mlon=${item.longitude}#map=17/${item.latitude}/${item.longitude}`" target="_blank" rel="noopener noreferrer" class="text-caption tabular-nums">
          {{ item.latitude?.toFixed(4) }}, {{ item.longitude?.toFixed(4) }} <VIcon icon="ri-external-link-line" size="12" />
        </a>
      </template>
      <template #item.is_active="{ item }"><StatusChip :status="item.is_active ? 'active' : 'archived'" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <VBtn icon variant="text" size="small" aria-label="Edit" @click="open(item)"><VIcon icon="ri-edit-line" /><VTooltip activator="parent">Edit</VTooltip></VBtn>
          <VBtn icon variant="text" size="small" :color="item.is_active ? 'warning' : 'success'" :aria-label="item.is_active ? 'Archive' : 'Restore'" @click="setActive(item)">
            <VIcon :icon="item.is_active ? 'ri-archive-line' : 'ri-inbox-unarchive-line'" /><VTooltip activator="parent">{{ item.is_active ? 'Archive' : 'Restore' }}</VTooltip>
          </VBtn>
        </div>
      </template>
      <template #no-data><TableEmpty :icon="icons[catalog]" title="No entries match" hint="Clear the search or add a new entry." /></template>
    </VDataTableServer>

    <VDialog :model-value="editing !== null" :max-width="catalog === 'locations' ? 680 : 520" @update:model-value="v => !v && (editing = null)">
      <VCard :title="editing?.id ? 'Edit entry' : 'New entry'">
        <VCardText class="d-flex flex-column gap-4">
          <VTextField v-model="form.name" label="Name" />
          <VSelect v-if="catalog === 'categories'" v-model="form.kind" :items="['local', 'trip', 'ride']" label="Kind (locked once used)" />
          <template v-if="catalog === 'locations'">
            <VTextField v-model="form.district" label="District" />
            <div class="d-flex gap-4">
              <VTextField v-model.number="form.latitude" type="number" step="0.000001" label="Latitude" />
              <VTextField v-model.number="form.longitude" type="number" step="0.000001" label="Longitude" />
            </div>
            <MapPicker searchable :center="mapCenter" :zoom="picked ? 15 : 12" :picked="picked" height="260px" @pick="pickPoint" @place="usePlaceName" />
            <VAlert type="info" variant="tonal" density="compact">Public meeting places only, never home addresses. Places used by upcoming activities cannot be moved.</VAlert>
          </template>
        </VCardText>
        <VCardActions><VSpacer /><VBtn variant="text" @click="editing = null">Cancel</VBtn><VBtn :loading="busy" :disabled="!form.name" @click="save">Save</VBtn></VCardActions>
      </VCard>
    </VDialog>
  </VCard>
</template>
