<script setup lang="ts">
import { toApiError, type ApiError } from '@/services/api'

const route = useRoute()
const router = useRouter()
const { api, run, busy } = useAdminApi()
const a = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const cancelOpen = ref(false)

const load = async () => {
  error.value = null
  try { a.value = (await api.get(`/activities/${route.params.id}`)).data.data }
  catch (e) { error.value = toApiError(e) }
}
onMounted(load)

const cancel = async (reason: string) => {
  if (await run(() => api.post(`/activities/${route.params.id}/cancel`, { reason }), 'Activity cancelled. Host and participants were notified.')) {
    cancelOpen.value = false
    await load()
  }
}
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) : '—'
const npr = (minor: number | null) => minor === null ? 'Not set' : minor === 0 ? 'Free' : `NPR ${(minor / 100).toLocaleString()}`
const taken = computed(() => a.value ? a.value.capacity - a.value.available_spots : 0)
const seatsTaken = computed(() => a.value?.ride ? a.value.ride.passenger_seats - a.value.ride.seats_available : 0)
const facts = computed(() => a.value ? [
  { icon: 'ri-calendar-event-line', label: 'Starts', value: fmt(a.value.starts_at) },
  { icon: 'ri-time-line', label: 'Ends', value: fmt(a.value.ends_at) },
  { icon: 'ri-map-pin-2-line', label: 'Meeting point', value: a.value.meeting_location?.name ?? '—' },
  ...(a.value.destination_location ? [{ icon: 'ri-flag-2-line', label: 'Destination', value: a.value.destination_location.name }] : []),
  { icon: 'ri-money-rupee-circle-line', label: 'Estimated cost', value: npr(a.value.estimated_cost_minor) },
  { icon: 'ri-apps-2-line', label: 'Category', value: a.value.category?.name ?? '—' },
] : [])
</script>

