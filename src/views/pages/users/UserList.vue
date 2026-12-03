<script setup lang="ts">
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/users', { q: '', active: null, verified: null }, [{ key: 'id', order: 'desc' }])
onMounted(load)

const headers = [
  { title: 'User', key: 'username', sortable: true },
  { title: 'Email', key: 'email', sortable: true },
  { title: 'Status', key: 'is_active', sortable: false },
  { title: 'Verified', key: 'email_verified', sortable: false },
  { title: 'Last login', key: 'last_login_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu' }) : '—'
</script>

<template>
  <VCard>
    <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
      <div>
        <div class="d-flex align-center gap-2">
          <h5 class="text-h6 font-weight-bold">Users</h5>
          <VChip size="x-small" color="primary" variant="tonal" class="tabular-nums font-weight-semibold">{{ total }}</VChip>
        </div>
        <div class="text-caption text-medium-emphasis">Public member accounts. Credentials and MFA secrets are never shown.</div>
      </div>
      <VBtn size="small" variant="tonal" prepend-icon="ri-refresh-line" :loading="loading" @click="load">Refresh</VBtn>
    </div>

    <VCardText class="d-flex flex-wrap align-center gap-3 py-4">
      <VTextField v-model="filters.q" prepend-inner-icon="ri-search-line" label="Search username, email or name" density="compact" clearable style="max-inline-size: 340px" />
      <VSelect v-model="filters.active" :items="[{ title: 'Any status', value: null }, { title: 'Active', value: 1 }, { title: 'Suspended', value: 0 }]" label="Status" density="compact" style="max-inline-size: 180px" />
      <VSelect v-model="filters.verified" :items="[{ title: 'Any', value: null }, { title: 'Verified', value: 1 }, { title: 'Unverified', value: 0 }]" label="Email" density="compact" style="max-inline-size: 180px" />
    </VCardText>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total"
      :loading="loading" no-data-text="No users match these filters." @update:options="onOptions"
    >
      <template #item.username="{ item }">
        <div class="d-flex align-center gap-3 py-2">
          <VAvatar size="34" color="primary" variant="tonal">
            <span class="text-caption font-weight-bold">{{ item.full_name?.charAt(0) ?? '?' }}</span>
          </VAvatar>
          <div>
            <div class="font-weight-semibold">{{ item.full_name }}</div>
            <div class="text-caption text-medium-emphasis">@{{ item.username }}</div>
          </div>
        </div>
      </template>
      <template #item.is_active="{ item }"><StatusChip :status="item.closed ? 'closed' : (item.is_active ? 'active' : 'suspended')" /></template>
      <template #item.email_verified="{ item }">
        <VChip size="x-small" :color="item.email_verified ? 'success' : 'secondary'" variant="tonal" :prepend-icon="item.email_verified ? 'ri-checkbox-circle-line' : 'ri-time-line'">
          {{ item.email_verified ? 'Verified' : 'Unverified' }}
        </VChip>
      </template>
      <template #item.last_login_at="{ item }"><span class="text-body-2">{{ fmt(item.last_login_at) }}</span></template>
      <template #item.actions="{ item }">
        <VBtn size="small" variant="tonal" append-icon="ri-arrow-right-s-line" :to="{ name: 'user', params: { id: item.id } }">View</VBtn>
      </template>
    </VDataTableServer>
  </VCard>
</template>
