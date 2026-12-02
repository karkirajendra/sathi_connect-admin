<script setup lang="ts">
import AdminAuthShell from '@/components/auth/AdminAuthShell.vue'
import { toApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')

onMounted(() => auth.ensureCsrf())

const submit = async () => {
  loading.value = true
  error.value = ''
  try {
    const next = await auth.login(email.value.trim(), password.value)
    password.value = ''
    if (next === 'mfa_challenge')
      return router.push({ name: 'mfa-challenge', query: route.query })
    if (next === 'mfa_enroll')
      return router.push({ name: 'mfa-enroll' })
    await router.replace((route.query.redirect as string) || { name: 'dashboard' })
  }
  catch (e) {
    const err = toApiError(e)
    error.value = err.status === 429 ? 'Too many attempts. Wait a minute and try again.' : err.message
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <AdminAuthShell>
    <h2 class="text-h4 mb-1">Sign in</h2>
    <p class="text-medium-emphasis mb-6">Staff accounts only. Two-factor authentication is required.</p>

    <VAlert v-if="route.query.expired" type="info" variant="tonal" class="mb-4">Your session ended. Please sign in again.</VAlert>
    <VAlert v-if="error" type="error" variant="tonal" class="mb-4" role="alert">{{ error }}</VAlert>

    <VForm @submit.prevent="submit">
      <VTextField v-model="email" label="Email" type="email" autocomplete="username" class="mb-4" required autofocus />
      <VTextField
        v-model="password"
        label="Password"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="current-password"
        :append-inner-icon="showPassword ? 'ri-eye-off-line' : 'ri-eye-line'"
        class="mb-6"
        required
        @click:append-inner="showPassword = !showPassword"
      />
      <VBtn type="submit" block size="large" :loading="loading" :disabled="!email || !password">Continue</VBtn>
    </VForm>
  </AdminAuthShell>
</template>
