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
  <VCard>
    <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
      <div>
        <div class="d-flex align-center gap-2">
          <h5 class="text-h6 font-weight-bold">Identity verification</h5>
          <VChip size="x-small" color="primary" variant="tonal" class="tabular-nums font-weight-semibold">{{ total }}</VChip>
        </div>
        <div class="text-caption text-medium-emphasis">Members can browse but cannot host, join, share rides or message until approved. Opening a case is audited.</div>
      </div>
      <VBtn size="small" variant="tonal" prepend-icon="ri-refresh-line" :loading="loading" @click="load">Refresh</VBtn>
    </div>

    <VCardText class="d-flex flex-wrap gap-3 align-center py-4">
      <VBtnToggle v-model="filters.status" color="primary" variant="outlined" density="compact">
        <VBtn value="pending">Waiting</VBtn>
        <VBtn value="approved">Approved</VBtn>
        <VBtn value="rejected">Rejected</VBtn>
        <VBtn :value="null">All</VBtn>
      </VBtnToggle>
      <VTextField v-model="filters.q" label="Search username, email or name" prepend-inner-icon="ri-search-line" density="compact" hide-details clearable style="max-inline-size: 320px" />
    </VCardText>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy"
      :headers="headers" :items="items" :items-length="total" :loading="loading"
      :must-sort="true" no-data-text="Nothing waiting in this view." @update:options="onOptions"
    >
      <template #item.id="{ item }"><span class="font-weight-semibold text-medium-emphasis">#{{ item.id }}</span></template>
      <template #item.user="{ item }">
        <div v-if="item.user" class="d-flex align-center gap-3 py-2">
          <VAvatar size="34" color="primary" variant="tonal">
            <VImg v-if="item.user.avatar_url" :src="item.user.avatar_url" />
            <span v-else class="font-weight-bold">{{ item.user.name.slice(0, 1) }}</span>
          </VAvatar>
          <div>
            <div class="font-weight-semibold">{{ item.user.name }}</div>
            <div class="text-caption text-medium-emphasis">@{{ item.user.username }} · {{ item.user.email }}</div>
          </div>
        </div>
      </template>
      <template #item.document_type="{ item }"><span class="text-capitalize font-weight-medium">{{ item.document_type.replace(/_/g, ' ') }}</span></template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.submitted_at="{ item }">{{ fmt(item.submitted_at) }}</template>
      <template #item.reviewed_at="{ item }">
        {{ fmt(item.reviewed_at) }}<div v-if="item.reviewer" class="text-caption text-medium-emphasis">by {{ item.reviewer.name }}</div>
      </template>
      <template #item.actions="{ item }">
        <VBtn size="small" :variant="item.status === 'pending' ? 'flat' : 'tonal'" append-icon="ri-arrow-right-s-line" :to="{ name: 'identity-verification', params: { id: item.id } }">
          {{ item.status === 'pending' ? 'Review' : 'Open' }}
        </VBtn>
      </template>
    </VDataTableServer>
  </VCard>
</template>
