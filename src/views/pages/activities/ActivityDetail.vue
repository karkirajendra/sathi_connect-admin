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
const npr = (minor: number | null) => minor === null ? '—' : `NPR ${(minor / 100).toLocaleString()}`
</script>

<template>
  <div>
    <VBtn variant="text" prepend-icon="ri-arrow-left-line" class="mb-4" @click="router.back()">Back</VBtn>
    <ErrorState :error="error" @retry="load" />
    <VRow v-if="a">
      <VCol cols="12" md="7">
        <VCard>
          <VCardItem :title="a.title" :subtitle="`${a.category?.name} · hosted by @${a.host?.username}`">
            <template #append><StatusChip :status="a.status" /></template>
          </VCardItem>
          <VCardText>
            <p class="mb-4" style="white-space: pre-line">{{ a.description }}</p>
            <VList density="compact">
              <VListItem title="Meeting point" :subtitle="a.meeting_location?.name" />
              <VListItem v-if="a.destination_location" title="Destination" :subtitle="a.destination_location.name" />
              <VListItem title="When" :subtitle="`${fmt(a.starts_at)} → ${fmt(a.ends_at)}`" />
              <VListItem title="Capacity" :subtitle="`${a.capacity - a.available_spots}/${a.capacity} taken`" />
              <VListItem title="Estimated cost" :subtitle="npr(a.estimated_cost_minor)" />
            </VList>
          </VCardText>
          <VCardActions v-if="['draft', 'published'].includes(a.status)">
            <VBtn color="error" variant="tonal" prepend-icon="ri-close-circle-line" @click="cancelOpen = true">Cancel activity</VBtn>
          </VCardActions>
        </VCard>
      </VCol>
      <VCol cols="12" md="5">
        <VCard v-if="a.ride" title="Route" class="mb-6">
          <VTimeline density="compact" side="end" class="pa-4">
            <VTimelineItem v-for="s in a.ride.stops" :key="s.id" size="x-small" dot-color="primary">
              <strong>{{ s.location?.name }}</strong><div class="text-sm text-medium-emphasis">{{ fmt(s.estimated_at) }}</div>
            </VTimelineItem>
          </VTimeline>
          <VCardText>{{ a.ride.passenger_seats - a.ride.seats_available }}/{{ a.ride.passenger_seats }} seats confirmed · {{ a.ride.vehicle_type }} · free</VCardText>
        </VCard>
        <VCard title="Moderation">
          <VCardText>
            <div class="d-flex justify-space-between py-1"><span>Open reports</span><strong>{{ a.moderation?.open_reports }}</strong></div>
            <div v-for="(n, s) in a.moderation?.join_requests" :key="s" class="d-flex justify-space-between py-1"><span class="text-capitalize">{{ s }} requests</span><strong>{{ n }}</strong></div>
            <div v-for="(n, s) in a.moderation?.reservations ?? {}" :key="`r${s}`" class="d-flex justify-space-between py-1"><span class="text-capitalize">{{ s }} seats</span><strong>{{ n }}</strong></div>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
    <VSkeletonLoader v-else-if="!error" type="card" />

    <ReasonDialog v-model="cancelOpen" title="Cancel this activity?" confirm-text="Cancel activity" :loading="busy" @confirm="cancel">
      <p>Pending requests and all seats are cancelled, the group chat closes, and the host and participants are notified. This cannot be undone.</p>
    </ReasonDialog>
  </div>
</template>
