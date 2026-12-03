<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/reports', { status: 'open', mine: null }, [])
onMounted(load)

const headers = [
  { title: '#', key: 'id', sortable: true },
  { title: 'Target', key: 'target', sortable: false },
  { title: 'Reason', key: 'reason_code', sortable: false },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Assignee', key: 'assigned_admin', sortable: false },
  { title: 'Reported', key: 'created_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const fmt = (d: string) => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' })
</script>

<template>
  <VCard title="Report cases" subtitle="Private cases. Reporters see only status and the outcome you write.">
    <VCardText class="d-flex flex-wrap gap-4">
      <VBtnToggle v-model="filters.status" color="primary" variant="outlined" density="comfortable">
        <VBtn value="open">Open</VBtn><VBtn value="investigating">Investigating</VBtn><VBtn value="resolved">Resolved</VBtn><VBtn value="dismissed">Dismissed</VBtn><VBtn :value="null">All</VBtn>
      </VBtnToggle>
      <VCheckbox v-model="filters.mine" :true-value="1" :false-value="null" label="Assigned to me" hide-details />
    </VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :headers="headers" :items="items" :items-length="total" :loading="loading" no-data-text="No cases in this view." @update:options="onOptions">
      <template #item.target="{ item }"><VChip size="small" variant="outlined" class="text-capitalize">{{ item.target.type }} #{{ item.target.id }}</VChip></template>
      <template #item.reason_code="{ item }"><span class="text-capitalize">{{ item.reason_code.replace(/_/g, ' ') }}</span></template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.assigned_admin="{ item }">{{ item.assigned_admin ? `@${item.assigned_admin.username}` : 'Unassigned' }}</template>
      <template #item.created_at="{ item }">{{ fmt(item.created_at) }}</template>
      <template #item.actions="{ item }"><VBtn size="small" variant="text" :to="{ name: 'report', params: { id: item.id } }">Open case</VBtn></template>
    </VDataTableServer>
  </VCard>
</template>
