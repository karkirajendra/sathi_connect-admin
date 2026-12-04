<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/audit-logs', { action: '', actor_type: null, from: '', to: '' }, [{ key: 'occurred_at', order: 'desc' }])
onMounted(load)
const headers = [
  { title: 'When', key: 'occurred_at', sortable: true },
  { title: 'Event', key: 'action', sortable: true },
  { title: 'Actor', key: 'actor', sortable: false },
  { title: 'Subject', key: 'subject', sortable: false },
  { title: 'Details', key: 'safe_changes', sortable: false },
  { title: 'IP', key: 'ip_address', sortable: false },
]
const area = (a: string) => a.split('.')[0]
const areaColor: Record<string, string> = { admin: 'primary', user: 'info', report: 'warning', identity: 'success', auth: 'secondary', cms: 'secondary' }
const actorIcon: Record<string, string> = { admin: 'ri-shield-user-line', user: 'ri-user-line', system: 'ri-cpu-line' }
const subjectLabel = (s: { type: string; id: number } | null) => s ? `${s.type.split('\\').pop()?.replace(/([a-z])([A-Z])/g, '$1 $2')} #${s.id}` : '—'
const details = (c: Record<string, unknown> | null) => c ? Object.entries(c).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : v}`) : []
</script>

<template>
  <VCard>
    <PageHeader title="Audit log" icon="ri-file-shield-2-line" color="info" :count="total" :loading="loading"
      subtitle="Append-only. Passwords, tokens, codes and message text are removed before anything is written." @refresh="load" />

    <div class="filter-bar">
      <VTextField v-model="filters.action" class="filter-bar__search" prepend-inner-icon="ri-search-line" placeholder="Event starts with… e.g. admin.user" density="compact" clearable hide-details />
      <VSelect v-model="filters.actor_type" :items="[{ title: 'Any actor', value: null }, { title: 'Staff', value: 'admin' }, { title: 'Member', value: 'user' }, { title: 'System', value: 'system' }]" density="compact" style="min-inline-size: 150px" />
      <AppDatePicker :model-value="String(filters.from ?? '')" placeholder="From" clearable density="compact" :config="{ dateFormat: 'Y-m-d' }" style="max-inline-size: 160px" @update:model-value="filters.from = $event" />
      <AppDatePicker :model-value="String(filters.to ?? '')" placeholder="To" clearable density="compact" :config="{ dateFormat: 'Y-m-d', minDate: String(filters.from ?? '') || undefined }" style="max-inline-size: 160px" @update:model-value="filters.to = $event" />
    </div>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" density="compact" @update:options="onOptions">
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.occurred_at="{ item }"><DateCell :value="item.occurred_at" stacked /></template>
      <template #item.action="{ item }">
        <span class="audit-event" :class="`text-${areaColor[area(item.action)] ?? 'secondary'}`">{{ item.action }}</span>
      </template>
      <template #item.actor="{ item }">
        <div class="d-flex align-center gap-2 text-no-wrap">
          <VIcon :icon="actorIcon[item.actor.type]" size="16" class="text-medium-emphasis" />
          <RouterLink v-if="item.actor.type === 'user'" :to="{ name: 'user', params: { id: item.actor.id } }">Member #{{ item.actor.id }}</RouterLink>
          <span v-else>{{ item.actor.type === 'admin' ? `Staff #${item.actor.id}` : 'System' }}</span>
        </div>
      </template>
      <template #item.subject="{ item }"><span class="text-body-2 text-no-wrap">{{ subjectLabel(item.subject) }}</span></template>
      <template #item.safe_changes="{ item }">
        <div class="d-flex flex-wrap gap-1 py-1" style="max-inline-size: 360px">
          <span v-for="d in details(item.safe_changes)" :key="d" class="detail-tag">{{ d }}</span>
        </div>
      </template>
      <template #item.ip_address="{ item }"><span class="cell-secondary tabular-nums">{{ item.ip_address ?? '—' }}</span></template>
      <template #no-data><TableEmpty icon="ri-file-shield-2-line" title="No events match" hint="Widen the dates or clear the event filter." /></template>
    </VDataTableServer>
  </VCard>
</template>

<style scoped>
.audit-event {
  padding: 2px 8px;
  border-radius: 6px;
  background: color-mix(in srgb, currentColor 10%, transparent);
  font-family: ui-monospace, "SFMono-Regular", menlo, consolas, monospace;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}

.detail-tag {
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(var(--v-theme-on-surface), 0.06);
  color: rgba(var(--v-theme-on-surface), 0.75);
  font-size: 0.7rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
</style>
