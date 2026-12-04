<script setup lang="ts">
const route = useRoute()
const rides = computed(() => route.meta.rides === true)
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged(() => rides.value ? '/rides' : '/activities', { status: null, kind: null, q: '' }, [{ key: 'starts_at', order: 'desc' }])
onMounted(load)
watch(rides, () => { filters.kind = null; load() })

const headers = computed(() => [
  { title: rides.value ? 'Ride' : 'Activity', key: 'title', sortable: true },
  ...(rides.value ? [] : [{ title: 'Type', key: 'category', sortable: false }]),
  { title: 'Host', key: 'host', sortable: false },
  { title: 'Starts', key: 'starts_at', sortable: true },
  { title: rides.value ? 'Seats left' : 'Spots left', key: 'available_spots', sortable: false },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Reports', key: 'reports', sortable: false, align: 'center' as const },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
])
const capacity = (item: Record<string, any>) => rides.value
  ? { left: item.ride?.seats_available ?? 0, of: item.ride?.passenger_seats ?? 0 }
  : { left: item.available_spots ?? 0, of: item.capacity ?? 0 }
const fill = (item: Record<string, any>) => { const c = capacity(item); return c.of ? ((c.of - c.left) / c.of) * 100 : 0 }
</script>

<template>
  <VCard>
    <PageHeader
      :title="rides ? 'Rides' : 'Activities'" :icon="rides ? 'ri-steering-2-line' : 'ri-map-pin-user-line'" :color="rides ? 'success' : 'primary'"
      :count="total" :loading="loading"
      :subtitle="rides ? 'Planned carpools: routes, seats and reservations.' : 'Walks, hikes, trips and social plans hosted by members.'"
      @refresh="load"
    />

    <div class="filter-bar">
      <VTextField v-model="filters.q" class="filter-bar__search" prepend-inner-icon="ri-search-line" placeholder="Search by title" density="compact" clearable hide-details />
      <VSelect v-model="filters.status" :items="[{ title: 'Any status', value: null }, { title: 'Draft', value: 'draft' }, { title: 'Published', value: 'published' }, { title: 'Completed', value: 'completed' }, { title: 'Cancelled', value: 'cancelled' }]" density="compact" prepend-inner-icon="ri-filter-3-line" style="min-inline-size: 170px" />
      <VSelect v-if="!rides" v-model="filters.kind" :items="[{ title: 'Local & trips', value: null }, { title: 'Local', value: 'local' }, { title: 'Trips', value: 'trip' }]" density="compact" style="min-inline-size: 160px" />
    </div>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total"
      :loading="loading" @update:options="onOptions"
    >
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.title="{ item }">
        <RouterLink :to="{ name: 'activity', params: { id: item.id } }" class="cell-link d-block py-2" style="max-inline-size: 320px">
          <div class="cell-primary text-truncate">{{ item.title }}</div>
          <div class="cell-secondary text-truncate"><VIcon icon="ri-map-pin-2-line" size="12" class="me-1" />{{ item.meeting_location?.name ?? 'No meeting point' }}</div>
        </RouterLink>
      </template>
      <template #item.category="{ item }">
        <span class="text-body-2">{{ item.category?.name ?? '—' }}</span>
      </template>
      <template #item.host="{ item }">
        <PersonCell :name="item.host?.display_name ?? 'Closed account'" :sub="item.host ? `@${item.host.username}` : null" :avatar="item.host?.avatar_url" :size="30"
          :to="item.host ? { name: 'user', params: { id: item.host.id } } : null" />
      </template>
      <template #item.starts_at="{ item }"><DateCell :value="item.starts_at" mode="datetime" /></template>
      <template #item.available_spots="{ item }">
        <div style="min-inline-size: 96px">
          <div class="text-body-2 tabular-nums"><span class="font-weight-semibold">{{ capacity(item).left }}</span><span class="text-medium-emphasis"> / {{ capacity(item).of }}</span></div>
          <VProgressLinear :model-value="fill(item)" :color="fill(item) >= 100 ? 'warning' : 'primary'" height="4" rounded class="mt-1" />
        </div>
      </template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.reports="{ item }">
        <VChip v-if="item.moderation?.open_reports" size="small" color="error" variant="tonal" prepend-icon="ri-alarm-warning-line" class="font-weight-bold">{{ item.moderation.open_reports }}</VChip>
        <span v-else class="text-disabled">—</span>
      </template>
      <template #item.actions="{ item }">
        <VBtn icon variant="text" size="small" :to="{ name: 'activity', params: { id: item.id } }" :aria-label="`Open ${item.title}`">
          <VIcon icon="ri-arrow-right-s-line" />
          <VTooltip activator="parent">Open</VTooltip>
        </VBtn>
      </template>
      <template #no-data>
        <TableEmpty :icon="rides ? 'ri-steering-2-line' : 'ri-map-pin-user-line'" :title="rides ? 'No rides match' : 'No activities match'" hint="Try clearing the search or picking another status." />
      </template>
    </VDataTableServer>
  </VCard>
</template>
