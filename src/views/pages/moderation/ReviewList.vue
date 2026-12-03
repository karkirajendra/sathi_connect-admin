<script setup lang="ts">
const { api, run, busy } = useAdminApi()
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/reviews', { status: null }, [{ key: 'id', order: 'desc' }])
onMounted(load)
const target = ref<Record<string, any> | null>(null)

const headers = [
  { title: 'Rating', key: 'rating', sortable: true }, { title: 'Comment', key: 'comment', sortable: false },
  { title: 'Reviewer → reviewee', key: 'people', sortable: false }, { title: 'Status', key: 'status', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const toggle = async (reason: string) => {
  const action = target.value!.status === 'visible' ? 'hide' : 'restore'
  if (await run(() => api.post(`/reviews/${target.value!.id}/${action}`, { reason }), action === 'hide' ? 'Review hidden.' : 'Review restored.')) { target.value = null; await load() }
}
</script>

<template>
  <VCard title="Reviews" subtitle="Participant feedback: never a safety or trust rating.">
    <VCardText><VSelect v-model="filters.status" :items="[{ title: 'All', value: null }, 'visible', 'hidden']" label="Status" style="max-inline-size: 200px" /></VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" no-data-text="No reviews." @update:options="onOptions">
      <template #item.rating="{ item }"><VRating :model-value="item.rating" readonly density="compact" size="small" /></template>
      <template #item.comment="{ item }">{{ item.comment ?? '—' }}</template>
      <template #item.people="{ item }">#{{ item.reviewer_user_id }} → <RouterLink :to="{ name: 'user', params: { id: item.reviewee_user_id } }">#{{ item.reviewee_user_id }}</RouterLink></template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.actions="{ item }"><VBtn size="small" variant="text" :color="item.status === 'visible' ? 'warning' : 'success'" @click="target = item">{{ item.status === 'visible' ? 'Hide' : 'Restore' }}</VBtn></template>
    </VDataTableServer>
    <ReasonDialog :model-value="target !== null" :title="target?.status === 'visible' ? 'Hide review' : 'Restore review'" :confirm-text="target?.status === 'visible' ? 'Hide' : 'Restore'" color="warning" :loading="busy" @update:model-value="v => !v && (target = null)" @confirm="toggle" />
  </VCard>
</template>
