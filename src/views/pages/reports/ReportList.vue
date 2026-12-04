<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/reports', { status: 'open', mine: null }, [])
onMounted(load)

const headers = [
  { title: 'Case', key: 'id', sortable: true },
  { title: 'About', key: 'target', sortable: false },
  { title: 'Reason', key: 'reason_code', sortable: false },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Assignee', key: 'assigned_admin', sortable: false },
  { title: 'Reported', key: 'created_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const statuses = [
  { value: 'open', title: 'Open', icon: 'ri-error-warning-line' },
  { value: 'investigating', title: 'Investigating', icon: 'ri-search-eye-line' },
  { value: 'resolved', title: 'Resolved', icon: 'ri-check-double-line' },
  { value: 'dismissed', title: 'Dismissed', icon: 'ri-indeterminate-circle-line' },
  { value: null, title: 'All', icon: 'ri-list-check' },
]
const targetIcon: Record<string, string> = { user: 'ri-user-line', activity: 'ri-map-pin-user-line', message: 'ri-chat-3-line' }
const reasonLabel = (r: string) => r.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())
</script>

<template>
  <VCard>
    <PageHeader
      title="Report cases" icon="ri-alarm-warning-line" color="warning" :count="total" :loading="loading"
      subtitle="Private safety cases. Reporters see only the status and the outcome you write." @refresh="load"
    />

    <div class="filter-bar">
      <VChipGroup v-model="filters.status" mandatory selected-class="text-primary" class="py-0">
        <VChip v-for="s in statuses" :key="String(s.value)" :value="s.value" :prepend-icon="s.icon" variant="outlined" size="small">
          {{ s.title }}
        </VChip>
      </VChipGroup>
      <VSpacer />
      <VSwitch v-model="filters.mine" :true-value="1" :false-value="null" label="Assigned to me" color="primary" density="compact" hide-details inset />
    </div>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :headers="headers" :items="items" :items-length="total"
      :loading="loading" @update:options="onOptions"
    >
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.id="{ item }">
        <RouterLink :to="{ name: 'report', params: { id: item.id } }" class="cell-link"><span class="cell-primary tabular-nums">#{{ item.id }}</span></RouterLink>
      </template>
      <template #item.target="{ item }">
        <div class="d-flex align-center gap-2">
          <VIcon :icon="targetIcon[item.target.type] ?? 'ri-question-line'" size="18" class="text-medium-emphasis" />
          <div>
            <div class="cell-primary text-capitalize">{{ item.target.type }}</div>
            <div class="cell-secondary">{{ item.reported_user ? `@${item.reported_user.username}` : `#${item.target.id}` }}</div>
          </div>
        </div>
      </template>
      <template #item.reason_code="{ item }"><span class="font-weight-medium">{{ reasonLabel(item.reason_code) }}</span></template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.assigned_admin="{ item }">
        <PersonCell v-if="item.assigned_admin" :name="`@${item.assigned_admin.username}`" :size="28" color="secondary" />
        <span v-else class="cell-secondary">Unassigned</span>
      </template>
      <template #item.created_at="{ item }"><DateCell :value="item.created_at" /></template>
      <template #item.actions="{ item }">
        <VBtn size="small" variant="tonal" append-icon="ri-arrow-right-s-line" :to="{ name: 'report', params: { id: item.id } }">Open</VBtn>
      </template>
      <template #no-data>
        <TableEmpty icon="ri-shield-check-line" title="No cases in this view" hint="Nothing needs attention here. Pick another status to see older cases." />
      </template>
    </VDataTableServer>
  </VCard>
</template>
