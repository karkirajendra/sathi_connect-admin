<script setup lang="ts">
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const { api, run, busy } = useAdminApi()
const versions = ref<Record<string, any>[]>([])
const loading = ref(true)
const load = async () => {
  loading.value = true
  const res = await run(() => api.get('/matching-settings'))
  versions.value = res?.data.data ?? []
  loading.value = false
}
onMounted(load)

const modes = ['friend', 'local', 'trip', 'ride'] as const
const features: Record<string, string[]> = {
  friend: ['interests', 'location', 'time', 'category_preference'],
  local: ['interests', 'location', 'time'],
  trip: ['interests', 'location', 'time', 'budget', 'experience'],
  ride: ['location', 'time', 'budget'],
}
const byMode = (m: string) => versions.value.filter(v => v.mode === m)

const draft = ref<{ mode: string; weights: Record<string, number> } | null>(null)
const startDraft = (mode: string) => {
  const active = byMode(mode).find(v => v.is_active)
  draft.value = { mode, weights: Object.fromEntries(features[mode].map(f => [f, active?.weights?.[f] ?? 0])) }
}
const sum = computed(() => draft.value ? Object.values(draft.value.weights).reduce((a, b) => a + Number(b || 0), 0) : 0)
const create = async () => {
  const thresholds = byMode(draft.value!.mode).find(v => v.is_active)?.thresholds ?? {}
  if (await run(() => api.post('/matching-settings', { mode: draft.value!.mode, weights: draft.value!.weights, thresholds }), 'New version created (inactive).')) {
    draft.value = null
    await load()
  }
}
const activate = async (v: Record<string, any>) => {
  if (await run(() => api.post(`/matching-settings/${v.id}/activate`), `Version ${v.version} is now active for ${v.mode}.`)) await load()
}
</script>

<template>
  <div>
    <VAlert type="info" variant="tonal" class="mb-6">
      Scores are <strong>preference matches</strong>, not safety or friendship guarantees. Versions are immutable: create a new version, then activate it. Weights must sum to 1.
    </VAlert>
    <VRow>
      <VCol v-for="m in modes" :key="m" cols="12" md="6">
        <VCard :title="`${m.charAt(0).toUpperCase()}${m.slice(1)} matching`" :loading="loading">
          <template #append><VBtn v-if="auth.can('matching.manage')" size="small" variant="tonal" @click="startDraft(m)">New version</VBtn></template>
          <VTable density="compact">
            <thead><tr><th>Version</th><th>Weights</th><th>Status</th><th /></tr></thead>
            <tbody>
              <tr v-for="v in byMode(m)" :key="v.id">
                <td>v{{ v.version }}</td>
                <td class="text-sm"><span v-for="(w, f) in v.weights" :key="f" class="me-2">{{ String(f).replace('_', ' ') }} {{ w }}</span></td>
                <td><StatusChip :status="v.is_active ? 'active' : 'archived'" /></td>
                <td class="text-end"><VBtn v-if="!v.is_active && auth.can('matching.manage')" size="small" variant="text" @click="activate(v)">Activate</VBtn></td>
              </tr>
            </tbody>
          </VTable>
        </VCard>
      </VCol>
    </VRow>

    <VDialog :model-value="draft !== null" max-width="520" @update:model-value="v => !v && (draft = null)">
      <VCard v-if="draft" :title="`New ${draft.mode} version`">
        <VCardText>
          <VTextField v-for="f in Object.keys(draft.weights)" :key="f" v-model.number="draft.weights[f]" type="number" step="0.05" min="0" max="1" :label="f.replace('_', ' ')" class="mb-2" />
          <VAlert :type="Math.abs(sum - 1) < 1e-6 ? 'success' : 'warning'" variant="tonal" density="compact">Sum: {{ sum.toFixed(2) }} (must be 1.00)</VAlert>
        </VCardText>
        <VCardActions><VSpacer /><VBtn variant="text" @click="draft = null">Cancel</VBtn><VBtn :disabled="Math.abs(sum - 1) > 1e-6" :loading="busy" @click="create">Create inactive version</VBtn></VCardActions>
      </VCard>
    </VDialog>
  </div>
</template>
