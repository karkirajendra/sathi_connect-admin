<script setup lang="ts">
import { useAuthStore } from '@/store/auth'
import MemberFormDialog from '@/components/users/MemberFormDialog.vue'
import ViewAsMemberDialog from '@/components/users/ViewAsMemberDialog.vue'

const auth = useAuthStore()
const router = useRouter()
const addOpen = ref(false)
const loginAs = ref<{ id: number; name: string } | null>(null)
const loginAsOpen = computed({ get: () => loginAs.value !== null, set: v => { if (!v) loginAs.value = null } })
const { items, total, meta, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/users', { q: '', status: null, verified: null, identity: null }, [{ key: 'id', order: 'desc' }])
onMounted(load)

const headers = [
  { title: 'Member', key: 'username', sortable: true },
  { title: 'Email', key: 'email', sortable: true },
  { title: 'Area', key: 'area', sortable: false },
  { title: 'Status', key: 'is_active', sortable: false },
  { title: 'Identity', key: 'identity_verified_at', sortable: true },
  { title: 'Joined', key: 'created_at', sortable: true },
  { title: 'Last login', key: 'last_login_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]

type Card = { key: string; label: string; icon: string; color: string; apply?: () => void; active?: () => boolean }
const resetFilters = () => { filters.status = null; filters.identity = null; filters.verified = null }
const cards: Card[] = [
  { key: 'total', label: 'All members', icon: 'ri-group-line', color: 'primary', apply: resetFilters, active: () => filters.status === null && filters.identity === null },
  { key: 'active', label: 'Active', icon: 'ri-user-follow-line', color: 'success', apply: () => { resetFilters(); filters.status = 'active' }, active: () => filters.status === 'active' },
  { key: 'suspended', label: 'Suspended', icon: 'ri-forbid-line', color: 'error', apply: () => { resetFilters(); filters.status = 'suspended' }, active: () => filters.status === 'suspended' },
  { key: 'closed', label: 'Closed', icon: 'ri-user-unfollow-line', color: 'secondary', apply: () => { resetFilters(); filters.status = 'closed' }, active: () => filters.status === 'closed' },
  { key: 'identity_verified', label: 'ID verified', icon: 'ri-shield-check-line', color: 'info', apply: () => { resetFilters(); filters.identity = 'verified' }, active: () => filters.identity === 'verified' },
  { key: 'identity_pending', label: 'ID waiting review', icon: 'ri-time-line', color: 'warning', apply: () => { resetFilters(); filters.identity = 'pending' }, active: () => filters.identity === 'pending' },
  { key: 'new_this_week', label: 'New this week', icon: 'ri-user-add-line', color: 'secondary' },
]
</script>

<template>
  <div>
    <div class="summary-grid mb-6">
      <VCard
        v-for="c in cards" :key="c.key" :class="['summary-card', { 'summary-card--on': c.active?.() }]"
        :link="!!c.apply" @click="c.apply?.()"
      >
        <VCardText class="d-flex align-center gap-3">
          <VAvatar :color="c.color" variant="tonal" rounded size="42"><VIcon :icon="c.icon" size="22" /></VAvatar>
          <div>
            <div class="text-h5 font-weight-bold tabular-nums">
              <template v-if="meta.summary">{{ (meta.summary[c.key] ?? 0).toLocaleString() }}</template>
              <span v-else class="text-disabled">…</span>
            </div>
            <div class="text-body-2 text-medium-emphasis">{{ c.label }}</div>
          </div>
        </VCardText>
      </VCard>
    </div>

    <VCard>
      <PageHeader title="Members" icon="ri-group-line" :count="total" :loading="loading"
        subtitle="Member accounts. Passwords and two-factor secrets are never shown." @refresh="load">
        <template #actions>
          <VBtn v-if="auth.can('users.manage')" prepend-icon="ri-user-add-line" @click="addOpen = true">Add member</VBtn>
        </template>
      </PageHeader>

      <div class="filter-bar">
        <VTextField v-model="filters.q" class="filter-bar__search" prepend-inner-icon="ri-search-line" placeholder="Search username, email or name" density="compact" hide-details clearable />
        <VSelect v-model="filters.status" :items="[{ title: 'Any status', value: null }, { title: 'Active', value: 'active' }, { title: 'Suspended', value: 'suspended' }, { title: 'Closed', value: 'closed' }]" density="compact" hide-details style="min-inline-size: 150px" />
        <VSelect v-model="filters.identity" :items="[{ title: 'Any identity', value: null }, { title: 'ID verified', value: 'verified' }, { title: 'ID waiting review', value: 'pending' }, { title: 'ID not verified', value: 'unverified' }]" density="compact" hide-details style="min-inline-size: 180px" />
        <VSelect v-model="filters.verified" :items="[{ title: 'Any email', value: null }, { title: 'Email verified', value: 1 }, { title: 'Email unverified', value: 0 }]" density="compact" hide-details style="min-inline-size: 170px" />
      </div>

      <ErrorState :error="error" @retry="load" />
      <VDataTableServer
        v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total"
        :loading="loading" @update:options="onOptions"
      >
        <template #loading>
          <VSkeletonLoader type="table-row@6" />
        </template>
        <template #item.username="{ item }">
          <PersonCell :name="item.full_name" :sub="`@${item.username}`" :avatar="item.avatar_url" :to="{ name: 'user', params: { id: item.id } }" />
        </template>
        <template #item.email="{ item }">
          <div class="d-flex align-center gap-1">
            <span class="text-body-2">{{ item.email }}</span>
            <VIcon v-if="item.email_verified" icon="ri-checkbox-circle-fill" size="16" color="success" title="Email verified" />
          </div>
        </template>
        <template #item.area="{ item }"><span v-if="item.area" class="text-body-2"><VIcon icon="ri-map-pin-line" size="14" class="me-1 text-medium-emphasis" />{{ item.area }}</span><span v-else class="text-disabled">—</span></template>
        <template #item.is_active="{ item }"><StatusChip :status="item.closed ? 'closed' : (item.is_active ? 'active' : 'suspended')" /></template>
        <template #item.identity_verified_at="{ item }">
          <VChip v-if="item.identity_verified_at" size="x-small" color="success" variant="tonal" prepend-icon="ri-shield-check-line">Verified</VChip>
          <VChip v-else-if="item.identity_pending" size="x-small" color="warning" variant="tonal" prepend-icon="ri-time-line">Waiting</VChip>
          <span v-else class="text-caption text-medium-emphasis">Not verified</span>
        </template>
        <template #item.created_at="{ item }"><DateCell :value="item.created_at" mode="date" /></template>
        <template #item.last_login_at="{ item }"><DateCell :value="item.last_login_at" empty="Never" /></template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end align-center gap-1">
            <VBtn
              v-if="auth.can('users.impersonate') && item.is_active && !item.closed" size="small" variant="text" color="info" icon="ri-login-box-line"
              :aria-label="`Login as ${item.full_name}`" @click="loginAs = { id: item.id, name: item.full_name }"
            >
              <VIcon icon="ri-login-box-line" />
              <VTooltip activator="parent" location="top">Login as member</VTooltip>
            </VBtn>
            <VBtn icon variant="text" size="small" :to="{ name: 'user', params: { id: item.id } }" :aria-label="`Open ${item.full_name}`">
              <VIcon icon="ri-arrow-right-s-line" /><VTooltip activator="parent">Open profile</VTooltip>
            </VBtn>
          </div>
        </template>
        <template #no-data><TableEmpty icon="ri-user-search-line" title="No members match" hint="Clear the search or change the filters." /></template>
      </VDataTableServer>
    </VCard>

    <MemberFormDialog v-model="addOpen" @saved="id => router.push({ name: 'user', params: { id } })" />
    <ViewAsMemberDialog v-if="loginAs" v-model="loginAsOpen" :user-id="loginAs.id" :name="loginAs.name" />
  </div>
</template>

<style scoped lang="scss">
.summary-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
}

.summary-card {
  border: 2px solid transparent;
  transition: border-color 0.15s ease;

  &--on {
    border-color: rgb(var(--v-theme-primary));
  }
}

</style>
