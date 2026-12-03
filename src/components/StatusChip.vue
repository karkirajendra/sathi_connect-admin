<script setup lang="ts">
const props = defineProps<{ status: string | boolean | null | undefined }>()

const meta: Record<string, { color: string; icon: string }> = {
  active: { color: 'success', icon: 'ri-checkbox-circle-line' },
  true: { color: 'success', icon: 'ri-checkbox-circle-line' },
  published: { color: 'success', icon: 'ri-broadcast-line' },
  visible: { color: 'success', icon: 'ri-eye-line' },
  resolved: { color: 'success', icon: 'ri-check-double-line' },
  confirmed: { color: 'success', icon: 'ri-check-line' },
  accepted: { color: 'success', icon: 'ri-user-follow-line' },
  approved: { color: 'success', icon: 'ri-shield-check-line' },
  suspended: { color: 'error', icon: 'ri-forbid-line' },
  false: { color: 'error', icon: 'ri-close-circle-line' },
  cancelled: { color: 'error', icon: 'ri-close-circle-line' },
  rejected: { color: 'error', icon: 'ri-close-circle-line' },
  hidden: { color: 'warning', icon: 'ri-eye-off-line' },
  open: { color: 'warning', icon: 'ri-error-warning-line' },
  pending: { color: 'warning', icon: 'ri-time-line' },
  investigating: { color: 'info', icon: 'ri-search-eye-line' },
  completed: { color: 'info', icon: 'ri-flag-line' },
  dismissed: { color: 'secondary', icon: 'ri-indeterminate-circle-line' },
  draft: { color: 'secondary', icon: 'ri-draft-line' },
  archived: { color: 'secondary', icon: 'ri-archive-line' },
  closed: { color: 'secondary', icon: 'ri-lock-line' },
}

const key = computed(() => String(props.status))
const style = computed(() => meta[key.value] ?? { color: 'secondary', icon: 'ri-checkbox-blank-circle-line' })
const label = computed(() => props.status === true ? 'active' : props.status === false ? 'inactive' : String(props.status ?? '—'))
</script>

<template>
  <VChip
    size="small"
    :color="style.color"
    variant="tonal"
    class="text-capitalize font-weight-semibold"
    :prepend-icon="style.icon"
  >
    {{ label }}
  </VChip>
</template>
