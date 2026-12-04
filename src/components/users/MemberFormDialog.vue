<script setup lang="ts">
import { copyText } from '@/utils/clipboard'
import { api, toApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'
import { generatePassword } from '@/utils/password'

/**
 * Add a member, or edit an existing member's name, username, email and mobile.
 * A new member gets a temporary password by email and must change it at
 * first sign-in; they confirm they are 18+ themselves. Every save needs a
 * reason (audited). Changing the email sends a fresh verification email.
 */
interface Member { id: number; first_name: string; middle_name: string | null; last_name: string; username: string; email: string; mobile: string | null }

const props = defineProps<{ member?: Member | null }>()
const emit = defineEmits<{ saved: [id: number] }>()
const open = defineModel<boolean>({ default: false })
const toast = useToastStore()

const editing = computed(() => !!props.member)
const blank = () => ({ first_name: '', middle_name: '', last_name: '', username: '', email: '', mobile: '' })
const form = reactive(blank())
const password = ref('')
const show = ref(false)
const reason = ref('')
const loading = ref(false)
const errors = ref<Record<string, string[]>>({})
const error = ref('')

watch(open, v => {
  if (!v) return
  Object.assign(form, blank(), props.member
    ? { ...props.member, middle_name: props.member.middle_name ?? '', mobile: props.member.mobile ?? '' }
    : {})
  password.value = generatePassword(); show.value = true; reason.value = ''; errors.value = {}; error.value = ''
})

// Suggest a username from the name while adding (staff can still change it).
let usernameTouched = false
watch(() => [form.first_name, form.last_name], () => {
  if (editing.value || usernameTouched) return
  form.username = `${form.first_name}_${form.last_name}`.toLowerCase().normalize('NFKD').replace(/[^a-z0-9_.]/g, '').slice(0, 30)
})
const touchUsername = () => { usernameTouched = true }
watch(open, v => { if (v) usernameTouched = editing.value })

const emailChanged = computed(() => editing.value && form.email.trim().toLowerCase() !== props.member!.email.toLowerCase())
const valid = computed(() => form.first_name.trim() && form.last_name.trim() && form.username.length >= 3 && form.email.includes('@')
  && form.mobile.trim() && reason.value.trim().length >= 3 && (editing.value || password.value.length >= 12))

const err = (k: string) => errors.value[k] ?? []
const copyPassword = async () => {
  if (await copyText(password.value)) toast.success('Password copied.')
  else toast.error('Could not copy. Select the password and copy it instead.')
}

const submit = async () => {
  loading.value = true
  errors.value = {}
  error.value = ''
  try {
    const body: Record<string, unknown> = { ...form, middle_name: form.middle_name || null, reason: reason.value.trim() }
    if (editing.value) {
      const res = await api.patch(`/users/${props.member!.id}`, body)
      toast.success(emailChanged.value ? 'Saved. A verification email was sent to the new address.' : 'Member details saved.')
      emit('saved', res.data.data.id)
    }
    else {
      Object.assign(body, { generate: false, password: password.value, password_confirmation: password.value })
      const res = await api.post('/users', body)
      toast.success(`Account created. Sign-in details were emailed to ${res.data.data.emailed_to}.`)
      emit('saved', res.data.data.id)
    }
    open.value = false
  }
  catch (e) {
    const apiErr = toApiError(e)
    errors.value = apiErr.errors
    if (!Object.keys(apiErr.errors).length) error.value = apiErr.message
    else if (apiErr.errors.reason || apiErr.errors.password) error.value = (apiErr.errors.reason ?? apiErr.errors.password)[0]
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <VDialog v-model="open" max-width="640" scrollable>
    <VCard>
      <VCardItem>
        <template #prepend>
          <VAvatar color="primary" variant="tonal" rounded><VIcon :icon="editing ? 'ri-user-settings-line' : 'ri-user-add-line'" /></VAvatar>
        </template>
        <VCardTitle>{{ editing ? 'Edit member' : 'Add a member' }}</VCardTitle>
        <VCardSubtitle>{{ editing ? `@${member!.username}` : 'They will get their sign-in details by email' }}</VCardSubtitle>
      </VCardItem>

      <VCardText>
        <VRow>
          <VCol cols="12" sm="4"><VTextField v-model="form.first_name" label="First name" maxlength="80" :error-messages="err('first_name')" /></VCol>
          <VCol cols="12" sm="4"><VTextField v-model="form.middle_name" label="Middle name (optional)" maxlength="80" :error-messages="err('middle_name')" /></VCol>
          <VCol cols="12" sm="4"><VTextField v-model="form.last_name" label="Last name" maxlength="80" :error-messages="err('last_name')" /></VCol>
          <VCol cols="12" sm="6">
            <VTextField
              v-model="form.username" label="Username" prefix="@" maxlength="50" :error-messages="err('username')"
              hint="Lowercase letters, numbers, _ and ." persistent-hint @update:model-value="touchUsername"
            />
          </VCol>
          <VCol cols="12" sm="6"><VTextField v-model="form.mobile" label="Mobile" placeholder="98XXXXXXXX" :error-messages="err('mobile')" /></VCol>
          <VCol cols="12">
            <VTextField v-model="form.email" label="Email" type="email" maxlength="254" :error-messages="err('email')" />
            <VAlert v-if="emailChanged" type="warning" variant="tonal" density="compact" class="mt-2">
              The member will need to verify the new address before using the portal again.
            </VAlert>
          </VCol>
        </VRow>

        <template v-if="!editing">
          <div class="text-subtitle-2 mt-4 mb-2">Temporary password</div>
          <div class="d-flex gap-2 align-start">
            <VTextField
              v-model="password" label="Temporary password" :type="show ? 'text' : 'password'" autocomplete="new-password"
              :append-inner-icon="show ? 'ri-eye-off-line' : 'ri-eye-line'" hint="At least 12 characters. It is emailed to the member." persistent-hint
              :error-messages="err('password')" @click:append-inner="show = !show"
            />
            <VBtn icon variant="tonal" color="primary" class="mt-1" aria-label="Generate a strong password" @click="password = generatePassword(); show = true">
              <VIcon icon="ri-magic-line" /><VTooltip activator="parent">Generate a strong password</VTooltip>
            </VBtn>
            <VBtn icon variant="tonal" class="mt-1" :disabled="!password" aria-label="Copy password" @click="copyPassword">
              <VIcon icon="ri-file-copy-line" /><VTooltip activator="parent">Copy</VTooltip>
            </VBtn>
          </div>
          <VAlert type="info" variant="tonal" density="compact" class="mt-3" icon="ri-mail-send-line">
            They must choose their own password and confirm they are 18 or older the first time they sign in.
          </VAlert>
        </template>

        <VTextarea v-model="reason" class="mt-4" label="Reason (recorded in the audit log)" rows="2" counter="500" maxlength="500"
          :placeholder="editing ? 'e.g. Member asked to fix a typo in their name' : 'e.g. Joined at the community hiking event'" />
        <VAlert v-if="error" type="error" variant="tonal" density="compact" class="mt-2">{{ error }}</VAlert>
      </VCardText>

      <VCardActions class="px-6 pb-5">
        <VSpacer />
        <VBtn variant="text" @click="open = false">Cancel</VBtn>
        <VBtn color="primary" variant="flat" :prepend-icon="editing ? 'ri-save-line' : 'ri-user-add-line'" :disabled="!valid" :loading="loading" @click="submit">
          {{ editing ? 'Save changes' : 'Create & email' }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
