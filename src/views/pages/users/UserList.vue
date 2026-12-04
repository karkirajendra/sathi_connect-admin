<script setup lang="ts">
import { useAuthStore } from '@/store/auth'
import MemberFormDialog from '@/components/users/MemberFormDialog.vue'
import ViewAsMemberDialog from '@/components/users/ViewAsMemberDialog.vue'

const auth = useAuthStore()
const router = useRouter()
const addOpen = ref(false)
const loginAs = ref<{ id: number; name: string } | null>(null)
const loginAsOpen = computed({ get: () => loginAs.value !== null, set: v => { if (!v) loginAs.value = null } })
const { items, total, meta, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/users', { q: '', active: null, verified: null, identity: null }, [{ key: 'id', order: 'desc' }])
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
const tz = 'Asia/Kathmandu'
const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-GB', { timeZone: tz, dateStyle: 'medium' }) : '—'
const ago = (iso: string | null) => {
  if (!iso) return 'Never'
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 30 * 86400) return `${Math.floor(s / 86400)} d ago`
  return fmtDate(iso)
}
const initials = (n?: string) => (n ?? '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

type Card = { key: string; label: string; icon: string; color: string; apply?: () => void; active?: () => boolean }
const resetFilters = () => { filters.active = null; filters.identity = null; filters.verified = null }
const cards: Card[] = [
  { key: 'total', label: 'All members', icon: 'ri-group-line', color: 'primary', apply: resetFilters, active: () => filters.active === null && filters.identity === null },
  { key: 'active', label: 'Active', icon: 'ri-user-follow-line', color: 'success', apply: () => { resetFilters(); filters.active = 1 }, active: () => filters.active === 1 },
  { key: 'suspended', label: 'Suspended', icon: 'ri-forbid-line', color: 'error', apply: () => { resetFilters(); filters.active = 0 }, active: () => filters.active === 0 },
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
      <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
        <div>
          <div class="d-flex align-center gap-2">
            <h5 class="text-h6 font-weight-bold">Members</h5>
            <VChip size="x-small" color="primary" variant="tonal" class="tabular-nums font-weight-semibold">{{ total }}</VChip>
          </div>
          <div class="text-caption text-medium-emphasis">Public member accounts. Credentials and MFA secrets are never shown.</div>
        </div>
        <div class="d-flex gap-2">
          <VBtn size="small" variant="tonal" prepend-icon="ri-refresh-line" :loading="loading" @click="load">Refresh</VBtn>
          <VBtn v-if="auth.can('users.manage')" size="small" color="primary" prepend-icon="ri-user-add-line" @click="addOpen = true">Add member</VBtn>
        </div>
      </div>

      <VCardText class="d-flex flex-wrap align-center gap-3 py-4">
        <VTextField v-model="filters.q" prepend-inner-icon="ri-search-line" label="Search username, email or name" density="compact" clearable style="min-inline-size: 260px; max-inline-size: 340px" />
        <VSelect v-model="filters.active" :items="[{ title: 'Any status', value: null }, { title: 'Active', value: 1 }, { title: 'Suspended', value: 0 }]" label="Status" density="compact" style="max-inline-size: 170px" />
        <VSelect v-model="filters.identity" :items="[{ title: 'Any', value: null }, { title: 'Verified', value: 'verified' }, { title: 'Waiting review', value: 'pending' }, { title: 'Not verified', value: 'unverified' }]" label="Identity" density="compact" style="max-inline-size: 180px" />
        <VSelect v-model="filters.verified" :items="[{ title: 'Any', value: null }, { title: 'Verified', value: 1 }, { title: 'Unverified', value: 0 }]" label="Email" density="compact" style="max-inline-size: 160px" />
      </VCardText>

      <ErrorState :error="error" @retry="load" />
      <VDataTableServer
        v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total"
        :loading="loading" no-data-text="No members match these filters." hover @update:options="onOptions"
      >
        <template #item.username="{ item }">
          <RouterLink :to="{ name: 'user', params: { id: item.id } }" class="d-flex align-center gap-3 py-2 text-high-emphasis member-link">
            <VAvatar size="38" color="primary" variant="tonal">
              <VImg v-if="item.avatar_url" :src="item.avatar_url" :alt="item.full_name" cover />
              <span v-else class="text-caption font-weight-bold">{{ initials(item.full_name) }}</span>
            </VAvatar>
            <div>
              <div class="font-weight-semibold">{{ item.full_name }}</div>
              <div class="text-caption text-medium-emphasis">@{{ item.username }}</div>
            </div>
          </RouterLink>
        </template>
        <template #item.email="{ item }">
          <div class="d-flex align-center gap-1">
            <span class="text-body-2">{{ item.email }}</span>
            <VIcon v-if="item.email_verified" icon="ri-checkbox-circle-fill" size="16" color="success" title="Email verified" />
          </div>
        </template>
        <template #item.area="{ item }"><span class="text-body-2">{{ item.area ?? '—' }}</span></template>
        <template #item.is_active="{ item }"><StatusChip :status="item.closed ? 'closed' : (item.is_active ? 'active' : 'suspended')" /></template>
        <template #item.identity_verified_at="{ item }">
          <VChip v-if="item.identity_verified_at" size="x-small" color="success" variant="tonal" prepend-icon="ri-shield-check-line">Verified</VChip>
          <VChip v-else-if="item.identity_pending" size="x-small" color="warning" variant="tonal" prepend-icon="ri-time-line">Waiting</VChip>
          <span v-else class="text-caption text-medium-emphasis">Not verified</span>
        </template>
        <template #item.created_at="{ item }"><span class="text-body-2">{{ fmtDate(item.created_at) }}</span></template>
        <template #item.last_login_at="{ item }"><span class="text-body-2">{{ ago(item.last_login_at) }}</span></template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end align-center gap-1">
            <VBtn
              v-if="auth.can('users.impersonate') && item.is_active && !item.closed" size="small" variant="text" color="info" icon="ri-login-box-line"
              :aria-label="`Login as ${item.full_name}`" @click="loginAs = { id: item.id, name: item.full_name }"
            >
              <VIcon icon="ri-login-box-line" />
              <VTooltip activator="parent" location="top">Login as member</VTooltip>
            </VBtn>
            <VBtn size="small" variant="tonal" append-icon="ri-arrow-right-s-line" :to="{ name: 'user', params: { id: item.id } }">View</VBtn>
          </div>
        </template>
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

.member-link {
  text-decoration: none;

  &:hover .font-weight-semibold {
    color: rgb(var(--v-theme-primary));
  }
}
</style>
