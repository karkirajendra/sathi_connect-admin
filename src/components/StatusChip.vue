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
  new: { color: 'info', icon: 'ri-mail-unread-line' },
  read: { color: 'secondary', icon: 'ri-mail-open-line' },
  replied: { color: 'success', icon: 'ri-reply-line' },
  inactive: { color: 'secondary', icon: 'ri-pause-circle-line' },
}

const key = computed(() => String(props.status))
const style = computed(() => meta[key.value] ?? { color: 'secondary', icon: 'ri-checkbox-blank-circle-line' })
const label = computed(() => props.status === true ? 'active' : props.status === false ? 'inactive' : String(props.status ?? '—').replace(/_/g, ' '))
</script>

<template>
  <span class="status-pill" :class="`text-${style.color}`" :title="label">
    <span class="status-pill__dot" aria-hidden="true" />
    <span class="status-pill__label">{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px 3px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 11%, transparent);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;

  &__dot {
    flex: none;
    block-size: 6px;
    inline-size: 6px;
    border-radius: 50%;
    background: currentColor;
    box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 18%, transparent);
  }

  &__label::first-letter { text-transform: uppercase; }
}
</style>
