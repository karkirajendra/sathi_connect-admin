<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { api } from '@/services/api'

/**
 * Staff notification bell (own notifications only, e.g. new identity
 * submissions). Polls every 60 s; the payload carries ids, never personal data.
 */
interface StaffNotification { id: string; type: string; payload: Record<string, any>; read_at: string | null; created_at: string }

const router = useRouter()
const items = ref<StaffNotification[]>([])
const unread = ref(0)
const open = ref(false)

const load = async () => {
  try {
    const res = (await api.get('/notifications', { params: { per_page: 10 } })).data
    items.value = res.data
    unread.value = res.meta?.unread_count ?? 0
  }
  catch { /* bell is best-effort; pages show their own errors */ }
}
onMounted(load)
useIntervalFn(load, 60_000)

const title = (n: StaffNotification) => n.type === 'identity.submitted'
  ? `@${n.payload.username} submitted identity documents`
  : n.type.replace(/[._]/g, ' ')

const openItem = async (n: StaffNotification) => {
  if (!n.read_at) {
    await api.post(`/notifications/${n.id}/read`).catch(() => undefined)
    n.read_at = new Date().toISOString()
    unread.value = Math.max(0, unread.value - 1)
  }
  open.value = false
  if (n.type === 'identity.submitted' && n.payload.verification_id)
    router.push({ name: 'identity-verification', params: { id: n.payload.verification_id } })
}

const readAll = async () => {
  await api.post('/notifications/read-all').catch(() => undefined)
  await load()
}
const ago = (d: string) => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' })
</script>

<template>
  <VMenu v-model="open" location="bottom end" :close-on-content-click="false" max-width="400">
    <template #activator="{ props }">
      <IconBtn v-bind="props" aria-label="Notifications" @click="load">
        <VBadge
          class="notification-count"
          :model-value="unread > 0"
          :content="unread > 99 ? '99+' : unread"
          color="error"
          offset-x="2"
          offset-y="2"
        >
          <VIcon icon="ri-notification-3-line" />
        </VBadge>
      </IconBtn>
    </template>
    <VCard min-width="360" class="overflow-hidden">
      <div class="d-flex align-center justify-space-between px-4 py-3 border-b">
        <div class="d-flex align-center gap-2">
          <span class="text-subtitle-1 font-weight-bold">Notifications</span>
          <VChip v-if="unread" size="x-small" color="primary" variant="tonal" class="tabular-nums">{{ unread }} new</VChip>
        </div>
        <VBtn v-if="unread" size="small" variant="text" @click="readAll">Mark all read</VBtn>
      </div>
      <VList v-if="items.length" density="comfortable" lines="two" max-height="420" class="overflow-y-auto py-1">
        <VListItem
          v-for="n in items"
          :key="n.id"
          :class="{ 'notification-unread': !n.read_at }"
          class="py-2"
          @click="openItem(n)"
        >
          <template #prepend>
            <VAvatar size="36" :color="!n.read_at ? 'primary' : 'default'" variant="tonal" rounded="lg">
              <VIcon :icon="n.type.startsWith('identity.') ? 'ri-id-card-line' : 'ri-notification-3-line'" size="18" />
            </VAvatar>
          </template>
          <VListItemTitle class="text-body-2 font-weight-medium text-wrap">{{ title(n) }}</VListItemTitle>
          <VListItemSubtitle class="text-caption mt-1">{{ ago(n.created_at) }}</VListItemSubtitle>
          <template v-if="!n.read_at" #append>
            <span class="unread-dot" />
          </template>
        </VListItem>
      </VList>
      <div v-else class="pa-8 text-center text-medium-emphasis">
        <VIcon icon="ri-notification-off-line" size="28" class="mb-2 opacity-60" />
        <div class="text-body-2">You're all caught up.</div>
      </div>
    </VCard>
  </VMenu>
</template>

<style scoped lang="scss">
.notification-unread {
  background: rgba(var(--v-theme-primary), 0.05);
}

.unread-dot {
  inline-size: 8px;
  block-size: 8px;
  border-radius: 999px;
  background: rgb(var(--v-theme-primary));
}

:deep(.notification-count .v-badge__badge) {
  min-inline-size: 1.25rem;
  padding-inline: 0.3rem;
  font-size: 0.7rem;
  line-height: 1rem;
  letter-spacing: 0.01em;
}
</style>
