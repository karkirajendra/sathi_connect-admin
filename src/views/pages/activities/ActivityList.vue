<script setup lang="ts">
const route = useRoute()
const rides = computed(() => route.meta.rides === true)
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged(() => rides.value ? '/rides' : '/activities', { status: null, kind: null, q: '' }, [{ key: 'starts_at', order: 'desc' }])
onMounted(load)
watch(rides, () => { filters.kind = null; load() })

const headers = computed(() => [
  { title: 'Title', key: 'title', sortable: true },
  ...(rides.value ? [] : [{ title: 'Type', key: 'category', sortable: false }]),
  { title: 'Starts', key: 'starts_at', sortable: true },
  { title: rides.value ? 'Seats' : 'Spots', key: 'available_spots', sortable: false },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Open reports', key: 'reports', sortable: false },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
])
const fmt = (d: string) => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' })
</script>

<template>
  <VCard>
    <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
      <div>
        <div class="d-flex align-center gap-2">
          <h5 class="text-h6 font-weight-bold">{{ rides ? 'Rides' : 'Activities' }}</h5>
          <VChip size="x-small" color="primary" variant="tonal" class="tabular-nums font-weight-semibold">{{ total }}</VChip>
        </div>
        <div class="text-caption text-medium-emphasis">
          {{ rides ? 'Planned carpools: routes, seats and reservations.' : 'Walks, hikes, trips and social activities.' }}
        </div>
      </div>
      <VBtn size="small" variant="tonal" prepend-icon="ri-refresh-line" :loading="loading" @click="load">Refresh</VBtn>
    </div>

    <VCardText class="d-flex flex-wrap align-center gap-3 py-4">
      <VTextField v-model="filters.q" prepend-inner-icon="ri-search-line" label="Search title" density="compact" clearable style="max-inline-size: 300px" />
      <VSelect v-model="filters.status" :items="[{ title: 'Any status', value: null }, 'draft', 'published', 'completed', 'cancelled']" label="Status" density="compact" style="max-inline-size: 180px" />
      <VSelect v-if="!rides" v-model="filters.kind" :items="[{ title: 'Local & trips', value: null }, { title: 'Local', value: 'local' }, { title: 'Trips', value: 'trip' }]" label="Type" density="compact" style="max-inline-size: 180px" />
    </VCardText>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" no-data-text="Nothing here yet." @update:options="onOptions">
      <template #item.title="{ item }">
        <div class="py-2">
          <div class="font-weight-semibold">{{ item.title }}</div>
          <div class="text-caption text-medium-emphasis">by @{{ item.host?.username }} · {{ item.meeting_location?.name }}</div>
        </div>
      </template>
      <template #item.category="{ item }"><VChip size="x-small" variant="outlined">{{ item.category?.name }}</VChip></template>
      <template #item.starts_at="{ item }">{{ fmt(item.starts_at) }}</template>
      <template #item.available_spots="{ item }"><span class="font-weight-medium">{{ rides ? `${item.ride?.seats_available}/${item.ride?.passenger_seats}` : `${item.available_spots}/${item.capacity}` }}</span></template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.reports="{ item }"><VChip v-if="item.moderation?.open_reports" size="small" color="warning" variant="tonal" class="font-weight-bold">{{ item.moderation.open_reports }}</VChip><span v-else class="text-medium-emphasis">0</span></template>
      <template #item.actions="{ item }">
        <VBtn size="small" variant="tonal" append-icon="ri-arrow-right-s-line" :to="{ name: 'activity', params: { id: item.id } }">View</VBtn>
      </template>
    </VDataTableServer>
  </VCard>
</template>
