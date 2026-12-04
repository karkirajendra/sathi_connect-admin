<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/moderation-actions', { action: null }, [{ key: 'occurred_at', order: 'desc' }])
onMounted(load)
const headers = [
  { title: 'Action', key: 'action', sortable: true },
  { title: 'Target', key: 'target', sortable: false },
  { title: 'Reason', key: 'reason', sortable: false },
  { title: 'By', key: 'admin', sortable: false },
  { title: 'Case', key: 'report_id', sortable: false },
  { title: 'When', key: 'occurred_at', sortable: true },
]
const meta: Record<string, { icon: string; color: string; label: string }> = {
  user_suspended: { icon: 'ri-forbid-line', color: 'error', label: 'Member suspended' },
  user_restored: { icon: 'ri-refresh-line', color: 'success', label: 'Member restored' },
  activity_cancelled: { icon: 'ri-calendar-close-line', color: 'error', label: 'Plan cancelled' },
  review_hidden: { icon: 'ri-eye-off-line', color: 'warning', label: 'Review hidden' },
  review_restored: { icon: 'ri-eye-line', color: 'success', label: 'Review restored' },
}
const targetRoute = (t: { type: string; id: number }) => t.type === 'user' ? { name: 'user', params: { id: t.id } } : t.type === 'activity' ? { name: 'activity', params: { id: t.id } } : null
</script>

<template>
  <VCard>
    <PageHeader title="Moderation history" icon="ri-scales-3-line" color="secondary" :count="total" :loading="loading"
      subtitle="Every moderation action, in order. Entries can't be edited or removed." @refresh="load" />
    <div class="filter-bar">
      <VSelect v-model="filters.action" :items="[{ title: 'All actions', value: null }, ...Object.entries(meta).map(([value, m]) => ({ title: m.label, value }))]" density="compact" prepend-inner-icon="ri-filter-3-line" style="min-inline-size: 240px" />
    </div>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" @update:options="onOptions">
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.action="{ item }">
        <div class="d-flex align-center gap-3">
          <VAvatar :color="meta[item.action]?.color ?? 'secondary'" variant="tonal" size="32" rounded="lg"><VIcon :icon="meta[item.action]?.icon ?? 'ri-hammer-line'" size="18" /></VAvatar>
          <span class="cell-primary">{{ meta[item.action]?.label ?? item.action.replace(/_/g, ' ') }}</span>
        </div>
      </template>
      <template #item.target="{ item }">
        <RouterLink v-if="targetRoute(item.target)" :to="targetRoute(item.target)!" class="text-capitalize">{{ item.target.type }} #{{ item.target.id }}</RouterLink>
        <span v-else class="text-capitalize">{{ item.target.type }} #{{ item.target.id }}</span>
      </template>
      <template #item.reason="{ item }"><div class="text-body-2 py-2" style="max-inline-size: 320px">{{ item.reason }}</div></template>
      <template #item.admin="{ item }"><PersonCell :name="`@${item.admin.username ?? item.admin.id}`" :size="28" color="secondary" /></template>
      <template #item.report_id="{ item }">
        <RouterLink v-if="item.report_id" :to="{ name: 'report', params: { id: item.report_id } }" class="tabular-nums">#{{ item.report_id }}</RouterLink>
        <span v-else class="text-disabled">—</span>
      </template>
      <template #item.occurred_at="{ item }"><DateCell :value="item.occurred_at" /></template>
      <template #no-data><TableEmpty icon="ri-scales-3-line" title="No moderation actions yet" /></template>
    </VDataTableServer>
  </VCard>
</template>
