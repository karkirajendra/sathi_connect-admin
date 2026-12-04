<script setup lang="ts">
import { copyText } from '@/utils/clipboard'
import AdminAuthShell from '@/components/auth/AdminAuthShell.vue'
import { toApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'

/** First sign-in of a new admin: MFA is mandatory before any access (blueprint §12.2). */
const auth = useAuthStore()
const router = useRouter()

const setup = ref<{ secret: string; qr_svg: string } | null>(null)
const code = ref('')
const codes = ref<string[]>([])
const loading = ref(false)
const error = ref('')
const acknowledged = ref(false)

onMounted(async () => {
  try {
    setup.value = await auth.startEnrollment()
  }
  catch (e) {
    const err = toApiError(e)
    if (err.status === 401)
      return router.replace({ name: 'login', query: { expired: '1' } })
    error.value = err.message
  }
})

const confirm = async () => {
  loading.value = true
  error.value = ''
  try {
    codes.value = await auth.confirmEnrollment(code.value.trim())
    setup.value = null // secret leaves memory once confirmed
  }
  catch (e) {
    error.value = toApiError(e).message
    code.value = ''
  }
  finally {
    loading.value = false
  }
}

const copyCodes = () => copyText(codes.value.join('\n'))
</script>

<template>
  <AdminAuthShell>
    <template v-if="!codes.length">
      <h2 class="text-h4 mb-1">Set up two-factor authentication</h2>
      <p class="text-medium-emphasis mb-4">Admin accounts must use an authenticator app. Scan the code, then enter the 6-digit code it shows.</p>
      <VAlert v-if="error" type="error" variant="tonal" class="mb-4" role="alert">{{ error }}</VAlert>

      <div v-if="setup" class="d-flex flex-column align-center gap-3 mb-4">
        <img :src="setup.qr_svg" alt="Authenticator QR code" width="200" height="200" class="rounded border">
        <details class="text-sm text-medium-emphasis">
          <summary>Can't scan? Enter this key manually</summary>
          <code class="d-block mt-2 text-break">{{ setup.secret }}</code>
        </details>
      </div>
      <div v-else-if="!error" class="d-flex flex-column align-center gap-3 mb-4" aria-busy="true" aria-label="Preparing your QR code">
        <VSkeletonLoader type="image" width="200" height="200" class="rounded border" />
        <VSkeletonLoader type="text" width="220" />
      </div>

      <VForm v-if="setup" @submit.prevent="confirm">
        <VTextField v-model="code" label="6-digit code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="mb-4" />
        <VBtn type="submit" block size="large" :loading="loading" :disabled="code.length !== 6">Turn on two-factor</VBtn>
      </VForm>
    </template>

    <template v-else>
      <h2 class="text-h4 mb-1">Save your recovery codes</h2>
      <p class="text-medium-emphasis mb-4">Each code works once if you lose your phone. They will not be shown again.</p>
      <VSheet border rounded class="pa-4 mb-3 font-monospace">
        <div class="d-grid" style="grid-template-columns: 1fr 1fr; gap: 6px">
          <span v-for="c in codes" :key="c">{{ c }}</span>
        </div>
      </VSheet>
      <VBtn variant="tonal" prepend-icon="ri-file-copy-line" class="mb-4" @click="copyCodes">Copy codes</VBtn>
      <VCheckbox v-model="acknowledged" label="I have stored these codes somewhere safe" />
      <VBtn block size="large" :disabled="!acknowledged" @click="router.replace({ name: 'dashboard' })">Continue to dashboard</VBtn>
    </template>
  </AdminAuthShell>
</template>
