<script setup lang="ts">
import { toApiError, type ApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'

const route = useRoute()
const auth = useAuthStore()
const { api, run, busy } = useAdminApi()
const user = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const dialog = ref<'suspend' | 'restore' | null>(null)

const identityCases = ref<Record<string, any>[]>([])

const load = async () => {
  error.value = null
  try { user.value = (await api.get(`/users/${route.params.id}`)).data.data }
  catch (e) { error.value = toApiError(e) }
  if (auth.can('identity.review')) {
    try { identityCases.value = (await api.get(`/users/${route.params.id}/identity-verifications`)).data.data }
    catch { identityCases.value = [] }
  }
}
onMounted(load)

const act = async (reason: string) => {
  const action = dialog.value!
  const ok = await run(() => api.post(`/users/${route.params.id}/${action}`, { reason }), action === 'suspend' ? 'Account suspended. Sessions revoked and future hosting cancelled.' : 'Account restored.')
  if (ok) { dialog.value = null; await load() }
}
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu' }) : '—'
</script>

<template>
  <div>
    <VBtn variant="text" prepend-icon="ri-arrow-left-line" class="mb-4" :to="{ name: 'users' }">Users</VBtn>
    <ErrorState :error="error" @retry="load" />
    <VRow v-if="user">
      <VCol cols="12" md="5">
        <VCard>
          <VCardItem :title="user.full_name" :subtitle="`@${user.username} · ${user.email}`">
            <template #append><StatusChip :status="user.closed ? 'closed' : (user.is_active ? 'active' : 'suspended')" /></template>
          </VCardItem>
          <VCardText>
            <VList density="compact">
              <VListItem title="Identity" :subtitle="user.identity_verified_at ? `Verified by staff · ${fmt(user.identity_verified_at)}` : (user.identity_pending ? 'Documents waiting for review' : 'Not verified')">
                <template #append><StatusChip :status="user.identity_verified_at ? 'approved' : (user.identity_pending ? 'pending' : 'unverified')" /></template>
              </VListItem>
              <VListItem title="Mobile" :subtitle="user.mobile || 'Not provided'" />
              <VListItem title="Email verified" :subtitle="user.email_verified ? 'Yes (mailbox only, not identity)' : 'No'" />
              <VListItem title="Adult confirmed" :subtitle="user.adult_confirmed ? 'Yes (self-declared)' : 'No'" />
              <VListItem title="Area" :subtitle="user.area ?? 'Not set'" />
              <VListItem title="Discovery" :subtitle="user.discovery_enabled ? 'Opted in' : 'Not discoverable'" />
              <VListItem title="Two-factor" :subtitle="user.is_mfa_enabled ? 'Enabled' : 'Off'" />
              <VListItem title="Member since" :subtitle="fmt(user.created_at)" />
              <VListItem title="Last login" :subtitle="fmt(user.last_login_at)" />
            </VList>
          </VCardText>
          <VCardActions v-if="auth.can('users.suspend') && !user.closed">
            <VBtn v-if="user.is_active" color="error" variant="tonal" prepend-icon="ri-forbid-line" @click="dialog = 'suspend'">Suspend</VBtn>
            <VBtn v-else color="success" variant="tonal" prepend-icon="ri-refresh-line" @click="dialog = 'restore'">Restore</VBtn>
          </VCardActions>
        </VCard>
      </VCol>
      <VCol cols="12" md="7">
        <VCard title="Activity summary" class="mb-6">
          <VCardText class="d-flex flex-wrap gap-6">
            <div v-for="(v, k) in user.counts" :key="k"><div class="text-h5">{{ v }}</div><div class="text-sm text-medium-emphasis text-capitalize">{{ String(k).replace(/_/g, ' ') }}</div></div>
          </VCardText>
        </VCard>
        <VCard v-if="auth.can('identity.review')" title="Identity verification" subtitle="Documents and family details open in the case view (audited)." class="mb-6">
          <VList v-if="identityCases.length" density="compact">
            <VListItem v-for="c in identityCases" :key="c.id" :to="{ name: 'identity-verification', params: { id: c.id } }" :title="`Case #${c.id} · ${c.document_type.replace(/_/g, ' ')}`" :subtitle="`Submitted ${fmt(c.submitted_at)}${c.rejection_reason ? ` · ${c.rejection_reason}` : ''}`">
              <template #append><StatusChip :status="c.status" /></template>
            </VListItem>
          </VList>
          <VCardText v-else class="text-medium-emphasis">No documents submitted yet.</VCardText>
        </VCard>
        <VCard title="Moderation history">
          <VTable density="compact">
            <thead><tr><th>Action</th><th>Reason</th><th>By</th><th>When</th></tr></thead>
            <tbody>
              <tr v-for="m in user.moderation_history" :key="m.id"><td>{{ m.action.replace(/_/g, ' ') }}</td><td>{{ m.reason }}</td><td>#{{ m.admin.id }}</td><td>{{ fmt(m.occurred_at) }}</td></tr>
              <tr v-if="!user.moderation_history.length"><td colspan="4" class="text-medium-emphasis">No moderation actions.</td></tr>
            </tbody>
          </VTable>
        </VCard>
      </VCol>
    </VRow>
    <VSkeletonLoader v-else-if="!error" type="card, table" />

    <ReasonDialog
      :model-value="dialog !== null" :title="dialog === 'suspend' ? 'Suspend this account?' : 'Restore this account?'"
      :confirm-text="dialog === 'suspend' ? 'Suspend' : 'Restore'" :color="dialog === 'suspend' ? 'error' : 'success'" :loading="busy"
      @update:model-value="v => !v && (dialog = null)" @confirm="act"
    >
      <p v-if="dialog === 'suspend'">All sessions end immediately, future hosted activities are cancelled and future seats are released. History is kept.</p>
      <p v-else>The account can sign in again. Cancelled activities and bookings are not restored.</p>
    </ReasonDialog>
  </div>
</template>
