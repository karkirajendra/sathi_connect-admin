<script setup lang="ts">
const { api, run, busy, needsStepUp } = useAdminApi()
const roles = ref<Record<string, any>[]>([])
const permissions = ref<Record<string, any>[]>([])
const load = async () => {
  roles.value = (await run(() => api.get('/roles')))?.data.data ?? []
  permissions.value = (await run(() => api.get('/permissions')))?.data.data ?? []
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
const modules = computed(() => [...new Set(permissions.value.map(p => p.module))])
</script>

<template>
  <VCard title="Roles" subtitle="Least privilege: grant only what each job needs.">
    <template #append><VBtn prepend-icon="ri-add-line" @click="open()">New role</VBtn></template>
    <VTable>
      <thead><tr><th>Role</th><th>Permissions</th><th>Staff</th><th>Status</th><th /></tr></thead>
      <tbody>
        <tr v-for="r in roles" :key="r.id">
          <td><div class="font-weight-medium">{{ r.name.replace(/_/g, ' ') }} <VIcon v-if="r.protected" icon="ri-lock-line" size="16" title="Built-in, protected" /></div><div class="text-sm text-medium-emphasis">{{ r.description }}</div></td>
          <td style="max-inline-size: 420px"><VChip v-for="p in r.permissions" :key="p.id" size="x-small" class="me-1 mb-1">{{ p.name }}</VChip></td>
          <td>{{ r.admin_count }}</td>
          <td><StatusChip :status="r.is_active ? 'active' : 'archived'" /></td>
          <td class="text-end"><template v-if="!r.protected"><VBtn size="small" variant="text" @click="open(r)">Edit</VBtn><VBtn size="small" variant="text" :color="r.is_active ? 'warning' : 'success'" @click="toggle(r)">{{ r.is_active ? 'Archive' : 'Restore' }}</VBtn></template></td>
        </tr>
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
