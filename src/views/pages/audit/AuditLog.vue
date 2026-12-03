<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/audit-logs', { action: '', actor_type: null, from: '', to: '' }, [{ key: 'occurred_at', order: 'desc' }])
onMounted(load)
const headers = [
  { title: 'When', key: 'occurred_at', sortable: true }, { title: 'Action', key: 'action', sortable: true },
  { title: 'Actor', key: 'actor', sortable: false }, { title: 'Subject', key: 'subject', sortable: false },
  { title: 'Details', key: 'safe_changes', sortable: false }, { title: 'IP', key: 'ip_address', sortable: false },
]
const fmt = (d: string) => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu' })
</script>

<template>
  <VCard title="Audit log" subtitle="Append-only. Credentials, tokens, codes and message bodies are redacted at write time.">
    <VCardText class="d-flex flex-wrap gap-4">
      <VTextField v-model="filters.action" label="Action starts with (e.g. admin., report.)" clearable style="max-inline-size: 300px" />
      <VSelect v-model="filters.actor_type" :items="[{ title: 'Any actor', value: null }, 'admin', 'user', 'system']" label="Actor" style="max-inline-size: 180px" />
      <AppDatePicker :model-value="String(filters.from ?? '')" @update:model-value="filters.from = $event" label="From" clearable :config="{ dateFormat: 'Y-m-d' }" style="max-inline-size: 180px" />
      <AppDatePicker :model-value="String(filters.to ?? '')" @update:model-value="filters.to = $event" label="To" clearable :config="{ dateFormat: 'Y-m-d', minDate: String(filters.from ?? '') || undefined }" style="max-inline-size: 180px" />
    </VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" density="compact" @update:options="onOptions">
      <template #item.occurred_at="{ item }"><span class="text-no-wrap">{{ fmt(item.occurred_at) }}</span></template>
      <template #item.action="{ item }"><code>{{ item.action }}</code></template>
      <template #item.actor="{ item }"><VChip size="x-small" :color="item.actor.type === 'admin' ? 'primary' : item.actor.type === 'user' ? 'info' : 'secondary'">{{ item.actor.type }}{{ item.actor.id ? ` #${item.actor.id}` : '' }}</VChip></template>
      <template #item.subject="{ item }">{{ item.subject ? `${item.subject.type} #${item.subject.id}` : '—' }}</template>
      <template #item.safe_changes="{ item }"><code v-if="item.safe_changes" class="text-xs">{{ JSON.stringify(item.safe_changes) }}</code></template>
    </VDataTableServer>
  </VCard>
</template>
