<script setup lang="ts">
/**
 * Top of every list card: icon, title, one-line description, a count and
 * the page's actions. Keeps every section of the portal looking the same.
 */
withDefaults(defineProps<{
  title: string
  subtitle?: string
  icon?: string
  color?: string
  count?: number | null
  loading?: boolean
}>(), { subtitle: '', icon: 'ri-file-list-3-line', color: 'primary', count: null, loading: false })

const emit = defineEmits<{ refresh: [] }>()
const hasRefresh = !!getCurrentInstance()?.vnode.props?.onRefresh
</script>

<template>
  <div class="page-header">
    <VAvatar :color="color" variant="tonal" rounded="lg" size="44" class="flex-shrink-0">
      <VIcon :icon="icon" size="22" />
    </VAvatar>
    <div class="flex-grow-1 min-w-0">
      <div class="d-flex align-center gap-2">
        <h1 class="page-header__title">{{ title }}</h1>
        <span v-if="count !== null" class="page-header__count tabular-nums">{{ count.toLocaleString() }}</span>
      </div>
      <p v-if="subtitle" class="page-header__subtitle">{{ subtitle }}</p>
    </div>
    <div class="d-flex flex-wrap align-center gap-2">
      <slot name="actions" />
      <VBtn v-if="hasRefresh" icon variant="text" size="small" color="default" :loading="loading" aria-label="Refresh" @click="emit('refresh')">
        <VIcon icon="ri-refresh-line" size="20" />
        <VTooltip activator="parent">Refresh</VTooltip>
      </VBtn>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  border-block-end: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));

  &__title {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 650;
    letter-spacing: -0.01em;
    line-height: 1.3;
  }

  &__count {
    padding: 1px 8px;
    border-radius: 999px;
    background: rgba(var(--v-theme-on-surface), 0.07);
    color: rgba(var(--v-theme-on-surface), 0.7);
    font-size: 0.75rem;
    font-weight: 600;
  }

  &__subtitle {
    margin: 2px 0 0;
    color: rgba(var(--v-theme-on-surface), 0.58);
    font-size: 0.8125rem;
    line-height: 1.4;
  }
}
</style>
