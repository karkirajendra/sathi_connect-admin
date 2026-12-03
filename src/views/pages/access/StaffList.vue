<script setup lang="ts">
const { api, run, busy, needsStepUp } = useAdminApi()
const { items, total, page, perPage, sortBy, loading, error, filters, load, onOptions } = usePaged('/admins', { q: '', active: null }, [{ key: 'id', order: 'asc' }])
const roles = ref<Record<string, any>[]>([])
onMounted(async () => { load(); roles.value = (await run(() => api.get('/roles')))?.data.data ?? [] })

const headers = [
  { title: 'Staff', key: 'full_name', sortable: false }, { title: 'Roles', key: 'roles', sortable: false },
  { title: 'MFA', key: 'is_mfa_enabled', sortable: false }, { title: 'Status', key: 'is_active', sortable: false }, { title: 'Last login', key: 'last_login_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]

const invite = ref(false)
const form = reactive({ email: '', first_name: '', last_name: '', username: '', role_ids: [] as number[] })
const provision = async () => {
  if (await run(() => api.post('/admins', form), 'Invitation sent. They set a password and must enrol two-factor.')) {
    invite.value = false
    Object.assign(form, { email: '', first_name: '', last_name: '', username: '', role_ids: [] })
    await load()
  }
}

const action = ref<{ kind: 'suspend' | 'restore' | 'reset-mfa'; staff: Record<string, any> } | null>(null)
const doAction = async (reason: string) => {
  const { kind, staff } = action.value!
  if (await run(() => api.post(`/admins/${staff.id}/${kind}`, { reason }), 'Done. The account\'s sessions were revoked.')) { action.value = null; await load() }
}

const rolesFor = ref<{ staff: Record<string, any>; ids: number[] } | null>(null)
const saveRoles = async () => {
  if (await run(() => api.put(`/admins/${rolesFor.value!.staff.id}/roles`, { role_ids: rolesFor.value!.ids }), 'Roles updated; their sessions were revoked.')) { rolesFor.value = null; await load() }
}
</script>

<template>
  <VCard title="Staff" subtitle="Administrator accounts are separate from member accounts. No passwords are ever set or shown here.">
    <VCardText class="d-flex flex-wrap gap-4 align-center">
      <VTextField v-model="filters.q" prepend-inner-icon="ri-search-line" label="Search" clearable style="max-inline-size: 300px" />
      <VSpacer />
      <VBtn prepend-icon="ri-user-add-line" @click="invite = true">Invite staff</VBtn>
    </VCardText>
    <ErrorState :error="error" @retry="load" />
    <VDataTableServer v-model:page="page" v-model:items-per-page="perPage" v-model:sort-by="sortBy" :must-sort="true" :headers="headers" :items="items" :items-length="total" :loading="loading" @update:options="onOptions">
      <template #item.full_name="{ item }"><div class="py-2"><div class="font-weight-medium">{{ item.full_name }}</div><div class="text-sm text-medium-emphasis">{{ item.email }}</div></div></template>
      <template #item.roles="{ item }"><VChip v-for="r in item.roles" :key="r.id" size="small" class="me-1" color="primary" variant="tonal">{{ r.name.replace('_', ' ') }}</VChip></template>
      <template #item.is_mfa_enabled="{ item }"><StatusChip :status="item.is_mfa_enabled ? 'active' : 'pending'" /></template>
      <template #item.is_active="{ item }"><StatusChip :status="item.is_active ? 'active' : 'suspended'" /></template>
      <template #item.last_login_at="{ item }">{{ item.last_login_at ? new Date(item.last_login_at).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) : '—' }}</template>
      <template #item.actions="{ item }">
        <VMenu>
          <template #activator="{ props }"><IconBtn v-bind="props" aria-label="Staff actions"><VIcon icon="ri-more-2-line" /></IconBtn></template>
          <VList density="compact">
            <VListItem title="Change roles" @click="rolesFor = { staff: item, ids: item.roles.map((r: any) => r.id) }" />
            <VListItem v-if="item.is_mfa_enabled" title="Reset two-factor" @click="action = { kind: 'reset-mfa', staff: item }" />
            <VListItem v-if="item.is_active" title="Suspend" base-color="error" @click="action = { kind: 'suspend', staff: item }" />
            <VListItem v-else title="Restore" @click="action = { kind: 'restore', staff: item }" />
          </VList>
        </VMenu>
      </template>
    </VDataTableServer>

    <VDialog v-model="invite" max-width="560">
      <VCard title="Invite staff member">
        <VCardText class="d-flex flex-column gap-4">
          <VTextField v-model="form.email" label="Work email" type="email" />
          <div class="d-flex gap-4"><VTextField v-model="form.first_name" label="First name" /><VTextField v-model="form.last_name" label="Last name" /></div>
          <VTextField v-model="form.username" label="Username (lowercase)" />
          <VSelect v-model="form.role_ids" :items="roles.filter(r => r.is_active)" item-title="name" item-value="id" label="Roles" multiple chips />
          <VAlert type="info" variant="tonal" density="compact">They receive a one-time link to set their own password, then must enrol two-factor on first sign-in. You can only grant permissions you hold.</VAlert>
        </VCardText>
        <VCardActions><VSpacer /><VBtn variant="text" @click="invite = false">Cancel</VBtn><VBtn :loading="busy" :disabled="!form.email || !form.username || !form.role_ids.length" @click="provision">Send invitation</VBtn></VCardActions>
      </VCard>
    </VDialog>

    <VDialog :model-value="rolesFor !== null" max-width="480" @update:model-value="v => !v && (rolesFor = null)">
      <VCard v-if="rolesFor" :title="`Roles for ${rolesFor.staff.full_name}`">
        <VCardText><VCheckbox v-for="r in roles.filter(r => r.is_active)" :key="r.id" v-model="rolesFor.ids" :value="r.id" :label="r.name.replace('_', ' ')" density="compact" hide-details /></VCardText>
        <VCardActions><VSpacer /><VBtn variant="text" @click="rolesFor = null">Cancel</VBtn><VBtn :loading="busy" @click="saveRoles">Save roles</VBtn></VCardActions>
      </VCard>
    </VDialog>

    <ReasonDialog :model-value="action !== null" :title="action?.kind === 'reset-mfa' ? 'Reset two-factor?' : action?.kind === 'suspend' ? 'Suspend staff account?' : 'Restore staff account?'" :confirm-text="action?.kind === 'restore' ? 'Restore' : 'Confirm'" :loading="busy" @update:model-value="v => !v && (action = null)" @confirm="doAction" />
    <StepUpDialog v-model="needsStepUp" />
  </VCard>
</template>
