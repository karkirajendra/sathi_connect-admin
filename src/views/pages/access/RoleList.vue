<script setup lang="ts">
const { api, run, busy, needsStepUp } = useAdminApi()
const loaded = ref(false)
const roles = ref<Record<string, any>[]>([])
const permissions = ref<Record<string, any>[]>([])
const load = async () => {
  roles.value = (await run(() => api.get('/roles')))?.data.data ?? []
  permissions.value = (await run(() => api.get('/permissions')))?.data.data ?? []
  loaded.value = true
}
onMounted(load)

const editing = ref<{ id?: number; name: string; description: string; permission_ids: number[] } | null>(null)
const open = (r?: Record<string, any>) => {
  editing.value = r ? { id: r.id, name: r.name, description: r.description ?? '', permission_ids: r.permissions.map((p: any) => p.id) } : { name: '', description: '', permission_ids: [] }
}
const save = async () => {
  const e = editing.value!
  const ok = e.id
    ? await run(() => api.patch(`/roles/${e.id}`, { name: e.name, description: e.description, permission_ids: e.permission_ids }), 'Role updated; holders must sign in again.')
    : await run(() => api.post('/roles', { name: e.name, description: e.description, permission_ids: e.permission_ids }), 'Role created.')
  if (ok) { editing.value = null; await load() }
}
const toggle = async (r: Record<string, any>) => {
  if (await run(() => api.post(`/roles/${r.id}/${r.is_active ? 'archive' : 'restore'}`), r.is_active ? 'Role archived; it grants nothing now.' : 'Role restored.')) await load()
}
const roleLabel = (n: string) => n.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())
const modules = computed(() => [...new Set(permissions.value.map(p => p.module))])
</script>

<template>
  <VCard>
    <PageHeader title="Roles & permissions" icon="ri-key-2-line" color="secondary" :count="roles.length" :loading="busy"
      subtitle="Least privilege: give each role only what the job needs." @refresh="load">
      <template #actions><VBtn prepend-icon="ri-add-line" @click="open()">New role</VBtn></template>
    </PageHeader>
    <VTable>
      <thead><tr><th>Role</th><th>Permissions</th><th class="text-center">Staff</th><th>Status</th><th /></tr></thead>
      <tbody>
        <tr v-if="!loaded"><td colspan="5" class="pa-0"><VSkeletonLoader type="table-row@4" /></td></tr>
        <tr v-for="r in roles" :key="r.id">
          <td style="min-inline-size: 220px">
            <div class="d-flex align-center gap-2 py-2">
              <VAvatar :color="r.protected ? 'error' : 'secondary'" variant="tonal" rounded="lg" size="34"><VIcon :icon="r.protected ? 'ri-lock-2-line' : 'ri-key-2-line'" size="18" /></VAvatar>
              <div>
                <div class="cell-primary">{{ roleLabel(r.name) }}<span v-if="r.protected" class="cell-secondary ms-1">· built-in</span></div>
                <div class="cell-secondary">{{ r.description }}</div>
              </div>
            </div>
          </td>
          <td style="max-inline-size: 460px">
            <div class="d-flex flex-wrap gap-1 py-2">
              <VChip v-for="p in r.permissions" :key="p.id" size="x-small" label variant="tonal">{{ p.name }}</VChip>
            </div>
          </td>
          <td class="text-center tabular-nums font-weight-semibold">{{ r.admin_count }}</td>
          <td><StatusChip :status="r.is_active ? 'active' : 'archived'" /></td>
          <td class="text-end text-no-wrap">
            <template v-if="!r.protected">
              <VBtn icon variant="text" size="small" aria-label="Edit role" @click="open(r)"><VIcon icon="ri-edit-line" /><VTooltip activator="parent">Edit</VTooltip></VBtn>
              <VBtn icon variant="text" size="small" :color="r.is_active ? 'warning' : 'success'" :aria-label="r.is_active ? 'Archive role' : 'Restore role'" @click="toggle(r)">
                <VIcon :icon="r.is_active ? 'ri-archive-line' : 'ri-inbox-unarchive-line'" /><VTooltip activator="parent">{{ r.is_active ? 'Archive' : 'Restore' }}</VTooltip>
              </VBtn>
            </template>
          </td>
        </tr>
        <tr v-if="!roles.length"><td colspan="5"><TableEmpty icon="ri-key-2-line" title="No roles yet" /></td></tr>
      </tbody>
    </VTable>

    <VDialog :model-value="editing !== null" max-width="640" @update:model-value="v => !v && (editing = null)">
      <VCard v-if="editing" :title="editing.id ? 'Edit role' : 'New role'">
        <VCardText>
          <VTextField v-model="editing.name" label="Name (lowercase_with_underscores)" class="mb-3" />
          <VTextField v-model="editing.description" label="Description" class="mb-3" />
          <div v-for="m in modules" :key="m" class="mb-2">
            <div class="text-overline">{{ m }}</div>
            <VCheckbox v-for="p in permissions.filter(x => x.module === m)" :key="p.id" v-model="editing.permission_ids" :value="p.id" :label="`${p.name}: ${p.description}`" density="compact" hide-details />
          </div>
        </VCardText>
        <VCardActions><VSpacer /><VBtn variant="text" @click="editing = null">Cancel</VBtn><VBtn :loading="busy" :disabled="!editing.name" @click="save">Save</VBtn></VCardActions>
      </VCard>
    </VDialog>
    <StepUpDialog v-model="needsStepUp" />
  </VCard>
</template>
