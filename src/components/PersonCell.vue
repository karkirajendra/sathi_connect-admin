<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

/** Avatar + name + secondary line, optionally linking to the person's page. */
const props = withDefaults(defineProps<{
  name?: string | null
  sub?: string | null
  avatar?: string | null
  to?: RouteLocationRaw | null
  size?: number
  color?: string
}>(), { name: null, sub: null, avatar: null, to: null, size: 36, color: 'primary' })

const initials = computed(() => (props.name ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?')
</script>

<template>
  <component :is="to ? 'RouterLink' : 'div'" :to="to ?? undefined" class="person-cell" :class="{ 'cell-link': to }">
    <VAvatar :size="size" :color="color" variant="tonal">
      <VImg v-if="avatar" :src="avatar" :alt="name ?? ''" cover />
      <span v-else class="text-caption font-weight-bold">{{ initials }}</span>
    </VAvatar>
    <div class="min-w-0">
      <div class="cell-primary text-truncate">{{ name ?? '—' }}</div>
      <div v-if="sub" class="cell-secondary text-truncate">{{ sub }}</div>
    </div>
  </component>
</template>

<style scoped>
.person-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-inline-size: 0;
  padding-block: 6px;
}
</style>
