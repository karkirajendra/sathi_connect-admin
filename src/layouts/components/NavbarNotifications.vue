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
  <VMenu v-model="open" location="bottom end" :close-on-content-click="false" max-width="380">
    <template #activator="{ props }">
      <IconBtn v-bind="props" aria-label="Notifications" @click="load">
        <VBadge :model-value="unread > 0" :content="unread > 99 ? '99+' : unread" color="error" offset-x="2" offset-y="2">
          <VIcon icon="ri-notification-3-line" />
        </VBadge>
      </IconBtn>
    </template>
    <VCard min-width="340">
      <VCardItem title="Notifications">
        <template #append><VBtn v-if="unread" size="small" variant="text" @click="readAll">Mark all read</VBtn></template>
      </VCardItem>
      <VDivider />
      <VList v-if="items.length" density="compact" lines="two" max-height="420" class="overflow-y-auto">
        <VListItem v-for="n in items" :key="n.id" :title="title(n)" :subtitle="ago(n.created_at)" :class="{ 'bg-light-primary': !n.read_at }" @click="openItem(n)">
          <template #prepend><VIcon :icon="n.type.startsWith('identity.') ? 'ri-id-card-line' : 'ri-notification-3-line'" color="primary" /></template>
        </VListItem>
      </VList>
      <VCardText v-else class="text-medium-emphasis">You're all caught up.</VCardText>
    </VCard>
  </VMenu>
</template>
