<script setup lang="ts">
import { api } from '@/services/api'

/** Pick (or upload) a media-library image. Used by the rich-text editor. */
interface MediaItem { id: number; title: string; alt_text: string | null; url: string; width: number | null; height: number | null }
const open = defineModel<boolean>({ default: false })
const emit = defineEmits<{ select: [media: MediaItem] }>()
const { run, busy } = useAdminApi()

const items = ref<MediaItem[]>([])
const q = ref('')
const loading = ref(false)

const load = async () => {
  loading.value = true
  try { items.value = (await api.get('/cms/media', { params: { q: q.value || undefined, per_page: 48 } })).data.data }
  catch { items.value = [] }
  finally { loading.value = false }
}
watch(open, o => { if (o) load() })
watchDebounced(q, load, { debounce: 300 })

const upload = async (files: File | File[] | null) => {
  const file = Array.isArray(files) ? files[0] : files
  if (!file) return
  const body = new FormData()
  body.append('file', file)
  const res = await run(() => api.post('/cms/media', body), 'Image uploaded.')
  if (res) emit('select', res.data.data)
}
</script>

<template>
  <VDialog v-model="open" max-width="900">
    <VCard title="Media library">
      <VCardText class="d-flex flex-wrap gap-3 align-center">
        <VTextField v-model="q" label="Search" prepend-inner-icon="ri-search-line" density="compact" hide-details clearable style="max-inline-size: 280px" />
        <VSpacer />
        <VFileInput label="Upload image" accept="image/jpeg,image/png,image/webp" density="compact" hide-details prepend-icon="ri-upload-2-line" :loading="busy" style="max-inline-size: 280px" @update:model-value="upload" />
      </VCardText>
      <VCardText>
        <VRow v-if="loading && !items.length" dense aria-busy="true">
          <VCol v-for="n in 8" :key="n" cols="6" sm="4" md="3"><VSkeletonLoader type="image, text" class="rounded border" /></VCol>
        </VRow>
        <VProgressLinear v-else-if="loading" indeterminate class="mb-3" />
        <div v-if="!loading && !items.length" class="text-medium-emphasis text-center py-8">No images yet — upload one above.</div>
        <VRow dense>
          <VCol v-for="m in items" :key="m.id" cols="6" sm="4" md="3">
            <VCard variant="outlined" class="cursor-pointer" @click="emit('select', m)">
              <VImg :src="m.url" aspect-ratio="1.5" cover />
              <VCardText class="text-caption text-truncate py-2">{{ m.title }}</VCardText>
            </VCard>
          </VCol>
        </VRow>
      </VCardText>
      <VCardActions><VSpacer /><VBtn @click="open = false">Close</VBtn></VCardActions>
    </VCard>
  </VDialog>
</template>
