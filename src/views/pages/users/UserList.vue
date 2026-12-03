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
  <VCard title="Users" subtitle="Public member accounts. Credentials and MFA secrets are never shown.">
    <VCardText class="d-flex flex-wrap gap-4">
      <VTextField v-model="filters.q" prepend-inner-icon="ri-search-line" label="Search username, email or name" clearable style="max-inline-size: 340px" />
      <VSelect v-model="filters.active" :items="[{ title: 'Any status', value: null }, { title: 'Active', value: 1 }, { title: 'Suspended', value: 0 }]" label="Status" style="max-inline-size: 180px" />
      <VSelect v-model="filters.verified" :items="[{ title: 'Any', value: null }, { title: 'Verified', value: 1 }, { title: 'Unverified', value: 0 }]" label="Email" style="max-inline-size: 180px" />
    </VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total"
      :loading="loading" no-data-text="No users match these filters." @update:options="onOptions"
    >
      <template #item.username="{ item }">
        <div class="py-2"><div class="font-weight-medium">{{ item.full_name }}</div><div class="text-sm text-medium-emphasis">@{{ item.username }}</div></div>
      </template>
      <template #item.is_active="{ item }"><StatusChip :status="item.closed ? 'closed' : (item.is_active ? 'active' : 'suspended')" /></template>
      <template #item.email_verified="{ item }"><VIcon :icon="item.email_verified ? 'ri-checkbox-circle-line' : 'ri-close-circle-line'" :color="item.email_verified ? 'success' : 'secondary'" /></template>
      <template #item.last_login_at="{ item }">{{ fmt(item.last_login_at) }}</template>
      <template #item.actions="{ item }"><VBtn size="small" variant="text" :to="{ name: 'user', params: { id: item.id } }">View</VBtn></template>
    </VDataTableServer>
  </VCard>
</template>
