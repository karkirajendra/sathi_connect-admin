<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged(
  '/identity-verifications',
  { status: 'pending', q: '' },
  [{ key: 'submitted_at', order: 'asc' }], // oldest waiting first
)

const headers = [
  { title: '#', key: 'id', sortable: true },
  { title: 'Member', key: 'user', sortable: false },
  { title: 'Document', key: 'document_type', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Submitted', key: 'submitted_at', sortable: true },
  { title: 'Reviewed', key: 'reviewed_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) : '—'
</script>

<template>
  <VCard title="Identity verification" subtitle="Members can browse but cannot host, join, share rides or message until approved. Opening a case is audited.">
    <VCardText class="d-flex flex-wrap gap-4 align-center">
      <VBtnToggle v-model="filters.status" color="primary" variant="outlined" density="comfortable">
        <VBtn value="pending">Waiting</VBtn><VBtn value="approved">Approved</VBtn><VBtn value="rejected">Rejected</VBtn><VBtn :value="null">All</VBtn>
      </VBtnToggle>
      <VTextField v-model="filters.q" label="Search username, email or name" prepend-inner-icon="ri-search-line" density="compact" hide-details clearable style="max-inline-size: 320px" />
    </VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy"
      :headers="headers" :items="items" :items-length="total" :loading="loading"
      :must-sort="true" no-data-text="Nothing waiting in this view." @update:options="onOptions"
    >
      <template #item.user="{ item }">
        <div v-if="item.user" class="d-flex align-center gap-3 py-2">
          <VAvatar size="34" color="primary" variant="tonal">
            <VImg v-if="item.user.avatar_url" :src="item.user.avatar_url" />
            <span v-else>{{ item.user.name.slice(0, 1) }}</span>
          </VAvatar>
          <div>
            <div class="font-weight-medium">{{ item.user.name }}</div>
            <div class="text-caption text-medium-emphasis">@{{ item.user.username }} · {{ item.user.email }}</div>
          </div>
        </div>
      </template>
      <template #item.document_type="{ item }"><span class="text-capitalize">{{ item.document_type.replace(/_/g, ' ') }}</span></template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.submitted_at="{ item }">{{ fmt(item.submitted_at) }}</template>
      <template #item.reviewed_at="{ item }">
        {{ fmt(item.reviewed_at) }}<div v-if="item.reviewer" class="text-caption text-medium-emphasis">by {{ item.reviewer.name }}</div>
      </template>
      <template #item.actions="{ item }"><VBtn size="small" variant="text" :to="{ name: 'identity-verification', params: { id: item.id } }">{{ item.status === 'pending' ? 'Review' : 'Open' }}</VBtn></template>
    </VDataTableServer>
  </VCard>
</template>