<template>
  <div>
    <VBtn variant="text" prepend-icon="ri-arrow-left-line" class="mb-4" @click="router.back()">Back</VBtn>
    <ErrorState :error="error" @retry="load" />
    <template v-if="a">
      <VCard class="mb-6">
        <div class="d-flex flex-wrap align-center gap-4 pa-5">
          <VAvatar :color="a.ride ? 'success' : 'primary'" variant="tonal" rounded="lg" size="56">
            <VIcon :icon="a.ride ? 'ri-steering-2-line' : 'ri-map-pin-user-line'" size="28" />
          </VAvatar>
          <div class="flex-grow-1 min-w-0">
            <div class="d-flex flex-wrap align-center gap-2">
              <h1 class="text-h5 font-weight-bold">{{ a.title }}</h1>
              <StatusChip :status="a.status" />
            </div>
            <div class="text-body-2 text-medium-emphasis mt-1">{{ a.ride ? 'Ride' : a.category?.name }} · Plan #{{ a.id }}</div>
          </div>
          <PersonCell
            :name="a.host?.display_name ?? 'Closed account'" :sub="a.host ? `Host · @${a.host.username}` : 'Host'" :avatar="a.host?.avatar_url" :size="40"
            :to="a.host ? { name: 'user', params: { id: a.host.id } } : null"
          />
          <VBtn v-if="['draft', 'published'].includes(a.status)" color="error" variant="tonal" prepend-icon="ri-close-circle-line" @click="cancelOpen = true">Cancel plan</VBtn>
        </div>
        <VDivider />
        <div class="facts">
          <div v-for="f in facts" :key="f.label" class="facts__item">
            <VIcon :icon="f.icon" size="18" class="text-medium-emphasis" />
            <div>
              <div class="facts__label">{{ f.label }}</div>
              <div class="facts__value">{{ f.value }}</div>
            </div>
          </div>
        </div>
      </VCard>

      <VRow>
        <VCol cols="12" md="7">
          <VCard class="mb-6">
            <VCardItem title="About this plan" prepend-icon="ri-file-text-line" />
            <VCardText>
              <p v-if="a.description" class="text-body-1" style="white-space: pre-line">{{ a.description }}</p>
              <p v-else class="text-medium-emphasis">No description.</p>
            </VCardText>
          </VCard>
          <VCard v-if="a.ride">
            <VCardItem title="Route" prepend-icon="ri-route-line">
              <template #append><span class="text-body-2 text-medium-emphasis text-capitalize">{{ a.ride.vehicle_type }} · free ride</span></template>
            </VCardItem>
            <VCardText>
              <VTimeline density="compact" side="end" truncate-line="both">
                <VTimelineItem v-for="(s, i) in a.ride.stops" :key="s.id" size="small" :dot-color="i === 0 ? 'success' : i === a.ride.stops.length - 1 ? 'error' : 'primary'">
                  <div class="font-weight-semibold">{{ s.location?.name }}</div>
                  <div class="text-caption text-medium-emphasis">{{ fmt(s.estimated_at) }}</div>
                </VTimelineItem>
              </VTimeline>
            </VCardText>
          </VCard>
        </VCol>
        <VCol cols="12" md="5">
          <VCard class="mb-6">
            <VCardItem :title="a.ride ? 'Seats' : 'Spots'" prepend-icon="ri-group-line" />
            <VCardText>
              <div class="d-flex align-end justify-space-between mb-2">
                <div><span class="text-h4 font-weight-bold tabular-nums">{{ a.ride ? seatsTaken : taken }}</span><span class="text-medium-emphasis"> / {{ a.ride ? a.ride.passenger_seats : a.capacity }} taken</span></div>
                <span class="text-body-2 text-medium-emphasis">{{ a.ride ? a.ride.seats_available : a.available_spots }} left</span>
              </div>
              <VProgressLinear :model-value="a.ride ? (seatsTaken / (a.ride.passenger_seats || 1)) * 100 : (taken / (a.capacity || 1)) * 100" color="primary" height="8" rounded />
            </VCardText>
          </VCard>
          <VCard>
            <VCardItem title="Moderation" prepend-icon="ri-shield-check-line" />
            <VList density="compact" class="pt-0">
              <VListItem prepend-icon="ri-alarm-warning-line" title="Open reports">
                <template #append><VChip size="small" :color="a.moderation?.open_reports ? 'error' : undefined" variant="tonal" class="font-weight-bold">{{ a.moderation?.open_reports ?? 0 }}</VChip></template>
              </VListItem>
              <VListItem v-for="(n, s) in a.moderation?.join_requests" :key="s" prepend-icon="ri-user-add-line" :title="`${String(s).replace(/^\w/, c => c.toUpperCase())} join requests`">
                <template #append><span class="font-weight-semibold tabular-nums">{{ n }}</span></template>
              </VListItem>
              <VListItem v-for="(n, s) in a.moderation?.reservations ?? {}" :key="`r${s}`" prepend-icon="ri-armchair-line" :title="`${String(s).replace(/^\w/, c => c.toUpperCase())} seats`">
                <template #append><span class="font-weight-semibold tabular-nums">{{ n }}</span></template>
              </VListItem>
            </VList>
          </VCard>
        </VCol>
      </VRow>
    </template>
    <div v-else-if="!error">
      <VSkeletonLoader type="list-item-avatar-two-line" class="mb-6" />
      <VSkeletonLoader type="card" />
    </div>

    <ReasonDialog v-model="cancelOpen" title="Cancel this plan?" confirm-text="Cancel plan" :loading="busy" @confirm="cancel">
      <p>Pending requests and all seats are cancelled, the group chat closes, and the host and participants are notified. This cannot be undone.</p>
    </ReasonDialog>
  </div>
</template>

<style scoped lang="scss">
.facts {
  display: grid;
  gap: 1px;
  background: rgba(var(--v-border-color), var(--v-border-opacity));
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));

  &__item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 14px 20px;
    background: rgb(var(--v-theme-surface));
  }

  &__label {
    color: rgba(var(--v-theme-on-surface), 0.55);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  &__value { font-size: 0.875rem; font-weight: 500; }
}
</style>
