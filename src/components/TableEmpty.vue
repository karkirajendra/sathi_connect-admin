<script setup lang="ts">
/** Friendly empty state for tables and lists: icon, short title, a hint and an optional action. */
withDefaults(defineProps<{ icon?: string; title?: string; hint?: string }>(), {
  icon: 'ri-inbox-2-line',
  title: 'Nothing here yet',
  hint: '',
})
</script>

<template>
  <div class="table-empty">
    <div class="table-empty__icon"><VIcon :icon="icon" size="26" /></div>
    <div class="table-empty__title">{{ title }}</div>
    <div v-if="hint" class="table-empty__hint">{{ hint }}</div>
    <div v-if="$slots.default" class="mt-3"><slot /></div>
  </div>
</template>

<style scoped lang="scss">
.table-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 16px;
  text-align: center;

  &__icon {
    display: grid;
    place-items: center;
    block-size: 56px;
    inline-size: 56px;
    margin-block-end: 12px;
    border-radius: 16px;
    background: rgba(var(--v-theme-primary), 0.08);
    color: rgb(var(--v-theme-primary));
  }

  &__title {
    color: rgba(var(--v-theme-on-surface), 0.87);
    font-size: 0.9375rem;
    font-weight: 600;
  }

  &__hint {
    max-inline-size: 380px;
    margin-block-start: 4px;
    color: rgba(var(--v-theme-on-surface), 0.55);
    font-size: 0.8125rem;
  }
}
</style>
