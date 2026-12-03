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
  <VCard>
    <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
      <div>
        <div class="d-flex align-center gap-2">
          <h5 class="text-h6 font-weight-bold">Audit log</h5>
          <VChip size="x-small" color="primary" variant="tonal" class="tabular-nums font-weight-semibold">{{ total }}</VChip>
        </div>
        <div class="text-caption text-medium-emphasis">Append-only. Credentials, tokens, codes and message bodies are redacted at write time.</div>
      </div>
      <VBtn size="small" variant="tonal" prepend-icon="ri-refresh-line" :loading="loading" @click="load">Refresh</VBtn>
    </div>

    <VCardText class="d-flex flex-wrap align-center gap-3 py-4">
      <VTextField v-model="filters.action" prepend-inner-icon="ri-filter-3-line" label="Action starts with (e.g. admin., report.)" density="compact" clearable style="max-inline-size: 300px" />
      <VSelect v-model="filters.actor_type" :items="[{ title: 'Any actor', value: null }, 'admin', 'user', 'system']" label="Actor" density="compact" style="max-inline-size: 170px" />
      <AppDatePicker :model-value="String(filters.from ?? '')" label="From" clearable density="compact" :config="{ dateFormat: 'Y-m-d' }" style="max-inline-size: 170px" @update:model-value="filters.from = $event" />
      <AppDatePicker :model-value="String(filters.to ?? '')" label="To" clearable density="compact" :config="{ dateFormat: 'Y-m-d', minDate: String(filters.from ?? '') || undefined }" style="max-inline-size: 170px" @update:model-value="filters.to = $event" />
    </VCardText>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" density="compact" @update:options="onOptions">
      <template #item.occurred_at="{ item }"><span class="text-no-wrap text-body-2">{{ fmt(item.occurred_at) }}</span></template>
      <template #item.action="{ item }"><code>{{ item.action }}</code></template>
      <template #item.actor="{ item }">
        <VChip size="x-small" variant="tonal" :color="item.actor.type === 'admin' ? 'primary' : item.actor.type === 'user' ? 'info' : 'secondary'" class="text-capitalize font-weight-semibold">
          {{ item.actor.type }}{{ item.actor.id ? ` #${item.actor.id}` : '' }}
        </VChip>
      </template>
      <template #item.subject="{ item }">{{ item.subject ? `${item.subject.type} #${item.subject.id}` : '—' }}</template>
      <template #item.safe_changes="{ item }"><code v-if="item.safe_changes" class="text-xs">{{ JSON.stringify(item.safe_changes) }}</code></template>
    </VDataTableServer>
  </VCard>
</template>
