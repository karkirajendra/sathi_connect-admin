<script setup lang="ts">
import type { ApiError } from '@/services/api'

defineProps<{ error: ApiError | null }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <VAlert v-if="error" :type="error.status === 403 ? 'warning' : 'error'" variant="tonal" class="mb-4" role="alert">
    <div class="d-flex align-center gap-3">
      <span>{{ error.status === 403 ? 'You do not have permission for this.' : error.message }}</span>
      <VSpacer />
      <VBtn v-if="error.status !== 403" size="small" variant="text" @click="$emit('retry')">Retry</VBtn>
    </div>
  </VAlert>
</template>
