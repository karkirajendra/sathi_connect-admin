<script setup lang="ts">
import { toApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'

/** Website menus (`cms.manage`): header, footer and legal links. Items are saved as a whole. */
interface Item { label: string; link_type: 'page' | 'internal' | 'external'; page_id: number | null; url: string | null; new_tab: boolean }
interface Menu { location: string; name: string; is_active: boolean; items: Item[] }

const { api, busy } = useAdminApi()
const toast = useToastStore()
const menus = ref<Menu[]>([])
const pages = ref<{ title: string; value: number }[]>([])
const tab = ref('header')
const errors = ref<Record<string, string[]>>({})
const loadError = ref<ReturnType<typeof toApiError> | null>(null)

const load = async () => {
  loadError.value = null
  try {
    menus.value = (await api.get('/cms/menus')).data.data
    const rows = (await api.get('/cms/pages', { params: { per_page: 50, sort: 'title', direction: 'asc' } })).data.data as { id: number; title: string }[]
    pages.value = rows.map(p => ({ title: p.title, value: p.id }))
  }
  catch (e) { loadError.value = toApiError(e) }
}
onMounted(load)

const labels: Record<string, string> = { header: 'Header', footer: 'Footer', footer_legal: 'Footer – legal' }
const current = computed(() => menus.value.find(m => m.location === tab.value))
const add = () => current.value?.items.push({ label: '', link_type: 'internal', page_id: null, url: '/', new_tab: false })
const move = (i: number, step: number) => {
  const list = current.value?.items
  if (!list) return
  const j = i + step
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
}

const save = async () => {
  const menu = current.value
  if (!menu) return
  errors.value = {}
  busy.value = true
  try {
    const saved = (await api.put(`/cms/menus/${menu.location}`, menu)).data.data as Menu
    Object.assign(menu, saved)
    toast.success('Menu saved.')
  }
  catch (e) {
    const err = toApiError(e)
    errors.value = err.errors
    toast.error(Object.values(err.errors)[0]?.[0] ?? err.message)
  }
  finally { busy.value = false }
}
const err = (i: number, k: string) => errors.value[`items.${i}.${k}`]
</script>

<template>
  <VCard>
    <PageHeader title="Menus" icon="ri-menu-2-line" subtitle="Links in the website header and footer. Empty menus fall back to the built-in links." />
    <ErrorState :error="loadError" @retry="load" />
    <VTabs v-model="tab" class="px-4">
      <VTab v-for="m in menus" :key="m.location" :value="m.location">{{ labels[m.location] ?? m.location }}</VTab>
    </VTabs>
    <VDivider />
    <VCardText v-if="current">
      <VRow class="mb-2">
        <VCol cols="12" md="6"><VTextField v-model="current.name" label="Menu name (internal)" :error-messages="errors.name" /></VCol>
        <VCol cols="12" md="6"><VSwitch v-model="current.is_active" label="Active" color="primary" inset /></VCol>
      </VRow>
      <TableEmpty v-if="!current.items.length" icon="ri-links-line" title="No links yet" hint="The website shows its built-in links here until you add some." />
      <VCard v-for="(item, i) in current.items" :key="i" variant="outlined" class="mb-3">
        <VCardText>
          <VRow dense align="center">
            <VCol cols="12" md="3"><VTextField v-model="item.label" label="Label" density="compact" :error-messages="err(i, 'label')" /></VCol>
            <VCol cols="12" md="2">
              <VSelect v-model="item.link_type" :items="[{ title: 'Page', value: 'page' }, { title: 'Site path', value: 'internal' }, { title: 'External', value: 'external' }]" label="Type" density="compact" />
            </VCol>
            <VCol cols="12" md="4">
              <VSelect v-if="item.link_type === 'page'" v-model="item.page_id" :items="pages" label="Page" density="compact" :error-messages="err(i, 'page_id')" />
              <VTextField v-else v-model="item.url" :label="item.link_type === 'external' ? 'https://…' : '/path'" density="compact" :error-messages="err(i, 'url')" />
            </VCol>
            <VCol cols="6" md="1"><VCheckbox v-model="item.new_tab" label="New tab" density="compact" hide-details /></VCol>
            <VCol cols="6" md="2" class="d-flex justify-end">
              <VBtn icon="ri-arrow-up-line" size="small" variant="text" :disabled="i === 0" aria-label="Move up" @click="move(i, -1)" />
              <VBtn icon="ri-arrow-down-line" size="small" variant="text" :disabled="i === current.items.length - 1" aria-label="Move down" @click="move(i, 1)" />
              <VBtn icon="ri-delete-bin-line" size="small" variant="text" color="error" aria-label="Remove" @click="current.items.splice(i, 1)" />
            </VCol>
          </VRow>
        </VCardText>
      </VCard>
      <div class="d-flex gap-3">
        <VBtn variant="tonal" prepend-icon="ri-add-line" :disabled="current.items.length >= 20" @click="add">Add link</VBtn>
        <VSpacer />
        <VBtn color="primary" :loading="busy" @click="save">Save menu</VBtn>
      </div>
    </VCardText>
    <VCardText v-else-if="!loadError" aria-busy="true">
      <VSkeletonLoader type="list-item-two-line@3, actions" />
    </VCardText>
  </VCard>
</template>
