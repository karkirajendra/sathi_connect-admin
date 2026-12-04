<script setup lang="ts">
import { api, toApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'
import StepUpDialog from '@/components/StepUpDialog.vue'

/**
 * Opens the member portal as this member in a new tab, read-only, for 30
 * minutes. Private messages stay hidden. Needs a reason and a fresh
 * two-factor code; every view is audited.
 */
const props = defineProps<{ userId: number; name: string }>()
const open = defineModel<boolean>({ default: false })
const toast = useToastStore()
const reason = ref('')
const loading = ref(false)
const error = ref('')
const stepUp = ref(false)
const link = ref('')

watch(open, v => { if (v) { reason.value = ''; error.value = ''; link.value = '' } })

const submit = async () => {
  loading.value = true
  error.value = ''
  // Open the tab synchronously (inside the click) so pop-up blockers allow it.
  const tab = window.open('about:blank', '_blank')
  try {
    const { url, session_minutes } = (await api.post(`/users/${props.userId}/impersonate`, { reason: reason.value.trim() })).data.data
    if (tab) { tab.opener = null; tab.location.href = url }
    else { link.value = url; return } // pop-up blocked: let the admin click the link (valid 60 s)
    toast.success(`Staff view opened in a new tab (read-only, ${session_minutes} minutes).`)
    open.value = false
  }
  catch (e) {
    tab?.close()
    const err = toApiError(e)
    if (err.code === 'REAUTH_REQUIRED') { stepUp.value = true; return }
    error.value = Object.values(err.errors)[0]?.[0] ?? err.message
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <VDialog v-model="open" max-width="540">
    <VCard>
      <VCardItem>
        <template #prepend>
          <VAvatar color="info" variant="tonal" rounded><VIcon icon="ri-eye-line" /></VAvatar>
        </template>
        <VCardTitle>Login as member</VCardTitle>
        <VCardSubtitle>{{ name }}</VCardSubtitle>
      </VCardItem>
      <VCardText class="d-flex flex-column gap-4">
        <VList density="compact" class="py-0">
          <VListItem prepend-icon="ri-external-link-line" title="Opens the member portal in a new tab" subtitle="Exactly what they see: dashboard, plans, rides, settings." />
          <VListItem prepend-icon="ri-lock-line" title="Read-only" subtitle="Nothing can be changed, joined, sent or deleted." />
          <VListItem prepend-icon="ri-chat-off-line" title="Private messages stay hidden" subtitle="Chats are never shown in a staff view." />
          <VListItem prepend-icon="ri-timer-line" title="Ends after 30 minutes" subtitle="Or with “Exit staff view” in the banner. Every view is audit-logged." />
        </VList>
        <VTextarea v-model="reason" label="Reason (recorded in the audit log)" rows="2" counter="500" maxlength="500" placeholder="e.g. Member reports their dashboard is empty" />
        <VAlert v-if="error" type="error" variant="tonal" density="compact">{{ error }}</VAlert>
        <VAlert v-if="link" type="success" variant="tonal" density="compact">
          Your browser blocked the new tab. <a :href="link" target="_blank" rel="noopener" class="font-weight-bold" @click="open = false">Open the staff view</a> — the link works once, within 60 seconds.
        </VAlert>
      </VCardText>
      <VCardActions class="px-6 pb-5">
        <VSpacer />
        <VBtn variant="text" @click="open = false">Cancel</VBtn>
        <VBtn color="info" variant="flat" prepend-icon="ri-login-box-line" :disabled="reason.trim().length < 3" :loading="loading" @click="submit">Login as member</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
  <StepUpDialog v-model="stepUp" @confirmed="submit" />
</template>
