<script setup lang="ts">
const { api, run } = useAdminApi()
const data = ref<Record<string, any> | null>(null)
onMounted(async () => { data.value = (await run(() => api.get('/analytics')))?.data.data ?? null })
const pct = (v: number | null) => v === null ? '—' : `${Math.round(v * 100)}%`
</script>

<template>
  <div>
    <h4 class="text-h4 mb-1">Analytics</h4>
    <p class="text-medium-emphasis mb-6">Aggregates computed from the live database at {{ data ? new Date(data.generated_at).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu' }) : '…' }}. No private content.</p>
    <VRow v-if="data">
      <VCol cols="12" md="4">
        <VCard title="Ride occupancy (published rides)">
          <VCardText>
            <div class="text-h3 mb-2">{{ pct(data.ride_occupancy.occupancy_rate) }}</div>
            <div>{{ data.ride_occupancy.seats_confirmed }} of {{ data.ride_occupancy.seats_offered }} seats confirmed across {{ data.ride_occupancy.published_rides }} rides</div>
          </VCardText>
        </VCard>
      </VCol>
      <VCol cols="12" md="4">
        <VCard title="Join requests"><VList density="compact"><VListItem v-for="(n, s) in data.join_requests_by_status" :key="s" :title="String(s)"><template #append><strong>{{ n }}</strong></template></VListItem></VList></VCard>
      </VCol>
      <VCol cols="12" md="4">
        <VCard title="Reports"><VList density="compact"><VListItem v-for="(n, s) in data.reports_by_status" :key="s" :title="String(s)"><template #append><strong>{{ n }}</strong></template></VListItem></VList></VCard>
      </VCol>
      <VCol cols="12" md="6">
        <VCard title="Activities by kind and status">
          <VTable density="compact">
            <thead><tr><th>Kind</th><th v-for="s in ['draft', 'published', 'completed', 'cancelled']" :key="s" class="text-capitalize">{{ s }}</th></tr></thead>
            <tbody><tr v-for="(row, kind) in data.activities_by_kind_and_status" :key="kind"><td class="text-capitalize">{{ kind }}</td><td v-for="s in ['draft', 'published', 'completed', 'cancelled']" :key="s">{{ row[s] ?? 0 }}</td></tr></tbody>
          </VTable>
        </VCard>
      </VCol>
      <VCol cols="12" md="6">
        <VCard title="New members per week">
          <VCardText>
            <div v-for="(n, week) in data.new_users_per_week" :key="week" class="d-flex align-center gap-3 mb-2">
              <span class="text-sm" style="inline-size: 90px">{{ week }}</span>
              <VProgressLinear :model-value="n" :max="Math.max(...Object.values(data.new_users_per_week as Record<string, number>), 1)" height="10" rounded color="primary" />
              <strong>{{ n }}</strong>
            </div>
            <p v-if="!Object.keys(data.new_users_per_week).length" class="text-medium-emphasis">No sign-ups in the last 8 weeks.</p>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
    <VSkeletonLoader v-else type="card" />
  </div>
</template>
