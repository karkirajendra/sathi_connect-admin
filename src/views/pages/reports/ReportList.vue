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
  <VCard>
    <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
      <div>
        <div class="d-flex align-center gap-2">
          <h5 class="text-h6 font-weight-bold">Report cases</h5>
          <VChip size="x-small" color="warning" variant="tonal" class="tabular-nums font-weight-semibold">{{ total }}</VChip>
        </div>
        <div class="text-caption text-medium-emphasis">Private safety cases. Reporters see only status and the outcome you write.</div>
      </div>
      <VBtn size="small" variant="tonal" prepend-icon="ri-refresh-line" :loading="loading" @click="load">Refresh</VBtn>
    </div>

    <VCardText class="d-flex flex-wrap align-center gap-4 py-4">
      <VBtnToggle v-model="filters.status" color="primary" variant="outlined" density="compact">
        <VBtn value="open">Open</VBtn>
        <VBtn value="investigating">Investigating</VBtn>
        <VBtn value="resolved">Resolved</VBtn>
        <VBtn value="dismissed">Dismissed</VBtn>
        <VBtn :value="null">All</VBtn>
      </VBtnToggle>
      <VCheckbox v-model="filters.mine" :true-value="1" :false-value="null" label="Assigned to me" density="compact" hide-details />
    </VCardText>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :headers="headers" :items="items" :items-length="total" :loading="loading" no-data-text="No cases in this view." @update:options="onOptions">
      <template #item.id="{ item }"><span class="font-weight-semibold text-medium-emphasis">#{{ item.id }}</span></template>
      <template #item.target="{ item }"><VChip size="small" variant="outlined" class="text-capitalize font-weight-medium">{{ item.target.type }} #{{ item.target.id }}</VChip></template>
      <template #item.reason_code="{ item }"><span class="text-capitalize font-weight-medium">{{ item.reason_code.replace(/_/g, ' ') }}</span></template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.assigned_admin="{ item }">
        <VChip v-if="item.assigned_admin" size="x-small" color="primary" variant="tonal">@{{ item.assigned_admin.username }}</VChip>
        <span v-else class="text-medium-emphasis text-caption">Unassigned</span>
      </template>
      <template #item.created_at="{ item }">{{ fmt(item.created_at) }}</template>
      <template #item.actions="{ item }">
        <VBtn size="small" variant="tonal" append-icon="ri-arrow-right-s-line" :to="{ name: 'report', params: { id: item.id } }">Open case</VBtn>
      </template>
    </VDataTableServer>
  </VCard>
</template>
