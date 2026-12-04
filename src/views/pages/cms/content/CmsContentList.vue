<script setup lang="ts">
import { toApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'
import { type Field, MODULES, isoToPicker, pickerToIso } from './modules'

/** Generic list + editor for every CMS module (`cms.manage`); route /cms/:module. */
const route = useRoute()
const def = computed(() => MODULES[String(route.params.module)] ?? MODULES.pages)
const { api, run, busy } = useAdminApi()
const toast = useToastStore()

const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged(
  () => `/cms/${def.value.key}`,
  { q: '', is_active: null, type: null, scope: null, audience: null },
  [def.value.defaultSort],
)
watch(() => def.value.key, () => {
  Object.assign(filters, { q: '', is_active: null, type: null, scope: null, audience: null })
  sortBy.value = [def.value.defaultSort]
  page.value = 1
  load()
})

const headers = computed(() => [
  ...def.value.columns.map(c => ({ title: c.title, key: c.key, sortable: !!c.sortable })),
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
])

const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) : '—'

// ---- Editor ----------------------------------------------------------
const dialog = ref(false)
const editing = ref<Record<string, any> | null>(null)
const form = ref<Record<string, any>>({})
const tab = ref<'content' | 'settings' | 'seo'>('content')
const image = ref<File | null>(null)
const removeImage = ref(false)
const fieldErrors = ref<Record<string, string[]>>({})
const categories = ref<Record<string, { title: string; value: number }[]>>({})

const tabs = computed(() => (['content', 'settings', 'seo'] as const).filter(t => def.value.fields.some(f => (f.tab ?? 'content') === t)))
const fieldsFor = (t: string) => def.value.fields.filter(f => (f.tab ?? 'content') === t)

const loadCategories = async (scope: 'blog' | 'faq') => {
  if (categories.value[scope]) return
  try {
    const rows = (await api.get('/cms/categories', { params: { scope, per_page: 50, sort: 'position', direction: 'asc' } })).data.data as { id: number; name: string }[]
    categories.value[scope] = rows.map(r => ({ title: r.name, value: r.id }))
  }
  catch { categories.value[scope] = [] }
}

const openEditor = (item: Record<string, any> | null) => {
  editing.value = item
  fieldErrors.value = {}
  image.value = null
  removeImage.value = false
  tab.value = 'content'
  const values: Record<string, any> = { ...def.value.defaults }
  for (const f of def.value.fields) {
    if (item && f.key in item) values[f.key] = item[f.key]
    if (f.type === 'datetime') values[f.key] = isoToPicker(values[f.key])
    if (f.type === 'category' && f.scope) loadCategories(f.scope)
  }
  if (item?.slug !== undefined) values.slug = item.slug
  form.value = values
  dialog.value = true
}

const payload = (): FormData => {
  const body = new FormData()
  for (const f of def.value.fields) {
    let v = form.value[f.key]
    if (f.type === 'datetime') v = pickerToIso(v)
    if (f.type === 'switch') v = v ? '1' : '0'
    if (v === null || v === undefined) v = ''
    body.append(f.key, String(v))
  }
  if (def.value.image) {
    if (image.value) body.append('image', image.value)
    if (removeImage.value) body.append('remove_image', '1')
  }
  return body
}

const save = async () => {
  fieldErrors.value = {}
  busy.value = true
  try {
    const url = editing.value ? `/cms/${def.value.key}/${editing.value.id}` : `/cms/${def.value.key}`
    await api.post(url, payload())
    toast.success(`${def.value.singular[0].toUpperCase()}${def.value.singular.slice(1)} saved.`)
    dialog.value = false
    load()
  }
  catch (e) {
    const err = toApiError(e)
    fieldErrors.value = err.errors
    const firstKey = Object.keys(err.errors)[0]
    const field = def.value.fields.find(f => f.key === firstKey)
    if (field) tab.value = field.tab ?? 'content'
    toast.error(Object.values(err.errors)[0]?.[0] ?? err.message)
  }
  finally { busy.value = false }
}

const confirmDelete = ref<Record<string, any> | null>(null)
const destroy = async () => {
  const item = confirmDelete.value
  if (!item) return
  const ok = await run(() => api.delete(`/cms/${def.value.key}/${item.id}`), 'Deleted.')
  confirmDelete.value = null
  if (ok !== undefined) load()
}

const quickToggle = async (item: Record<string, any>) => {
  const body = new FormData()
  const values = { ...item, is_active: !item.is_active }
  for (const f of def.value.fields) {
    let v = values[f.key]
    if (f.type === 'switch') v = v ? '1' : '0'
    body.append(f.key, v === null || v === undefined ? '' : String(v))
  }
  const res = await run(() => api.post(`/cms/${def.value.key}/${item.id}`, body), values.is_active ? 'Activated.' : 'Deactivated.')
  if (res) load()
}

