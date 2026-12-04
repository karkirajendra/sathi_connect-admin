<script setup lang="ts">
/** Contact enquiries (`cms.manage`). Opening one marks it read; replies are emailed to the enquirer. */
const route = useRoute()
const { api, run, busy } = useAdminApi()
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/cms/enquiries', { status: null, q: '' }, [{ key: 'created_at', order: 'desc' }])

const headers = [
  { title: 'From', key: 'name', sortable: false },
  { title: 'Subject', key: 'subject', sortable: false },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Received', key: 'created_at', sortable: true },
  { title: 'Replied', key: 'replied_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) : '—'
const statusColor: Record<string, string> = { new: 'info', read: 'secondary', replied: 'success', archived: 'default' }

const current = ref<Record<string, any> | null>(null)
const reply = ref('')
const open = async (id: number) => {
  const res = await run(() => api.get(`/cms/enquiries/${id}`))
  if (res) { current.value = res.data.data; reply.value = ''; load() }
}
const sendReply = async () => {
  if (!current.value) return
  const res = await run(() => api.post(`/cms/enquiries/${current.value!.id}/reply`, { message: reply.value }), 'Reply sent.')
  if (res) { current.value = res.data.data; reply.value = ''; load() }
}
const setStatus = async (status: 'read' | 'archived') => {
  if (!current.value) return
  const res = await run(() => api.post(`/cms/enquiries/${current.value!.id}/status`, { status }), status === 'archived' ? 'Archived.' : 'Updated.')
  if (res) { current.value = res.data.data; load() }
}
const removing = ref(false)
const remove = async () => {
  if (!current.value) return
  const ok = await run(() => api.delete(`/cms/enquiries/${current.value!.id}`), 'Deleted.')
  removing.value = false
  if (ok !== undefined) { current.value = null; load() }
}
onMounted(() => { const id = Number(route.query.open); if (id) open(id) })
</script>

<template>
  <VCard>
    <PageHeader title="Contact enquiries" icon="ri-mail-open-line" color="info" :count="total" :loading="loading"
      subtitle="Messages from the website contact form. Personal details stay here and are never written to the audit log." @refresh="load" />
    <div class="filter-bar">
      <VChipGroup v-model="filters.status" mandatory selected-class="text-primary" class="py-0">
        <VChip :value="null" variant="outlined" size="small" prepend-icon="ri-list-check">All</VChip>
        <VChip value="new" variant="outlined" size="small" prepend-icon="ri-mail-unread-line">New</VChip>
        <VChip value="read" variant="outlined" size="small" prepend-icon="ri-mail-open-line">Read</VChip>
        <VChip value="replied" variant="outlined" size="small" prepend-icon="ri-reply-line">Replied</VChip>
        <VChip value="archived" variant="outlined" size="small" prepend-icon="ri-archive-line">Archived</VChip>
      </VChipGroup>
      <VTextField v-model="filters.q" class="filter-bar__search" placeholder="Search name, email or subject" prepend-inner-icon="ri-search-line" density="compact" hide-details clearable />
    </div>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy"
      :headers="headers" :items="items" :items-length="total" :loading="loading" :must-sort="true"
      @update:options="onOptions"
    >
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.name="{ item }">
        <div class="d-flex align-center gap-2">
          <span v-if="item.status === 'new'" class="unread-dot" aria-label="Unread" />
          <PersonCell :name="item.name" :sub="item.email" color="info" />
          <VChip v-if="item.is_member" size="x-small" label variant="tonal" color="primary">Member</VChip>
        </div>
      </template>
      <template #item.subject="{ item }">
        <a href="#" class="cell-link d-block" style="max-inline-size: 360px" @click.prevent="open(item.id)">
          <span class="text-truncate d-block" :class="item.status === 'new' ? 'cell-primary' : 'text-body-2'">{{ item.subject }}</span>
        </a>
      </template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.created_at="{ item }"><DateCell :value="item.created_at" /></template>
      <template #item.replied_at="{ item }"><DateCell :value="item.replied_at" /></template>
      <template #item.actions="{ item }">
        <VBtn icon variant="text" size="small" aria-label="Open enquiry" @click="open(item.id)"><VIcon icon="ri-arrow-right-s-line" /><VTooltip activator="parent">Open</VTooltip></VBtn>
      </template>
      <template #no-data><TableEmpty icon="ri-mail-check-line" title="No enquiries here" hint="New messages from the contact form will appear in this list." /></template>
    </VDataTableServer>
  </VCard>

  <VDialog :model-value="!!current" max-width="720" scrollable @update:model-value="current = null">
    <VCard v-if="current">
      <VCardItem>
        <VCardTitle class="text-wrap">{{ current.subject }}</VCardTitle>
        <VCardSubtitle>
          {{ current.name }} · <a :href="`mailto:${current.email}`">{{ current.email }}</a><template v-if="current.phone"> · {{ current.phone }}</template> · {{ fmt(current.created_at) }}
        </VCardSubtitle>
        <template #append><VChip size="small" label :color="statusColor[current.status]" class="text-capitalize">{{ current.status }}</VChip></template>
      </VCardItem>
      <VDivider />
      <VCardText>
        <p style="white-space: pre-wrap">{{ current.message }}</p>
        <VAlert v-if="current.reply_message" type="success" variant="tonal" class="mt-4" :title="`Replied ${fmt(current.replied_at)}${current.replied_by ? ' by ' + current.replied_by : ''}`">
          <p style="white-space: pre-wrap">{{ current.reply_message }}</p>
        </VAlert>
        <VTextarea v-if="current.status !== 'archived'" v-model="reply" class="mt-4" label="Reply by email" rows="4" auto-grow counter="5000" />
      </VCardText>
      <VCardActions>
        <VBtn color="error" variant="text" @click="removing = true">Delete</VBtn>
        <VBtn v-if="current.status !== 'archived'" variant="text" @click="setStatus('archived')">Archive</VBtn>
        <VSpacer />
        <VBtn variant="text" @click="current = null">Close</VBtn>
        <VBtn v-if="current.status !== 'archived'" color="primary" variant="flat" :disabled="reply.trim().length < 5" :loading="busy" @click="sendReply">Send reply</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
  <VDialog v-model="removing" max-width="420">
    <VCard title="Delete enquiry?">
      <VCardText>The enquiry and its personal details will be removed from the list.</VCardText>
      <VCardActions><VSpacer /><VBtn variant="text" @click="removing = false">Cancel</VBtn><VBtn color="error" variant="flat" :loading="busy" @click="remove">Delete</VBtn></VCardActions>
    </VCard>
  </VDialog>
</template>

<style scoped>
.unread-dot {
  flex: none;
  block-size: 8px;
  inline-size: 8px;
  border-radius: 50%;
  background: rgb(var(--v-theme-info));
}
</style>
