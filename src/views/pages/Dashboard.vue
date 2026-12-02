<script setup lang="ts">
import { api, toApiError, type ApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const data = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const loading = ref(true)

const load = async () => {
  loading.value = true
  error.value = null
  try { data.value = (await api.get('/dashboard')).data.data }
  catch (e) { error.value = toApiError(e) }
  finally { loading.value = false }
}
onMounted(load)

const blocks = computed(() => [
  { key: 'users', title: 'Members', icon: 'ri-user-3-line', link: 'users',
    stats: (d: any) => [['Total', d.total], ['Active', d.active], ['Suspended', d.suspended], ['Unverified', d.unverified], ['New (7 days)', d.new_last_7_days]] },
  { key: 'activities', title: 'Activities', icon: 'ri-map-pin-user-line', link: 'activities',
    stats: (d: any) => [['Upcoming', d.published_upcoming], ['Drafts', d.drafts], ['Completed', d.completed], ['Cancelled', d.cancelled]] },
  { key: 'reports', title: 'Reports', icon: 'ri-flag-2-line', link: 'reports',
    stats: (d: any) => [['Open', d.open], ['Investigating', d.investigating], ['Assigned to me', d.assigned_to_me]] },
].filter(b => data.value?.[b.key]))
</script>

<template>
  <div>
    <div class="d-flex align-center mb-6">
      <div>
        <h4 class="text-h4">Welcome, {{ auth.admin?.full_name?.split(' ')[0] }}</h4>
        <p class="text-medium-emphasis mb-0">Live counts from the platform. Every figure below is a real database aggregate.</p>
      </div>
    </div>

    <ErrorState :error="error" @retry="load" />
    <VRow v-if="loading"><VCol v-for="i in 3" :key="i" cols="12" md="4"><VSkeletonLoader type="card" /></VCol></VRow>

    <VRow v-else>
      <VCol v-for="b in blocks" :key="b.key" cols="12" md="4">
        <VCard>
          <VCardItem>
            <template #prepend><VAvatar color="primary" variant="tonal" rounded><VIcon :icon="b.icon" /></VAvatar></template>
            <VCardTitle>{{ b.title }}</VCardTitle>
            <template #append><VBtn size="small" variant="text" :to="{ name: b.link }">Open</VBtn></template>
          </VCardItem>
          <VCardText>
            <div v-for="[label, value] in b.stats(data![b.key])" :key="label" class="d-flex justify-space-between py-1">
              <span class="text-medium-emphasis">{{ label }}</span><strong>{{ value }}</strong>
            </div>
          </VCardText>
        </VCard>
      </VCol>

      <VCol v-if="data?.recent_audit" cols="12">
        <VCard title="Recent activity" subtitle="Latest audit events">
          <VTable density="compact">
            <thead><tr><th>Action</th><th>Actor</th><th>When</th></tr></thead>
            <tbody>
              <tr v-for="(e, i) in data.recent_audit" :key="i">
                <td><code>{{ e.action }}</code></td><td class="text-capitalize">{{ e.actor_type }}</td>
                <td>{{ new Date(e.occurred_at).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu' }) }}</td>
              </tr>
            </tbody>
          </VTable>
        </VCard>
      </VCol>
      <VCol v-if="!blocks.length && !data?.recent_audit" cols="12">
        <VAlert type="info" variant="tonal">Your role has no dashboard sections. Use the menu for the areas you can access.</VAlert>
      </VCol>
    </VRow>
  </div>
</template>
