<script setup lang="ts">
import { copyText } from '@/utils/clipboard'
import { useToastStore } from '@/store/toast'
/** Media library (`cms.manage`): images re-encoded on upload; copy a URL or insert from the editor. */
const { api, run, busy } = useAdminApi()
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/cms/media', { q: '' }, [{ key: 'created_at', order: 'desc' }])

const headers = [
  { title: '', key: 'preview', sortable: false },
  { title: 'Title', key: 'title', sortable: true },
  { title: 'Size', key: 'size_bytes', sortable: true },
  { title: 'Dimensions', key: 'dimensions', sortable: false },
  { title: 'Gallery', key: 'in_gallery', sortable: false },
  { title: 'Uploaded', key: 'created_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const kb = (n: number) => n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`

const upload = ref<File | null>(null)
const uploadTitle = ref('')
const uploadAlt = ref('')
const doUpload = async () => {
  if (!upload.value) return
  const body = new FormData()
  body.append('file', upload.value)
  if (uploadTitle.value) body.append('title', uploadTitle.value)
  if (uploadAlt.value) body.append('alt_text', uploadAlt.value)
  const res = await run(() => api.post('/cms/media', body), 'Image uploaded.')
  if (res) { upload.value = null; uploadTitle.value = ''; uploadAlt.value = ''; load() }
}

const edit = ref<Record<string, any> | null>(null)
const saveEdit = async () => {
  if (!edit.value) return
  const res = await run(() => api.put(`/cms/media/${edit.value!.id}`, {
    title: edit.value!.title,
    alt_text: edit.value!.alt_text,
    in_gallery: !!edit.value!.in_gallery,
    gallery_position: Number(edit.value!.gallery_position ?? 0),
  }), 'Saved.')
  if (res) { edit.value = null; load() }
}
// One-click "show in public gallery" from the list.
const toggleGallery = async (item: Record<string, any>) => {
  const next = !item.in_gallery
  const res = await run(() => api.put(`/cms/media/${item.id}`, { title: item.title, alt_text: item.alt_text, in_gallery: next }), next ? 'Shown in the public gallery.' : 'Removed from the public gallery.')
  if (res) item.in_gallery = next
}
const removing = ref<Record<string, any> | null>(null)
const remove = async () => {
  if (!removing.value) return
  const ok = await run(() => api.delete(`/cms/media/${removing.value!.id}`), 'Deleted.')
  removing.value = null
  if (ok !== undefined) load()
}
const copy = async (url: string) => {
  await copyText(new URL(url, window.location.origin).pathname)
  useToastStore().success('Path copied.')
}
</script>

<template>
  <VCard>
    <PageHeader title="Media library" icon="ri-image-2-line" color="info" :count="total" :loading="loading"
      subtitle="Images are resized (max 2400 px) and converted to WebP. Location data is removed." @refresh="load" />
    <VCardText class="upload-strip">
      <VRow dense align="center">
        <VCol cols="12" md="4"><VFileInput v-model="upload" label="Image (JPG, PNG, WebP · max 8 MB)" accept="image/jpeg,image/png,image/webp" prepend-icon="ri-upload-2-line" density="compact" hide-details /></VCol>
        <VCol cols="12" md="3"><VTextField v-model="uploadTitle" label="Title (optional)" density="compact" hide-details /></VCol>
        <VCol cols="12" md="3"><VTextField v-model="uploadAlt" label="Alt text (accessibility)" density="compact" hide-details /></VCol>
        <VCol cols="12" md="2"><VBtn block :disabled="!upload" :loading="busy" @click="doUpload">Upload</VBtn></VCol>
      </VRow>
    </VCardText>
    <div class="filter-bar"><VTextField v-model="filters.q" class="filter-bar__search" placeholder="Search title or alt text" prepend-inner-icon="ri-search-line" density="compact" hide-details clearable /></div>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer
      v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy"
      :headers="headers" :items="items" :items-length="total" :loading="loading" :must-sort="true"
      @update:options="onOptions"
    >
      <template #loading>
        <VSkeletonLoader type="table-row@6" />
      </template>
      <template #item.preview="{ item }"><VAvatar rounded="lg" size="56" class="my-2"><VImg :src="item.url" cover /></VAvatar></template>
      <template #item.title="{ item }">
        <div class="cell-primary">{{ item.title }}</div>
        <div class="cell-secondary" :class="{ 'text-warning': !item.alt_text }">
          <VIcon :icon="item.alt_text ? 'ri-text' : 'ri-error-warning-line'" size="12" class="me-1" />{{ item.alt_text || 'Missing alt text' }}
        </div>
      </template>
      <template #item.size_bytes="{ item }"><span class="tabular-nums">{{ kb(item.size_bytes) }}</span></template>
      <template #item.dimensions="{ item }"><span class="tabular-nums text-medium-emphasis">{{ item.width }} × {{ item.height }}</span></template>
      <template #item.in_gallery="{ item }">
        <VSwitch :model-value="!!item.in_gallery" color="primary" density="compact" hide-details inset :aria-label="`Show ${item.title} in the public gallery`" @update:model-value="toggleGallery(item)" />
      </template>
      <template #item.created_at="{ item }"><DateCell :value="item.created_at" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <VBtn icon size="small" variant="text" aria-label="Copy link" @click="copy(item.url)"><VIcon icon="ri-links-line" /><VTooltip activator="parent">Copy link</VTooltip></VBtn>
          <VBtn icon size="small" variant="text" aria-label="Edit" @click="edit = { ...item }"><VIcon icon="ri-edit-line" /><VTooltip activator="parent">Edit details</VTooltip></VBtn>
          <VBtn icon size="small" variant="text" color="error" aria-label="Delete" @click="removing = item"><VIcon icon="ri-delete-bin-line" /><VTooltip activator="parent">Delete</VTooltip></VBtn>
        </div>
      </template>
      <template #no-data><TableEmpty icon="ri-image-add-line" title="No images yet" hint="Upload a photo above to use it in pages, posts and the gallery." /></template>
    </VDataTableServer>
  </VCard>

  <VDialog :model-value="!!edit" max-width="480" @update:model-value="edit = null">
    <VCard v-if="edit" title="Edit image details">
      <VCardText class="d-flex flex-column gap-4">
        <VImg :src="edit.url" max-height="200" />
        <VTextField v-model="edit.title" label="Title" />
        <VTextField v-model="edit.alt_text" label="Alt text" hint="Describe the image for screen readers." persistent-hint />
        <VSwitch v-model="edit.in_gallery" color="primary" label="Show in public gallery (/gallery)" hide-details inset />
        <VTextField v-if="edit.in_gallery" v-model.number="edit.gallery_position" type="number" min="0" label="Gallery order (lower first)" />
      </VCardText>
      <VCardActions><VSpacer /><VBtn variant="text" @click="edit = null">Cancel</VBtn><VBtn color="primary" variant="flat" :loading="busy" @click="saveEdit">Save</VBtn></VCardActions>
    </VCard>
  </VDialog>
  <VDialog :model-value="!!removing" max-width="440" @update:model-value="removing = null">
    <VCard title="Delete image?">
      <VCardText>Pages or posts that embed this image will show it as missing.</VCardText>
      <VCardActions><VSpacer /><VBtn variant="text" @click="removing = null">Cancel</VBtn><VBtn color="error" variant="flat" :loading="busy" @click="remove">Delete</VBtn></VCardActions>
    </VCard>
  </VDialog>
</template>
