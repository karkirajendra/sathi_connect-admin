<script setup lang="ts">
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const { api, run, busy, needsStepUp } = useAdminApi()

const profile = reactive({ first_name: '', last_name: '', mobile: '' })
const mfa = ref<Record<string, any> | null>(null)
const loaded = ref(false)
onMounted(async () => {
  const p = (await run(() => api.get('/profile')))?.data.data
  if (p) Object.assign(profile, { first_name: p.first_name, last_name: p.last_name, mobile: p.mobile ?? '' })
  mfa.value = (await run(() => api.get('/auth/mfa/status')))?.data.data ?? null
  loaded.value = true
})
const saveProfile = async () => { if (await run(() => api.patch('/profile', profile), 'Profile saved.')) await auth.fetchMe() }

const pw = reactive({ current_password: '', password: '', password_confirmation: '' })
const changePassword = async () => {
  if (await run(() => api.put('/auth/password', pw), 'Password changed. Your other sessions were signed out.'))
    Object.assign(pw, { current_password: '', password: '', password_confirmation: '' })
}

const confirmPassword = ref('')
const freshCodes = ref<string[]>([])
const regenerate = async () => {
  if (!(await run(() => api.post('/auth/confirm-password', { password: confirmPassword.value }))))
    return
  confirmPassword.value = ''
  const res = await run(() => api.post('/auth/mfa/recovery-codes/regenerate'))
  if (res) freshCodes.value = res.data.data.recovery_codes
}
</script>

<template>
  <VRow>
    <VCol cols="12" md="6">
      <VCard title="Profile" class="mb-6">
        <VCardText v-if="!loaded"><VSkeletonLoader type="list-item@3" /></VCardText>
        <VCardText v-else class="d-flex flex-column gap-4">
          <div class="d-flex gap-4"><VTextField v-model="profile.first_name" label="First name" /><VTextField v-model="profile.last_name" label="Last name" /></div>
          <VTextField v-model="profile.mobile" label="Mobile (private, optional)" />
          <VTextField :model-value="auth.admin?.email" label="Email" disabled hint="Change via a verified email flow" persistent-hint />
        </VCardText>
        <VCardActions><VSpacer /><VBtn :loading="busy" @click="saveProfile">Save profile</VBtn></VCardActions>
      </VCard>

      <VCard title="Change password">
        <VCardText class="d-flex flex-column gap-4">
          <VTextField v-model="pw.current_password" type="password" label="Current password" autocomplete="current-password" />
          <VTextField v-model="pw.password" type="password" label="New password (12+ characters)" autocomplete="new-password" />
          <VTextField v-model="pw.password_confirmation" type="password" label="Confirm new password" autocomplete="new-password" />
          <VAlert type="info" variant="tonal" density="compact">Requires a recent two-factor confirmation. Other sessions are signed out.</VAlert>
        </VCardText>
        <VCardActions><VSpacer /><VBtn :loading="busy" :disabled="pw.password.length < 12 || pw.password !== pw.password_confirmation || !pw.current_password" @click="changePassword">Change password</VBtn></VCardActions>
      </VCard>
    </VCol>

    <VCol cols="12" md="6">
      <VCard title="Two-factor authentication">
        <VCardText>
          <VSkeletonLoader v-if="!loaded" type="text" width="70%" class="mb-4" />
          <div v-else class="d-flex align-center gap-3 mb-4">
            <StatusChip :status="mfa?.enabled ? 'active' : 'pending'" />
            <span>Mandatory for administrators. {{ mfa?.recovery_codes_remaining ?? '…' }} recovery codes left.</span>
          </div>
          <p class="text-medium-emphasis">Lost your device? Another super-admin can reset your two-factor. You cannot turn it off yourself.</p>
          <VDivider class="my-4" />
          <h6 class="text-h6 mb-2">New recovery codes</h6>
          <p class="text-sm text-medium-emphasis">Replaces all existing codes. Needs your password and a fresh code.</p>
          <div class="d-flex gap-3 align-center">
            <VTextField v-model="confirmPassword" type="password" label="Password" autocomplete="current-password" hide-details />
            <VBtn :loading="busy" :disabled="!confirmPassword" @click="regenerate">Generate</VBtn>
          </div>
          <VSheet v-if="freshCodes.length" border rounded class="pa-4 mt-4 font-monospace">
            <div class="d-grid" style="grid-template-columns: 1fr 1fr; gap: 6px"><span v-for="c in freshCodes" :key="c">{{ c }}</span></div>
            <p class="text-sm mt-2 mb-0">Store these now. They will not be shown again.</p>
          </VSheet>
        </VCardText>
      </VCard>
    </VCol>
    <StepUpDialog v-model="needsStepUp" />
  </VRow>
</template>
