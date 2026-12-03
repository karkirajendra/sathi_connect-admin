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
  <VCard :title="titles[catalog]" subtitle="Archived entries stay attached to existing records but cannot be chosen again. Entries are never deleted.">
    <VCardText class="d-flex flex-wrap gap-4 align-center">
      <VTextField v-model="filters.q" prepend-inner-icon="ri-search-line" label="Search" clearable style="max-inline-size: 300px" />
      <VSelect v-model="filters.active" :items="[{ title: 'All', value: null }, { title: 'Active', value: 1 }, { title: 'Archived', value: 0 }]" label="Status" style="max-inline-size: 180px" />
      <VSpacer />
      <VBtn v-if="canManage" prepend-icon="ri-add-line" @click="open(null)">Add</VBtn>
    </VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" no-data-text="No entries." @update:options="onOptions">
      <template #item.kind="{ item }"><VChip size="small" variant="outlined">{{ item.kind }}</VChip></template>
      <template #item.coords="{ item }"><span class="text-sm">{{ item.latitude?.toFixed(4) }}, {{ item.longitude?.toFixed(4) }}</span></template>
      <template #item.is_active="{ item }"><StatusChip :status="item.is_active ? 'active' : 'archived'" /></template>
      <template #item.actions="{ item }">
        <VBtn size="small" variant="text" @click="open(item)">Edit</VBtn>
        <VBtn size="small" variant="text" :color="item.is_active ? 'warning' : 'success'" @click="setActive(item)">{{ item.is_active ? 'Archive' : 'Restore' }}</VBtn>
      </template>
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
