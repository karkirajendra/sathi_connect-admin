<script setup lang="ts">
import { copyText } from '@/utils/clipboard'
import { api, toApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'
import StepUpDialog from '@/components/StepUpDialog.vue'
import { generatePassword } from '@/utils/password'

/**
 * Staff set a new password for a member. "Generate" fills in a strong one
 * that staff can see and copy; either way it is emailed to the member, every
 * session they have ends, and they must choose their own at next sign-in.
 * Needs a reason and a fresh two-factor code (audited, password never logged).
 */
const props = defineProps<{ userId: number; email: string; name: string }>()
const emit = defineEmits<{ done: [] }>()
const open = defineModel<boolean>({ default: false })
const toast = useToastStore()

const password = ref('')
const confirm = ref('')
const generated = ref(false)
const show = ref(false)
const reason = ref('')
const loading = ref(false)
const error = ref('')
const stepUp = ref(false)

const generate = () => {
  password.value = generatePassword()
  confirm.value = password.value
  generated.value = true
  show.value = true
}

watch(open, v => {
  if (v) { reason.value = ''; error.value = ''; generate() }
})
// Typing by hand switches back to the "repeat it" check.
watch(password, v => { if (generated.value && v !== confirm.value) { generated.value = false; confirm.value = '' } })

const copy = async () => {
  if (await copyText(password.value)) toast.success('Password copied.')
  else toast.error('Could not copy. Select the password and copy it instead.')
}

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

const missing = computed(() => {
  if (password.value.length < 12) return 'The password needs at least 12 characters.'
  if (bytes(password.value) > 72) return 'The password is too long.'
  if (password.value !== confirm.value) return 'Repeat the password exactly.'
  if (reason.value.trim().length < 3) return 'Add a short reason to continue.'
  return ''
})

const submit = async () => {
  loading.value = true
  error.value = ''
  try {
    await api.post(`/users/${props.userId}/password`, {
      reason: reason.value.trim(), generate: false, password: password.value, password_confirmation: confirm.value,
    })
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

        <div class="d-flex gap-2 align-start">
          <VTextField
            v-model="password" label="New password" :type="show ? 'text' : 'password'" autocomplete="new-password"
            :class="{ 'font-mono': show }" hint="At least 12 characters" persistent-hint
            :append-inner-icon="show ? 'ri-eye-off-line' : 'ri-eye-line'" @click:append-inner="show = !show"
          />
          <VBtn icon variant="tonal" color="primary" class="mt-1" aria-label="Generate a strong password" @click="generate">
            <VIcon icon="ri-magic-line" /><VTooltip activator="parent">Generate a strong password</VTooltip>
          </VBtn>
          <VBtn icon variant="tonal" class="mt-1" :disabled="!password" aria-label="Copy password" @click="copy">
            <VIcon icon="ri-file-copy-line" /><VTooltip activator="parent">Copy</VTooltip>
          </VBtn>
        </div>
        <div v-if="password" class="d-flex align-center gap-3 mt-n2">
          <VProgressLinear :model-value="(strength / 4) * 100" :color="strengthColor" rounded height="6" />
          <span class="text-caption text-no-wrap" :class="`text-${strengthColor}`">{{ strengthLabel }}</span>
        </div>
        <VTextField
          v-if="!generated" v-model="confirm" label="Repeat the password" :type="show ? 'text' : 'password'" autocomplete="new-password"
          :error-messages="confirm && confirm !== password ? ['The passwords do not match.'] : []"
        />

        <VTextarea v-model="reason" label="Reason (recorded in the audit log)" rows="2" counter="500" maxlength="500" placeholder="e.g. Locked out, identity confirmed by phone" />
        <VAlert v-if="error" type="error" variant="tonal" density="compact">{{ error }}</VAlert>
      </VCardText>

      <VCardActions class="px-6 pb-5">
        <span v-if="missing" class="text-caption text-medium-emphasis">{{ missing }}</span>
        <VSpacer />
        <VBtn variant="text" @click="open = false">Cancel</VBtn>
        <VBtn color="warning" variant="flat" prepend-icon="ri-mail-send-line" :disabled="!!missing" :loading="loading" @click="submit">
          Set &amp; email password
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
  <StepUpDialog v-model="stepUp" @confirmed="submit" />
</template>

<style scoped>
.font-mono :deep(input) {
  font-family: ui-monospace, "SFMono-Regular", menlo, consolas, monospace;
  letter-spacing: 0.04em;
}
</style>
