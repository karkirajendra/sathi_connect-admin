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
const modeIcon: Record<string, string> = { friend: 'ri-user-heart-line', local: 'ri-walk-line', trip: 'ri-landscape-line', ride: 'ri-steering-2-line' }
</script>

<template>
  <div>
    <VAlert type="info" variant="tonal" class="mb-6">
      Scores are <strong>preference matches</strong>, not safety or friendship guarantees. Versions are immutable: create a new version, then activate it. Weights must sum to 1.
    </VAlert>
    <VRow>
      <VCol v-for="m in modes" :key="m" cols="12" md="6">
        <VCard class="h-100">
          <PageHeader :title="`${m.charAt(0).toUpperCase()}${m.slice(1)} matching`" :icon="modeIcon[m] ?? 'ri-equalizer-line'" :count="byMode(m).length"
            subtitle="Each version is fixed once created; activate the one to use.">
            <template #actions><VBtn v-if="auth.can('matching.manage')" size="small" variant="tonal" prepend-icon="ri-add-line" @click="startDraft(m)">New version</VBtn></template>
          </PageHeader>
          <VTable>
            <thead><tr><th>Version</th><th>Weights</th><th>Status</th><th /></tr></thead>
            <tbody>
              <tr v-if="loading && !byMode(m).length"><td colspan="4" class="pa-0"><VSkeletonLoader type="table-row@2" /></td></tr>
              <tr v-for="v in byMode(m)" :key="v.id">
                <td><span class="cell-primary tabular-nums">v{{ v.version }}</span></td>
                <td style="min-inline-size: 240px">
                  <div class="d-flex flex-column gap-1 py-2">
                    <div v-for="(w, f) in v.weights" :key="f" class="weight-row">
                      <span class="weight-row__label">{{ String(f).replace(/_/g, ' ') }}</span>
                      <VProgressLinear :model-value="Number(w) * 100" :color="v.is_active ? 'primary' : 'secondary'" height="6" rounded />
                      <span class="weight-row__value tabular-nums">{{ Number(w).toFixed(2) }}</span>
                    </div>
                  </div>
                </td>
                <td><StatusChip :status="v.is_active ? 'active' : 'archived'" /></td>
                <td class="text-end"><VBtn v-if="!v.is_active && auth.can('matching.manage')" size="small" variant="tonal" prepend-icon="ri-play-circle-line" @click="activate(v)">Activate</VBtn></td>
              </tr>
              <tr v-if="!byMode(m).length"><td colspan="4"><TableEmpty icon="ri-equalizer-line" title="No versions yet" /></td></tr>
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

<style scoped lang="scss">
.weight-row {
  display: grid;
  align-items: center;
  gap: 10px;
  grid-template-columns: 110px 1fr 36px;

  &__label { color: rgba(var(--v-theme-on-surface), 0.7); font-size: 0.75rem; text-transform: capitalize; }
  &__value { font-size: 0.75rem; font-weight: 600; text-align: end; }
}
</style>
