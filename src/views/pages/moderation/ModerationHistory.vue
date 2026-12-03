<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/moderation-actions', { action: null }, [{ key: 'occurred_at', order: 'desc' }])
onMounted(load)
const headers = [
  { title: 'Action', key: 'action', sortable: true }, { title: 'Target', key: 'target', sortable: false },
  { title: 'Reason', key: 'reason', sortable: false }, { title: 'Admin', key: 'admin', sortable: false },
  { title: 'Case', key: 'report_id', sortable: false }, { title: 'When', key: 'occurred_at', sortable: true },
]
const actions = ['user_suspended', 'user_restored', 'activity_cancelled', 'review_hidden', 'review_restored']
const fmt = (d: string) => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' })
</script>

<template>
  <VCard title="Moderation history" subtitle="Append-only record of every moderation action.">
    <VCardText><VSelect v-model="filters.action" :items="[{ title: 'All actions', value: null }, ...actions.map(a => ({ title: a.replace(/_/g, ' '), value: a }))]" label="Action" style="max-inline-size: 260px" /></VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" no-data-text="No actions yet." @update:options="onOptions">
      <template #item.action="{ item }"><span class="text-capitalize">{{ item.action.replace(/_/g, ' ') }}</span></template>
      <template #item.target="{ item }">{{ item.target.type }} #{{ item.target.id }}</template>
      <template #item.admin="{ item }">@{{ item.admin.username ?? item.admin.id }}</template>
      <template #item.report_id="{ item }"><RouterLink v-if="item.report_id" :to="{ name: 'report', params: { id: item.report_id } }">#{{ item.report_id }}</RouterLink><span v-else>—</span></template>
      <template #item.occurred_at="{ item }">{{ fmt(item.occurred_at) }}</template>
    </VDataTableServer>
  </VCard>
</template>
