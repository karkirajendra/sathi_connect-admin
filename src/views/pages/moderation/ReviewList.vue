<script setup lang="ts">
const { api, run, busy } = useAdminApi()
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/reviews', { status: null }, [{ key: 'id', order: 'desc' }])
onMounted(load)
const target = ref<Record<string, any> | null>(null)

const headers = [
  { title: 'Rating', key: 'rating', sortable: true },
  { title: 'Review', key: 'comment', sortable: false },
  { title: 'From', key: 'reviewer', sortable: false },
  { title: 'About', key: 'reviewee', sortable: false },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Written', key: 'created_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const toggle = async (reason: string) => {
  const action = target.value!.status === 'visible' ? 'hide' : 'restore'
  if (await run(() => api.post(`/reviews/${target.value!.id}/${action}`, { reason }), action === 'hide' ? 'Review hidden.' : 'Review restored.')) { target.value = null; await load() }
}
</script>

<template>
  <VCard>
    <PageHeader title="Reviews" icon="ri-star-smile-line" color="warning" :count="total" :loading="loading"
      subtitle="Feedback between people who went on the same plan. It is never a safety or trust rating." @refresh="load" />

    <div class="filter-bar">
      <VChipGroup v-model="filters.status" mandatory selected-class="text-primary" class="py-0">
        <VChip :value="null" variant="outlined" size="small" prepend-icon="ri-list-check">All</VChip>
        <VChip value="visible" variant="outlined" size="small" prepend-icon="ri-eye-line">Visible</VChip>
        <VChip value="hidden" variant="outlined" size="small" prepend-icon="ri-eye-off-line">Hidden</VChip>
      </VChipGroup>
    </div>

    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" @update:options="onOptions">
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.rating="{ item }">
        <div class="d-flex align-center gap-1 text-no-wrap">
          <VIcon icon="ri-star-fill" size="16" :color="item.rating >= 4 ? 'warning' : item.rating <= 2 ? 'error' : 'secondary'" />
          <span class="font-weight-bold tabular-nums">{{ item.rating }}</span><span class="text-disabled">/5</span>
        </div>
      </template>
      <template #item.comment="{ item }">
        <div style="max-inline-size: 340px" class="py-2">
          <div class="text-body-2" :class="{ 'text-disabled font-italic': !item.comment }" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">
            {{ item.comment ?? 'No comment' }}
          </div>
          <div v-if="item.activity_title" class="cell-secondary text-truncate mt-1"><VIcon icon="ri-map-pin-user-line" size="12" class="me-1" />{{ item.activity_title }}</div>
        </div>
      </template>
      <template #item.reviewer="{ item }">
        <PersonCell :name="item.reviewer?.name ?? `#${item.reviewer_user_id}`" :sub="item.reviewer ? `@${item.reviewer.username}` : null" :avatar="item.reviewer?.avatar_url" :size="30"
          :to="{ name: 'user', params: { id: item.reviewer_user_id } }" />
      </template>
      <template #item.reviewee="{ item }">
        <PersonCell :name="item.reviewee?.name ?? `#${item.reviewee_user_id}`" :sub="item.reviewee ? `@${item.reviewee.username}` : null" :avatar="item.reviewee?.avatar_url" :size="30"
          :to="{ name: 'user', params: { id: item.reviewee_user_id } }" />
      </template>
      <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
      <template #item.created_at="{ item }"><DateCell :value="item.created_at" /></template>
      <template #item.actions="{ item }">
        <VBtn icon variant="text" size="small" :color="item.status === 'visible' ? 'warning' : 'success'" :aria-label="item.status === 'visible' ? 'Hide review' : 'Restore review'" @click="target = item">
          <VIcon :icon="item.status === 'visible' ? 'ri-eye-off-line' : 'ri-eye-line'" />
          <VTooltip activator="parent">{{ item.status === 'visible' ? 'Hide review' : 'Restore review' }}</VTooltip>
        </VBtn>
      </template>
      <template #no-data><TableEmpty icon="ri-star-smile-line" title="No reviews here" hint="Reviews appear after members complete a plan together." /></template>
    </VDataTableServer>
    <ReasonDialog :model-value="target !== null" :title="target?.status === 'visible' ? 'Hide this review?' : 'Restore this review?'" :confirm-text="target?.status === 'visible' ? 'Hide' : 'Restore'" color="warning" :loading="busy" @update:model-value="v => !v && (target = null)" @confirm="toggle" />
  </VCard>
</template>
