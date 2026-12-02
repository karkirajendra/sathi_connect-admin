<script setup lang="ts">
import { api, toApiError } from '@/services/api'

/** Fresh MFA confirmation for sensitive staff actions (API answers 403 REAUTH_REQUIRED). */
const open = defineModel<boolean>({ default: false })
const emit = defineEmits<{ confirmed: [] }>()
const code = ref('')
const error = ref('')
const loading = ref(false)

watch(open, v => { if (v) { code.value = ''; error.value = '' } })

const submit = async () => {
  loading.value = true
  try {
    await api.post('/auth/confirm-mfa', { code: code.value.trim() })
    open.value = false
    emit('confirmed')
  }
  catch (e) {
    error.value = toApiError(e).message
    code.value = ''
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <VDialog v-model="open" max-width="420">
    <VCard title="Confirm it's you">
      <VCardText>
        <p class="mb-4">This action needs a fresh two-factor code (valid for 15 minutes).</p>
        <VAlert v-if="error" type="error" variant="tonal" class="mb-3">{{ error }}</VAlert>
        <VTextField v-model="code" label="6-digit code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" autofocus @keyup.enter="code.length === 6 && submit()" />
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="open = false">Cancel</VBtn>
        <VBtn :disabled="code.length !== 6" :loading="loading" @click="submit">Confirm</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
