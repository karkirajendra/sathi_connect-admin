<script setup lang="ts">
import { toApiError, type ApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'

const route = useRoute()
const auth = useAuthStore()
const { api, run, busy } = useAdminApi()
const report = ref<Record<string, any> | null>(null)
const evidence = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const closeAs = ref<'resolve' | 'dismiss' | null>(null)
const suspendOpen = ref(false)
const id = computed(() => route.params.id as string)

const load = async () => {
  error.value = null
  try { report.value = (await api.get(`/reports/${id.value}`)).data.data }
  catch (e) { error.value = toApiError(e) }
}
onMounted(load)

const assignToMe = async () => { if (await run(() => api.post(`/reports/${id.value}/assign`, { admin_user_id: auth.admin!.id }), 'Case assigned to you.')) await load() }
const startReview = async () => { if (await run(() => api.post(`/reports/${id.value}/start-review`), 'Investigation started.')) await load() }
const loadEvidence = async () => {
  const res = await run(() => api.get(`/reports/${id.value}/evidence`))
  if (res) evidence.value = res.data.data
}
const close = async (reason: string, outcome: string) => {
  const ok = await run(() => api.post(`/reports/${id.value}/${closeAs.value}`, { reason, outcome }), closeAs.value === 'resolve' ? 'Case resolved; the reporter was notified.' : 'Case dismissed; the reporter was notified.')
  if (ok) { closeAs.value = null; await load() }
}
const suspendTarget = async (reason: string) => {
  const ok = await run(() => api.post(`/users/${report.value!.target.id}/suspend`, { reason, report_id: report.value!.id }), 'User suspended and linked to this case.')
  if (ok) { suspendOpen.value = false; await load() }
}
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) : '—'
const isOpen = computed(() => ['open', 'investigating'].includes(report.value?.status))
</script>

<template>
  <div>
    <VBtn variant="text" prepend-icon="ri-arrow-left-line" class="mb-4" :to="{ name: 'reports' }">Report cases</VBtn>
    <ErrorState :error="error" @retry="load" />
    <VRow v-if="report">
      <VCol cols="12" md="5">
        <VCard>
          <VCardItem :title="`Case #${report.id}`" :subtitle="`${report.reason_code.replace(/_/g, ' ')} · ${report.target.type} #${report.target.id}`">
            <template #append><StatusChip :status="report.status" /></template>
          </VCardItem>
          <VCardText>
            <VList density="compact">
              <VListItem title="Reporter" :subtitle="report.reporter ? `@${report.reporter.username}` : '—'" />
              <VListItem v-if="report.reported_user" title="Reported user" :subtitle="`@${report.reported_user.username}`" :to="{ name: 'user', params: { id: report.reported_user.id } }" />
              <VListItem title="Assignee" :subtitle="report.assigned_admin ? `@${report.assigned_admin.username}` : 'Unassigned'" />
              <VListItem title="Reported" :subtitle="fmt(report.created_at)" />
              <VListItem v-if="report.outcome" title="Outcome shown to reporter" :subtitle="report.outcome" />
            </VList>
            <VAlert v-if="report.details" variant="tonal" type="info" class="mt-2"><strong>Reporter's details:</strong> {{ report.details }}</VAlert>
          </VCardText>
          <VCardActions v-if="isOpen" class="flex-wrap gap-2">
            <VBtn v-if="!report.assigned_admin || report.assigned_admin.id !== auth.admin?.id" variant="tonal" @click="assignToMe">Assign to me</VBtn>
            <VBtn v-if="report.status === 'open'" variant="tonal" color="info" @click="startReview">Start review</VBtn>
            <VBtn v-if="report.status === 'investigating'" variant="flat" color="success" @click="closeAs = 'resolve'">Resolve</VBtn>
            <VBtn variant="text" color="secondary" @click="closeAs = 'dismiss'">Dismiss</VBtn>
          </VCardActions>
        </VCard>

        <VCard v-if="report.moderation_actions?.length" title="Actions taken" class="mt-6">
          <VList density="compact">
            <VListItem v-for="m in report.moderation_actions" :key="m.id" :title="m.action.replace(/_/g, ' ')" :subtitle="`${m.reason} · ${fmt(m.occurred_at)}`" />
          </VList>
        </VCard>
      </VCol>

      <VCol cols="12" md="7">
        <VCard title="Evidence">
          <VCardText v-if="!evidence">
            <p class="text-medium-emphasis mb-4">Evidence is limited to what the case needs (a reported message plus 5 messages either side). <strong>Opening it is recorded in the audit log under your name.</strong></p>
            <VBtn prepend-icon="ri-eye-line" :loading="busy" @click="loadEvidence">View evidence</VBtn>
          </VCardText>
          <VCardText v-else-if="evidence.type === 'message'">
            <div v-for="m in evidence.messages" :key="m.id" class="pa-3 mb-2 rounded" :class="m.id === evidence.reported_message_id ? 'bg-warning-lighten-5 border border-warning' : 'bg-grey-lighten-4'">
              <div class="text-sm text-medium-emphasis">@{{ m.sender.username }} · {{ fmt(m.created_at) }} <VChip v-if="m.deleted_by_sender" size="x-small" class="ms-1">deleted by sender</VChip></div>
              <div style="white-space: pre-wrap">{{ m.body }}</div>
            </div>
          </VCardText>
          <VCardText v-else-if="evidence.type === 'activity'">
            <h6 class="text-h6">{{ evidence.activity.title }}</h6>
            <p style="white-space: pre-line">{{ evidence.activity.description }}</p>
            <VBtn size="small" variant="tonal" :to="{ name: 'activity', params: { id: evidence.activity.id } }">Open activity</VBtn>
          </VCardText>
          <VCardText v-else>
            <VList density="compact">
              <VListItem v-for="(v, k) in evidence.user" :key="k" :title="String(k).replace(/_/g, ' ')" :subtitle="String(v)" />
            </VList>
            <VBtn v-if="auth.can('users.suspend') && evidence.user.is_active && isOpen" color="error" variant="tonal" class="mt-2" @click="suspendOpen = true">Suspend this user</VBtn>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
    <VSkeletonLoader v-else-if="!error" type="card" />

    <ReasonDialog
      :model-value="closeAs !== null" :title="closeAs === 'resolve' ? 'Resolve case' : 'Dismiss case'" :confirm-text="closeAs === 'resolve' ? 'Resolve' : 'Dismiss'"
      :color="closeAs === 'resolve' ? 'success' : 'secondary'" extra-label="Outcome shown to the reporter (no staff notes, no names)" :loading="busy"
      @update:model-value="v => !v && (closeAs = null)" @confirm="close"
    />
    <ReasonDialog v-model="suspendOpen" title="Suspend reported user?" confirm-text="Suspend" :loading="busy" @confirm="suspendTarget">
      <p>Their sessions end, future hosted activities are cancelled and the action is linked to this case.</p>
    </ReasonDialog>
  </div>
</template>
