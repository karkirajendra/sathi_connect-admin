<script setup lang="ts">
import AdminAuthShell from '@/components/auth/AdminAuthShell.vue'
import { toApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const useRecovery = ref(false)
const code = ref('')
const loading = ref(false)
const error = ref('')

const submit = async () => {
  loading.value = true
  error.value = ''
  try {
    await auth.challenge(useRecovery.value ? { recovery_code: code.value.trim() } : { code: code.value.trim() })
    await router.replace((route.query.redirect as string) || { name: 'dashboard' })
  }
  catch (e) {
    const err = toApiError(e)
    if (err.code === 'MFA_CHALLENGE_EXPIRED')
      return router.replace({ name: 'login', query: { expired: '1' } })
    error.value = err.message
    code.value = ''
  }
  finally {
    loading.value = false
  }
}

const cancel = async () => {
  await auth.cancelPending()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <AdminAuthShell>
    <h2 class="text-h4 mb-1">Two-factor check</h2>
    <p class="text-medium-emphasis mb-6">
      {{ useRecovery ? 'Enter one of your unused recovery codes.' : 'Enter the 6-digit code from your authenticator app.' }}
    </p>
    <VAlert v-if="error" type="error" variant="tonal" class="mb-4" role="alert">{{ error }}</VAlert>

    <VForm @submit.prevent="submit">
      <VTextField
        v-model="code"
        :label="useRecovery ? 'Recovery code' : 'Authentication code'"
        :inputmode="useRecovery ? 'text' : 'numeric'"
        autocomplete="one-time-code"
        :maxlength="useRecovery ? 32 : 6"
        class="mb-4"
        autofocus
      />
      <VBtn type="submit" block size="large" :loading="loading" :disabled="useRecovery ? code.length < 8 : code.length !== 6">Verify</VBtn>
    </VForm>
    <div class="d-flex justify-space-between mt-4">
      <VBtn variant="text" size="small" @click="useRecovery = !useRecovery; code = ''">
        {{ useRecovery ? 'Use authenticator code' : 'Use a recovery code' }}
      </VBtn>
      <VBtn variant="text" size="small" @click="cancel">Cancel</VBtn>
    </div>
  </AdminAuthShell>
</template>
