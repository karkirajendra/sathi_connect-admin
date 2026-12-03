<script setup lang="ts">
const props = defineProps<{ status: string | boolean | null | undefined }>()

const map: Record<string, string> = {
  active: 'success', true: 'success', published: 'success', visible: 'success', resolved: 'success', confirmed: 'success', accepted: 'success', approved: 'success',
  suspended: 'error', false: 'error', cancelled: 'error', hidden: 'warning', dismissed: 'secondary', rejected: 'error',
  open: 'warning', investigating: 'info', pending: 'warning', draft: 'secondary', completed: 'info', archived: 'secondary',
}
const label = computed(() => props.status === true ? 'active' : props.status === false ? 'inactive' : String(props.status ?? '—'))
</script>

<template>
  <VChip size="small" :color="map[String(status)] ?? 'secondary'" variant="tonal" class="text-capitalize">{{ label }}</VChip>
</template>
