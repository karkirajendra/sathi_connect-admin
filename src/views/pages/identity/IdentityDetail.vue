<script setup lang="ts">
import { toApiError, type ApiError } from '@/services/api'

const route = useRoute()
const { api, run, busy } = useAdminApi()
const item = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const rejectOpen = ref(false)
const approveOpen = ref(false)
const preview = ref<{ url: string; label: string } | null>(null)
const id = computed(() => route.params.id as string)

const fileLabels: Record<string, string> = { document_front: 'Document — front', document_back: 'Document — back', selfie: 'Selfie with document' }

const load = async () => {
  error.value = null
  try { item.value = (await api.get(`/identity-verifications/${id.value}`)).data.data }
  catch (e) { error.value = toApiError(e) }
}
onMounted(load)

const approve = async () => {
  if (await run(() => api.post(`/identity-verifications/${id.value}/approve`), 'Approved. The member was notified and can now participate.')) {
    approveOpen.value = false
    await load()
  }
}
const reject = async (reason: string) => {
  if (await run(() => api.post(`/identity-verifications/${id.value}/reject`, { reason }), 'Rejected. The member was notified with your reason.')) {
    rejectOpen.value = false
    await load()
  }
}
// Same-origin path from the API; never an external URL.
const fileUrl = (url: string) => url.startsWith('/api/v1/admin/') ? url : ''
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) : '—'
const label = (s: string | null) => s ? s.replace(/_/g, ' ') : '—'
</script>

<template>
  <div>
    <VBtn variant="text" prepend-icon="ri-arrow-left-line" class="mb-4" :to="{ name: 'identity-verifications' }">Identity verification</VBtn>
    <ErrorState :error="error" @retry="load" />
    <VAlert v-if="item" type="info" variant="tonal" density="compact" class="mb-6" icon="ri-shield-keyhole-line">
      Personal data and documents on this page are confidential. Your viewing of this case and of each document is recorded in the audit log.
    </VAlert>
    <VRow v-if="item">
      <VCol cols="12" md="4">
        <VCard>
          <VCardItem :title="item.user?.name" :subtitle="`@${item.user?.username}`">
            <template #prepend>
              <VAvatar size="48" color="primary" variant="tonal">
                <VImg v-if="item.user?.avatar_url" :src="item.user.avatar_url" />
                <span v-else>{{ item.user?.name?.slice(0, 1) }}</span>
              </VAvatar>
            </template>
            <template #append><StatusChip :status="item.status" /></template>
          </VCardItem>
          <VCardText>
            <VList density="compact">
              <VListItem prepend-icon="ri-mail-line" title="Email" :subtitle="item.user?.email" />
              <VListItem prepend-icon="ri-phone-line" title="Mobile" :subtitle="item.user?.mobile || '—'" />
              <VListItem prepend-icon="ri-calendar-line" title="Registered" :subtitle="fmt(item.user?.registered_at)" />
              <VListItem prepend-icon="ri-time-line" title="Submitted" :subtitle="fmt(item.submitted_at)" />
              <VListItem v-if="item.reviewed_at" prepend-icon="ri-user-follow-line" title="Reviewed" :subtitle="`${fmt(item.reviewed_at)}${item.reviewer ? ` by ${item.reviewer.name}` : ''}`" />
              <VListItem v-if="!item.user?.is_active" prepend-icon="ri-forbid-line" title="Account" subtitle="Suspended / inactive" />
            </VList>
            <VAlert v-if="item.rejection_reason" type="warning" variant="tonal" class="mt-2"><strong>Rejection reason:</strong> {{ item.rejection_reason }}</VAlert>
          </VCardText>
          <VCardActions class="flex-wrap gap-2">
            <template v-if="item.status === 'pending'">
              <VBtn color="success" variant="flat" prepend-icon="ri-check-line" @click="approveOpen = true">Approve</VBtn>
              <VBtn color="error" variant="tonal" prepend-icon="ri-close-line" @click="rejectOpen = true">Reject</VBtn>
            </template>
            <VBtn variant="text" :to="{ name: 'user', params: { id: item.user?.id } }">User profile</VBtn>
          </VCardActions>
        </VCard>
      </VCol>

      <VCol cols="12" md="8">
        <VCard title="Submitted details" class="mb-6">
          <VCardText>
            <VRow dense>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Document</div><div class="text-capitalize font-weight-medium">{{ label(item.document_type) }} · {{ item.details.document_number }}</div></VCol>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Issuing district</div><div class="font-weight-medium">{{ item.details.issuing_district || '—' }}</div></VCol>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Date of birth</div><div class="font-weight-medium">{{ item.details.date_of_birth }}</div></VCol>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Father</div><div class="font-weight-medium">{{ item.details.father_name }}</div></VCol>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Mother</div><div class="font-weight-medium">{{ item.details.mother_name }}</div></VCol>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Grandfather</div><div class="font-weight-medium">{{ item.details.grandfather_name }}</div></VCol>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Spouse</div><div class="font-weight-medium">{{ item.details.spouse_name || '—' }}</div></VCol>
              <VCol cols="12" sm="6"><div class="text-caption text-medium-emphasis">Emergency contact</div><div class="font-weight-medium">{{ item.details.emergency_contact_name }} <span class="text-capitalize">({{ label(item.details.emergency_contact_relation) }})</span> · {{ item.details.emergency_contact_phone }}</div></VCol>
            </VRow>
          </VCardText>
        </VCard>

        <VCard title="Documents" subtitle="Click a photo to enlarge. Compare the name and date of birth with the member's account.">
          <VCardText>
            <VRow>
              <VCol v-for="f in item.files" :key="f.id" cols="12" sm="4">
                <VCard variant="outlined" class="cursor-pointer" @click="preview = { url: fileUrl(f.url), label: fileLabels[f.kind] || f.kind }">
                  <VImg :src="fileUrl(f.url)" height="160" cover />
                  <VCardText class="py-2 text-caption">{{ fileLabels[f.kind] || f.kind }}</VCardText>
                </VCard>
              </VCol>
            </VRow>
          </VCardText>
        </VCard>
      </VCol>
    </VRow>
    <VRow v-else-if="!error" aria-busy="true" aria-label="Loading verification">
      <VCol cols="12" md="4"><VSkeletonLoader type="card-avatar, list-item-two-line@3" class="rounded-lg border" /></VCol>
      <VCol cols="12" md="8"><VSkeletonLoader type="heading, image, actions" class="rounded-lg border" /></VCol>
    </VRow>

    <VDialog :model-value="!!preview" max-width="1000" @update:model-value="v => { if (!v) preview = null }">
      <VCard v-if="preview" :title="preview.label">
        <VImg :src="preview.url" max-height="80vh" contain />
        <VCardActions><VSpacer /><VBtn @click="preview = null">Close</VBtn></VCardActions>
      </VCard>
    </VDialog>

    <VDialog v-model="approveOpen" max-width="480">
      <VCard title="Approve identity?">
        <VCardText>The member will be able to host, join plans, share rides, connect and message. Their legal name becomes locked to these documents.</VCardText>
        <VCardActions><VSpacer /><VBtn variant="text" @click="approveOpen = false">Cancel</VBtn><VBtn color="success" variant="flat" :loading="busy" @click="approve">Approve</VBtn></VCardActions>
      </VCard>
    </VDialog>

    <ReasonDialog v-model="rejectOpen" title="Reject verification?" confirm-text="Reject" :loading="busy" @confirm="reject">
      <p class="text-medium-emphasis mb-0">The member sees this reason and can submit again. Be specific, e.g. "The back of the document is blurry".</p>
    </ReasonDialog>
  </div>
</template>