const err = (k: string) => fieldErrors.value[k]
const label = (f: Field) => f.label + (f.required ? ' *' : '')
const portalOrigin = computed(() => window.location.origin.replace('://portal.', '://'))
const titleOf = (item: Record<string, any>) => item.title ?? item.name ?? item.question ?? `#${item.id}`
</script>

<template>
  <VCard>
    <PageHeader :title="def.title" :icon="def.icon" :subtitle="def.subtitle" :count="total" :loading="loading" @refresh="load">
      <template #actions><VBtn prepend-icon="ri-add-line" @click="openEditor(null)">New {{ def.singular }}</VBtn></template>
    </PageHeader>
    <div class="filter-bar">
      <VTextField v-model="filters.q" class="filter-bar__search" placeholder="Search" prepend-inner-icon="ri-search-line" density="compact" hide-details clearable />
      <VSelect
        v-for="f in def.filters ?? []" :key="f.key" v-model="filters[f.key]" :items="f.options" :label="f.label"
        density="compact" hide-details style="min-inline-size: 170px"
      />
      <VSelect v-model="filters.is_active" :items="[{ title: 'Any status', value: null }, { title: 'Active', value: '1' }, { title: 'Inactive', value: '0' }]" density="compact" hide-details style="min-inline-size: 150px" />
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
      <template v-for="c in def.columns" :key="c.key" #[`item.${c.key}`]="{ item }">
        <template v-if="c.kind === 'image'">
          <VAvatar rounded="lg" size="48" class="my-2" color="surface-variant"><VImg v-if="item.image_url" :src="item.image_url" cover /><VIcon v-else icon="ri-image-line" /></VAvatar>
        </template>
        <template v-else-if="c.kind === 'bool'">
          <VSwitch v-if="c.key === 'is_active'" :model-value="item.is_active" density="compact" hide-details color="success" inset @update:model-value="quickToggle(item)" />
          <VIcon v-else :icon="item[c.key] ? 'ri-checkbox-circle-fill' : 'ri-subtract-line'" :color="item[c.key] ? 'success' : undefined" />
        </template>
        <template v-else-if="c.kind === 'date'"><DateCell :value="item[c.key]" mode="date" /></template>
        <template v-else-if="c.kind === 'chip'"><VChip size="small" label variant="tonal" class="text-capitalize">{{ String(item[c.key] ?? '').replace(/_/g, ' ') }}</VChip></template>
        <template v-else-if="c.kind === 'category'">{{ item.category?.name ?? '—' }}</template>
        <template v-else-if="c.kind === 'rating'"><VRating v-if="item.rating" :model-value="item.rating" readonly density="compact" size="small" color="warning" /><span v-else>—</span></template>
        <template v-else-if="c.key === 'title' || c.key === 'name' || c.key === 'question'">
          <a href="#" class="cell-link d-block py-2" style="max-inline-size: 380px" @click.prevent="openEditor(item)"><span class="cell-primary d-block text-truncate">{{ item[c.key] }}</span></a>
        </template>
        <template v-else>{{ item[c.key] ?? '—' }}</template>
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <VBtn v-if="def.publicUrl && item.is_active" icon variant="text" size="small" :href="portalOrigin + def.publicUrl(item)" target="_blank" rel="noopener" aria-label="View on website">
            <VIcon icon="ri-external-link-line" /><VTooltip activator="parent">View on website</VTooltip>
          </VBtn>
          <VBtn icon variant="text" size="small" aria-label="Edit" @click="openEditor(item)"><VIcon icon="ri-edit-line" /><VTooltip activator="parent">Edit</VTooltip></VBtn>
          <VBtn icon variant="text" size="small" color="error" aria-label="Delete" @click="confirmDelete = item"><VIcon icon="ri-delete-bin-line" /><VTooltip activator="parent">Delete</VTooltip></VBtn>
        </div>
      </template>
      <template #no-data>
        <TableEmpty :icon="def.icon" :title="`No ${def.title.toLowerCase()} yet`" :hint="`Create the first ${def.singular} to show it on the website.`">
          <VBtn size="small" prepend-icon="ri-add-line" @click="openEditor(null)">New {{ def.singular }}</VBtn>
        </TableEmpty>
      </template>
    </VDataTableServer>
  </VCard>

  <VDialog v-model="dialog" max-width="980" scrollable persistent>
    <VCard :title="`${editing ? 'Edit' : 'New'} ${def.singular}`">
      <VTabs v-if="tabs.length > 1" v-model="tab" class="px-4">
        <VTab v-for="t in tabs" :key="t" :value="t">{{ ({ content: 'Content', settings: 'Settings', seo: 'SEO' })[t] }}</VTab>
      </VTabs>
      <VDivider />
      <VCardText style="max-block-size: 72vh">
        <VWindow v-model="tab">
          <VWindowItem v-for="t in tabs" :key="t" :value="t">
            <VRow>
              <VCol v-if="t === 'content' && def.image" cols="12">
                <div class="d-flex align-center gap-4">
                  <VAvatar rounded size="88" color="surface-variant">
                    <VImg v-if="editing?.image_url && !removeImage && !image" :src="editing.image_url" cover />
                    <VIcon v-else icon="ri-image-line" size="32" />
                  </VAvatar>
                  <div class="flex-grow-1">
                    <VFileInput v-model="image" label="Image (JPG, PNG or WebP, max 5 MB)" accept="image/jpeg,image/png,image/webp" prepend-icon="ri-image-add-line" density="compact" :error-messages="err('image')" />
                    <VCheckbox v-if="editing?.image_url" v-model="removeImage" label="Remove current image" density="compact" hide-details />
                  </div>
                </div>
              </VCol>
              <VCol v-for="f in fieldsFor(t)" :key="f.key" cols="12" :md="f.cols ?? 12">
                <RichTextEditor v-if="f.type === 'richtext'" v-model="form[f.key]" :label="label(f)" :error-messages="err(f.key)" />
                <VTextarea v-else-if="f.type === 'textarea'" v-model="form[f.key]" :label="label(f)" :counter="f.max" rows="3" auto-grow :hint="f.hint" persistent-hint :error-messages="err(f.key)" />
                <VSwitch v-else-if="f.type === 'switch'" v-model="form[f.key]" :label="f.label" color="primary" inset hide-details="auto" :error-messages="err(f.key)" />
                <VSelect v-else-if="f.type === 'select'" v-model="form[f.key]" :items="f.options" :label="label(f)" :error-messages="err(f.key)" />
                <VSelect v-else-if="f.type === 'category'" v-model="form[f.key]" :items="[{ title: 'None', value: null }, ...(categories[f.scope!] ?? [])]" :label="label(f)" :hint="(categories[f.scope!] ?? []).length ? undefined : 'Create categories under Website → Categories'" persistent-hint :error-messages="err(f.key)" />
                <VTextField v-else-if="f.type === 'number'" v-model.number="form[f.key]" type="number" min="0" :label="label(f)" :hint="f.hint" persistent-hint :error-messages="err(f.key)" />
                <div v-else-if="f.type === 'rating'">
                  <div class="text-body-2 mb-1">{{ f.label }}</div>
                  <VRating v-model="form[f.key]" clearable hover color="warning" />
                </div>
                <AppDatePicker
                  v-else-if="f.type === 'datetime'" v-model="form[f.key]" :label="f.label" clearable
                  :config="{ enableTime: true, dateFormat: 'Y-m-d H:i', altInput: true, altFormat: 'M j, Y h:i K', time_24hr: false }"
                  :error-messages="err(f.key) ?? []"
                />
                <VTextField
                  v-else v-model="form[f.key]" :label="label(f)" :counter="f.max" :hint="f.hint" persistent-hint
                  :prefix="f.type === 'slug' ? '/' : undefined" :error-messages="err(f.key)"
                />
              </VCol>
            </VRow>
          </VWindowItem>
        </VWindow>
      </VCardText>
      <VDivider />
      <VCardActions>
        <span v-if="editing" class="text-caption text-medium-emphasis ms-2">Last updated {{ fmt(editing.updated_at) }}</span>
        <VSpacer />
        <VBtn variant="text" :disabled="busy" @click="dialog = false">Cancel</VBtn>
        <VBtn color="primary" variant="flat" :loading="busy" @click="save">Save</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>

  <VDialog :model-value="!!confirmDelete" max-width="440" @update:model-value="confirmDelete = null">
    <VCard title="Delete?">
      <VCardText>“{{ confirmDelete ? titleOf(confirmDelete) : '' }}” will be removed from the website. This is recorded in the audit log.</VCardText>
      <VCardActions><VSpacer /><VBtn variant="text" @click="confirmDelete = null">Cancel</VBtn><VBtn color="error" variant="flat" :loading="busy" @click="destroy">Delete</VBtn></VCardActions>
    </VCard>
  </VDialog>
</template>
