<script setup lang="ts">
import { api, toApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'
import StepUpDialog from '@/components/StepUpDialog.vue'

/**
 * Staff set a new password for a member. The password is emailed to them,
 * every session they have ends, and they must choose their own at next
 * sign-in. Needs a reason and a fresh two-factor code (audited).
 */
const props = defineProps<{ userId: number; email: string; name: string }>()
const emit = defineEmits<{ done: [] }>()
const open = defineModel<boolean>({ default: false })
const toast = useToastStore()

const mode = ref<'generate' | 'type'>('generate')
const password = ref('')
const confirm = ref('')
const show = ref(false)
const reason = ref('')
const loading = ref(false)
const error = ref('')
const stepUp = ref(false)

watch(open, v => {
  if (v) { mode.value = 'generate'; password.value = ''; confirm.value = ''; reason.value = ''; error.value = ''; show.value = false }
})

const bytes = (s: string) => new TextEncoder().encode(s).length
const strength = computed(() => {
  const p = password.value
  let score = 0
  if (p.length >= 12) score++
  if (p.length >= 16) score++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++
  if (/\d/.test(p)) score++
  if (/[^A-Za-z0-9]/.test(p)) score++
  return Math.min(4, score)
})
const strengthLabel = computed(() => ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][strength.value])
const strengthColor = computed(() => ['error', 'error', 'warning', 'info', 'success'][strength.value])

const typedValid = computed(() => password.value.length >= 12 && bytes(password.value) <= 72 && password.value === confirm.value)
const valid = computed(() => reason.value.trim().length >= 3 && (mode.value === 'generate' || typedValid.value))

const submit = async () => {
  loading.value = true
  error.value = ''
  try {
    const body: Record<string, unknown> = { reason: reason.value.trim(), generate: mode.value === 'generate' }
    if (mode.value === 'type') { body.password = password.value; body.password_confirmation = confirm.value }
    await api.post(`/users/${props.userId}/password`, body)
    toast.success(`New password emailed to ${props.email}. Their sessions have ended.`)
    open.value = false
    emit('done')
  }
  catch (e) {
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
  <VDialog v-model="open" max-width="560">
    <VCard>
      <VCardItem>
        <template #prepend>
          <VAvatar color="warning" variant="tonal" rounded><VIcon icon="ri-key-2-line" /></VAvatar>
        </template>
        <VCardTitle>Change password</VCardTitle>
        <VCardSubtitle>for {{ name }}</VCardSubtitle>
      </VCardItem>

      <VCardText class="d-flex flex-column gap-4">
        <VAlert type="info" variant="tonal" density="compact" icon="ri-mail-send-line">
          The new password is emailed to <strong>{{ email }}</strong>. They are signed out everywhere and must choose
          their own password the next time they sign in.
        </VAlert>

        <VBtnToggle v-model="mode" mandatory divided density="comfortable" color="primary" variant="outlined" class="w-100">
          <VBtn value="generate" prepend-icon="ri-magic-line" class="flex-grow-1">Generate a strong one</VBtn>
          <VBtn value="type" prepend-icon="ri-keyboard-line" class="flex-grow-1">Type a password</VBtn>
        </VBtnToggle>

        <div v-if="mode === 'generate'" class="text-body-2 text-medium-emphasis">
          A random 16-character password is created on the server and sent only to the member. Nobody on the team sees it.
        </div>
        <template v-else>
          <VTextField
            v-model="password" label="New password" :type="show ? 'text' : 'password'" autocomplete="new-password"
            :append-inner-icon="show ? 'ri-eye-off-line' : 'ri-eye-line'" hint="At least 12 characters" persistent-hint
            @click:append-inner="show = !show"
          />
          <div v-if="password" class="d-flex align-center gap-3">
            <VProgressLinear :model-value="(strength / 4) * 100" :color="strengthColor" rounded height="6" />
            <span class="text-caption text-no-wrap" :class="`text-${strengthColor}`">{{ strengthLabel }}</span>
          </div>
          <VTextField
            v-model="confirm" label="Repeat the password" :type="show ? 'text' : 'password'" autocomplete="new-password"
            :error-messages="confirm && confirm !== password ? ['The passwords do not match.'] : []"
          />
        </template>

        <VTextarea v-model="reason" label="Reason (recorded in the audit log)" rows="2" counter="500" maxlength="500" placeholder="e.g. Locked out, identity confirmed by phone" />
        <VAlert v-if="error" type="error" variant="tonal" density="compact">{{ error }}</VAlert>
      </VCardText>

      <VCardActions class="px-6 pb-5">
        <VSpacer />
        <VBtn variant="text" @click="open = false">Cancel</VBtn>
        <VBtn color="warning" variant="flat" prepend-icon="ri-mail-send-line" :disabled="!valid" :loading="loading" @click="submit">
          Set &amp; email password
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
  <StepUpDialog v-model="stepUp" @confirmed="submit" />
</template>
