<script setup lang="ts">
/** Every moderation/staff action requires a reason; the API records it with the admin identity. */
const props = withDefaults(defineProps<{
  title: string
  confirmText?: string
  color?: string
  extraLabel?: string
  loading?: boolean
}>(), { confirmText: 'Confirm', color: 'error', extraLabel: '', loading: false })

const emit = defineEmits<{ confirm: [reason: string, extra: string] }>()
const open = defineModel<boolean>({ default: false })
const reason = ref('')
const extra = ref('')

watch(open, v => { if (v) { reason.value = ''; extra.value = '' } })

const valid = computed(() => reason.value.trim().length >= 3 && (!props.extraLabel || extra.value.trim().length >= 3))
</script>

<template>
  <VDialog v-model="open" max-width="520">
    <VCard :title="title">
      <VCardText class="d-flex flex-column gap-4">
        <slot />
        <VTextarea v-model="reason" label="Reason (recorded in the audit log)" rows="3" counter="500" maxlength="500" autofocus />
        <VTextarea v-if="extraLabel" v-model="extra" :label="extraLabel" rows="2" counter="300" maxlength="300" />
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="open = false">Cancel</VBtn>
        <VBtn :color="color" variant="flat" :disabled="!valid" :loading="loading" @click="emit('confirm', reason.trim(), extra.trim())">{{ confirmText }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
