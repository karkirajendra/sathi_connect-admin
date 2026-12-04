<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged(
  '/identity-verifications',
  { status: 'pending', q: '' },
  [{ key: 'submitted_at', order: 'asc' }], // oldest waiting first
)

const headers = [
  { title: 'Case', key: 'id', sortable: true },
  { title: 'Member', key: 'user', sortable: false },
  { title: 'Document', key: 'document_type', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Submitted', key: 'submitted_at', sortable: true },
  { title: 'Reviewed', key: 'reviewed_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const docIcon: Record<string, string> = { citizenship: 'ri-id-card-line', passport: 'ri-passport-line', driving_licence: 'ri-steering-line', national_id: 'ri-bank-card-line' }
const waitingHours = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000)
</script>

<template>
  <VCard>
    <PageHeader title="Identity verification" icon="ri-shield-user-line" color="success" :count="total" :loading="loading"
      subtitle="Until approved, members can browse but not host, join, share rides or message. Opening a case is audited." @refresh="load" />

    <div class="filter-bar">
      <VChipGroup v-model="filters.status" mandatory selected-class="text-primary" class="py-0">
        <VChip value="pending" variant="outlined" size="small" prepend-icon="ri-time-line">Waiting</VChip>
        <VChip value="approved" variant="outlined" size="small" prepend-icon="ri-shield-check-line">Approved</VChip>
        <VChip value="rejected" variant="outlined" size="small" prepend-icon="ri-close-circle-line">Rejected</VChip>
        <VChip :value="null" variant="outlined" size="small" prepend-icon="ri-list-check">All</VChip>
      </VChipGroup>
      <VTextField v-model="filters.q" class="filter-bar__search" placeholder="Search username, email or name" prepend-inner-icon="ri-search-line" density="compact" hide-details clearable />
    </div>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy"
      :headers="headers" :items="items" :items-length="total" :loading="loading" :must-sort="true" @update:options="onOptions"
    >
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.id="{ item }"><span class="cell-primary tabular-nums">#{{ item.id }}</span></template>
      <template #item.user="{ item }">
        <PersonCell v-if="item.user" :name="item.user.name" :sub="`@${item.user.username} · ${item.user.email}`" :avatar="item.user.avatar_url"
          :to="{ name: 'user', params: { id: item.user.id } }" />
      </template>
      <template #item.document_type="{ item }">
        <div class="d-flex align-center gap-2">
          <VIcon :icon="docIcon[item.document_type] ?? 'ri-file-user-line'" size="18" class="text-medium-emphasis" />
          <span class="text-capitalize font-weight-medium">{{ item.document_type.replace(/_/g, ' ') }}</span>
        </div>
      </template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.submitted_at="{ item }">
        <DateCell :value="item.submitted_at" />
        <div v-if="item.status === 'pending' && waitingHours(item.submitted_at) >= 24" class="text-caption text-warning font-weight-medium">Waiting over a day</div>
      </template>
      <template #item.reviewed_at="{ item }">
        <DateCell :value="item.reviewed_at" />
        <div v-if="item.reviewer" class="cell-secondary">by {{ item.reviewer.name }}</div>
      </template>
      <template #item.actions="{ item }">
        <VBtn size="small" :variant="item.status === 'pending' ? 'flat' : 'tonal'" :prepend-icon="item.status === 'pending' ? 'ri-search-eye-line' : undefined"
          append-icon="ri-arrow-right-s-line" :to="{ name: 'identity-verification', params: { id: item.id } }">
          {{ item.status === 'pending' ? 'Review' : 'Open' }}
        </VBtn>
      </template>
      <template #no-data>
        <TableEmpty icon="ri-shield-check-line" :title="filters.status === 'pending' ? 'All caught up' : 'No cases match'"
          :hint="filters.status === 'pending' ? 'No documents are waiting for review right now.' : 'Try another status or clear the search.'" />
      </template>
    </VDataTableServer>
  </VCard>
</template>
