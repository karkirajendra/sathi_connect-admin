<script setup lang="ts">
import { type ApiError, api, toApiError } from '@/services/api'

interface AnalyticsPayload {
  activities_by_kind_and_status: Record<string, Record<string, number>>
  ride_occupancy: {
    published_rides: number
    seats_offered: number
    seats_confirmed: number
    occupancy_rate: number | null
  }
  join_requests_by_status: Record<string, number>
  reports_by_status: Record<string, number>
  new_users_per_week: Record<string, number>
  generated_at: string
}

const data = ref<AnalyticsPayload | null>(null)
const error = ref<ApiError | null>(null)
const loading = ref(true)
const hoveredWeek = ref<string | null>(null)
const activeActivityStatus = ref<string | null>(null)

const load = async () => {
  loading.value = true
  error.value = null
  try {
    data.value = (await api.get('/analytics')).data.data
  }
  catch (e) {
    error.value = toApiError(e)
  }
  finally {
    loading.value = false
  }
}
onMounted(load)

const pct = (v: number | null) => v === null ? '—' : `${Math.round(v * 100)}%`
const sumValues = (record?: Record<string, number>) => Object.values(record ?? {}).reduce((a, b) => a + Number(b || 0), 0)

const statuses = ['draft', 'published', 'completed', 'cancelled'] as const
const statusMeta: Record<string, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'rgb(var(--v-theme-grey-400))' },
  published: { label: 'Published', color: 'rgb(var(--v-theme-success))' },
  completed: { label: 'Completed', color: 'rgb(var(--v-theme-info))' },
  cancelled: { label: 'Cancelled', color: 'rgb(var(--v-theme-error))' },
}

const activityRows = computed(() => {
  const map = data.value?.activities_by_kind_and_status ?? {}
  return Object.entries(map).map(([kind, counts]) => {
    const total = statuses.reduce((acc, s) => acc + Number(counts[s] ?? 0), 0)
    return { kind, counts, total }
  })
})

const totalActivities = computed(() => activityRows.value.reduce((acc, r) => acc + r.total, 0))
const publishedActivities = computed(() => activityRows.value.reduce((acc, r) => acc + Number(r.counts.published ?? 0), 0))
const totalJoinRequests = computed(() => sumValues(data.value?.join_requests_by_status))
const totalReports = computed(() => sumValues(data.value?.reports_by_status))
const activeReports = computed(() => Number(data.value?.reports_by_status?.open ?? 0) + Number(data.value?.reports_by_status?.investigating ?? 0))

const weeklyEntries = computed(() => Object.entries(data.value?.new_users_per_week ?? {}).map(([week, count]) => ({ week, count: Number(count) })))
const weeklyTotal = computed(() => weeklyEntries.value.reduce((acc, e) => acc + e.count, 0))
const weeklyMax = computed(() => Math.max(...weeklyEntries.value.map(e => e.count), 1))
const peakWeek = computed(() => {
  if (!weeklyEntries.value.length)
    return null
  return weeklyEntries.value.reduce((best, cur) => cur.count > best.count ? cur : best, weeklyEntries.value[0])
})

// Radial gauge math (r = 38, circumference = 2 * pi * 38 = 238.76)
const gaugeCircumference = 238.76
const occupancyRatio = computed(() => Math.min(1, Math.max(0, data.value?.ride_occupancy.occupancy_rate ?? 0)))
const gaugeOffset = computed(() => gaugeCircumference * (1 - occupancyRatio.value))

const joinSegments = computed(() => {
  const map = data.value?.join_requests_by_status ?? {}
  const colorMap: Record<string, string> = {
    pending: 'rgb(var(--v-theme-warning))',
    accepted: 'rgb(var(--v-theme-success))',
    rejected: 'rgb(var(--v-theme-error))',
    cancelled: 'rgb(var(--v-theme-grey-400))',
  }
  return Object.entries(map).map(([status, count]) => ({
    status,
    count: Number(count),
    pct: totalJoinRequests.value ? Math.round((Number(count) / totalJoinRequests.value) * 100) : 0,
    color: colorMap[status] ?? 'rgb(var(--v-theme-primary))',
  }))
})

const reportSegments = computed(() => {
  const map = data.value?.reports_by_status ?? {}
  const colorMap: Record<string, string> = {
    open: 'rgb(var(--v-theme-warning))',
    investigating: 'rgb(var(--v-theme-info))',
    resolved: 'rgb(var(--v-theme-success))',
    dismissed: 'rgb(var(--v-theme-grey-400))',
  }
  return Object.entries(map).map(([status, count]) => ({
    status,
    count: Number(count),
    pct: totalReports.value ? Math.round((Number(count) / totalReports.value) * 100) : 0,
    color: colorMap[status] ?? 'rgb(var(--v-theme-primary))',
  }))
})

const exportJson = () => {
  if (!data.value)
    return
  const blob = new Blob([JSON.stringify(data.value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `sathiconnect-analytics-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="d-flex flex-column gap-6">
    <!-- Header Toolbar -->
    <VCard class="analytics-header">
      <VCardText class="pa-5 pa-sm-6 d-flex flex-wrap align-center justify-space-between gap-4">
        <div>
          <div class="d-flex align-center gap-2 mb-1">
            <VChip size="x-small" color="primary" variant="tonal" prepend-icon="ri-bar-chart-grouped-line" class="font-weight-bold">
              Aggregate insights
            </VChip>
            <VChip v-if="data" size="x-small" variant="outlined" class="tabular-nums">
              Generated {{ new Date(data.generated_at).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }) }}
            </VChip>
          </div>
          <h4 class="text-h4 font-weight-bold mb-1">Platform analytics</h4>
          <p class="text-body-2 text-medium-emphasis mb-0">
            Live database aggregates across activities, carpool occupancy, join requests, safety cases, and weekly sign-ups. No private content.
          </p>
        </div>

        <div class="d-flex flex-wrap align-center gap-2">
          <VBtn
            variant="outlined"
            size="small"
            prepend-icon="ri-download-2-line"
            :disabled="!data"
            @click="exportJson"
          >
            Export JSON
          </VBtn>
          <VBtn
            variant="tonal"
            color="primary"
            size="small"
            prepend-icon="ri-refresh-line"
            :loading="loading"
            @click="load"
          >
            Refresh
          </VBtn>
        </div>
      </VCardText>
    </VCard>

    <ErrorState :error="error" @retry="load" />

    <VRow v-if="loading && !data">
      <VCol v-for="i in 4" :key="i" cols="12" sm="6" lg="3">
        <VSkeletonLoader type="article" class="rounded-xl border" />
      </VCol>
    </VRow>

    <template v-else-if="data">
      <!-- Top Summary KPI Strip -->
      <VRow>
        <VCol cols="12" sm="6" lg="3">
          <VCard class="h-100 admin-card-interactive">
            <VCardText class="pa-5 d-flex align-center justify-space-between gap-3">
              <div>
                <div class="text-caption text-uppercase text-medium-emphasis font-weight-bold">Ride occupancy</div>
                <div class="text-h3 font-weight-bold tabular-nums mt-1">{{ pct(data.ride_occupancy.occupancy_rate) }}</div>
                <div class="text-caption text-medium-emphasis mt-2 tabular-nums">
                  {{ data.ride_occupancy.seats_confirmed }} / {{ data.ride_occupancy.seats_offered }} seats · {{ data.ride_occupancy.published_rides }} rides
                </div>
              </div>
              <svg width="86" height="86" viewBox="0 0 96 96" class="flex-shrink-0" aria-hidden="true">
                <circle cx="48" cy="48" r="38" fill="none" stroke="rgba(var(--v-border-color), 0.7)" stroke-width="8" />
                <circle
                  cx="48"
                  cy="48"
                  r="38"
                  fill="none"
                  stroke="rgb(var(--v-theme-primary))"
                  stroke-width="8"
                  stroke-linecap="round"
                  :stroke-dasharray="gaugeCircumference"
                  :stroke-dashoffset="gaugeOffset"
                  transform="rotate(-90 48 48)"
                  class="gauge-ring"
                />
                <text x="48" y="52" text-anchor="middle" class="gauge-label">
                  {{ pct(data.ride_occupancy.occupancy_rate) }}
                </text>
              </svg>
            </VCardText>
          </VCard>
        </VCol>

        <VCol cols="12" sm="6" lg="3">
          <VCard class="h-100 admin-card-interactive">
            <VCardText class="pa-5 d-flex flex-column justify-space-between h-100">
              <div class="d-flex align-start justify-space-between">
                <div>
                  <div class="text-caption text-uppercase text-medium-emphasis font-weight-bold">Total activities</div>
                  <div class="text-h3 font-weight-bold tabular-nums mt-1">{{ totalActivities.toLocaleString() }}</div>
                </div>
                <VAvatar color="info" variant="tonal" rounded="lg" size="42">
                  <VIcon icon="ri-calendar-event-line" />
                </VAvatar>
              </div>
              <div class="d-flex align-center gap-2 mt-3">
                <VChip size="x-small" color="success" variant="tonal" class="tabular-nums font-weight-semibold">
                  {{ publishedActivities }} published
                </VChip>
                <span class="text-caption text-medium-emphasis">across {{ activityRows.length }} kinds</span>
              </div>
            </VCardText>
          </VCard>
        </VCol>

        <VCol cols="12" sm="6" lg="3">
          <VCard class="h-100 admin-card-interactive">
            <VCardText class="pa-5 d-flex flex-column justify-space-between h-100">
              <div class="d-flex align-start justify-space-between">
                <div>
                  <div class="text-caption text-uppercase text-medium-emphasis font-weight-bold">Join requests</div>
                  <div class="text-h3 font-weight-bold tabular-nums mt-1">{{ totalJoinRequests.toLocaleString() }}</div>
                </div>
                <VAvatar color="primary" variant="tonal" rounded="lg" size="42">
                  <VIcon icon="ri-user-add-line" />
                </VAvatar>
              </div>
              <div class="d-flex align-center gap-2 mt-3">
                <VChip size="x-small" color="warning" variant="tonal" class="tabular-nums font-weight-semibold">
                  {{ data.join_requests_by_status.pending ?? 0 }} pending
                </VChip>
                <span class="text-caption text-medium-emphasis tabular-nums">{{ data.join_requests_by_status.accepted ?? 0 }} accepted</span>
              </div>
            </VCardText>
          </VCard>
        </VCol>

        <VCol cols="12" sm="6" lg="3">
          <VCard class="h-100 admin-card-interactive">
            <VCardText class="pa-5 d-flex flex-column justify-space-between h-100">
              <div class="d-flex align-start justify-space-between">
                <div>
                  <div class="text-caption text-uppercase text-medium-emphasis font-weight-bold">Safety reports</div>
                  <div class="text-h3 font-weight-bold tabular-nums mt-1">{{ totalReports.toLocaleString() }}</div>
                </div>
                <VAvatar :color="activeReports > 0 ? 'warning' : 'success'" variant="tonal" rounded="lg" size="42">
                  <VIcon icon="ri-flag-2-line" />
                </VAvatar>
              </div>
              <div class="d-flex align-center gap-2 mt-3">
                <VChip size="x-small" :color="activeReports > 0 ? 'warning' : 'success'" variant="tonal" class="tabular-nums font-weight-semibold">
                  {{ activeReports }} active
                </VChip>
                <span class="text-caption text-medium-emphasis tabular-nums">{{ data.reports_by_status.resolved ?? 0 }} resolved</span>
              </div>
            </VCardText>
          </VCard>
        </VCol>
      </VRow>

      <!-- Main Charts Row -->
      <VRow>
        <!-- Weekly Sign-ups Interactive Bar Chart -->
        <VCol cols="12" lg="6">
          <VCard class="h-100">
            <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
              <div>
                <div class="text-subtitle-1 font-weight-bold">New members per week</div>
                <div class="text-caption text-medium-emphasis">Last 8 weeks sign-up trend</div>
              </div>
              <div class="d-flex align-center gap-2">
                <VChip size="x-small" color="primary" variant="tonal" class="tabular-nums font-weight-semibold">
                  {{ weeklyTotal }} total
                </VChip>
                <VChip v-if="peakWeek" size="x-small" variant="outlined" class="tabular-nums">
                  Peak: {{ peakWeek.count }} ({{ peakWeek.week }})
                </VChip>
              </div>
            </div>

            <VCardText class="pa-5">
              <div v-if="weeklyEntries.length" class="weekly-chart">
                <div class="weekly-chart__bars">
                  <div
                    v-for="entry in weeklyEntries"
                    :key="entry.week"
                    class="weekly-bar-col"
                    @mouseenter="hoveredWeek = entry.week"
                    @mouseleave="hoveredWeek = null"
                  >
                    <div class="weekly-bar-count tabular-nums" :class="{ 'is-active': hoveredWeek === entry.week }">
                      {{ entry.count }}
                    </div>
                    <div class="weekly-bar-track">
                      <div
                        class="weekly-bar-fill"
                        :class="{ 'is-active': hoveredWeek === entry.week }"
                        :style="{ height: `${Math.max(6, Math.round((entry.count / weeklyMax) * 100))}%` }"
                      />
                    </div>
                    <div class="weekly-bar-label tabular-nums">{{ entry.week }}</div>
                  </div>
                </div>
              </div>
              <div v-else class="py-10 text-center text-medium-emphasis">
                <VIcon icon="ri-user-smile-line" size="32" class="mb-2 opacity-50" />
                <div>No sign-ups recorded in the last 8 weeks.</div>
              </div>
            </VCardText>
          </VCard>
        </VCol>

        <!-- Activities by Kind & Status Interactive Breakdown -->
        <VCol cols="12" lg="6">
          <VCard class="h-100">
            <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
              <div>
                <div class="text-subtitle-1 font-weight-bold">Activities by kind &amp; status</div>
                <div class="text-caption text-medium-emphasis">Click a status pill to highlight across categories</div>
              </div>
              <div class="d-flex flex-wrap gap-1">
                <VChip
                  v-for="s in statuses"
                  :key="s"
                  size="x-small"
                  :variant="activeActivityStatus === s ? 'flat' : 'tonal'"
                  :color="s === 'published' ? 'success' : s === 'completed' ? 'info' : s === 'cancelled' ? 'error' : 'secondary'"
                  class="text-capitalize cursor-pointer font-weight-semibold"
                  @click="activeActivityStatus = activeActivityStatus === s ? null : s"
                >
                  {{ s }}
                </VChip>
              </div>
            </div>

            <VCardText class="pa-5">
              <div v-if="activityRows.length" class="d-flex flex-column gap-4 mb-5">
                <div v-for="row in activityRows" :key="row.kind">
                  <div class="d-flex align-center justify-space-between text-body-2 mb-1">
                    <span class="text-capitalize font-weight-semibold">{{ row.kind }}</span>
                    <span class="text-caption text-medium-emphasis tabular-nums">{{ row.total }} total</span>
                  </div>
                  <div class="stacked-bar">
                    <div
                      v-for="s in statuses"
                      :key="s"
                      v-show="Number(row.counts[s] ?? 0) > 0"
                      class="stacked-bar__seg"
                      :class="{ 'is-dimmed': activeActivityStatus && activeActivityStatus !== s }"
                      :style="{
                        width: `${row.total ? (Number(row.counts[s] ?? 0) / row.total) * 100 : 0}%`,
                        background: statusMeta[s].color,
                      }"
                    >
                      <VTooltip activator="parent" location="top">
                        {{ row.kind }} · {{ statusMeta[s].label }}: {{ row.counts[s] ?? 0 }}
                      </VTooltip>
                    </div>
                  </div>
                </div>
              </div>

              <VTable density="compact">
                <thead>
                  <tr>
                    <th>Kind</th>
                    <th v-for="s in statuses" :key="s" class="text-end text-capitalize">{{ s }}</th>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in activityRows" :key="row.kind">
                    <td class="text-capitalize font-weight-semibold">{{ row.kind }}</td>
                    <td
                      v-for="s in statuses"
                      :key="s"
                      class="text-end tabular-nums"
                      :class="{ 'text-primary font-weight-bold': activeActivityStatus === s, 'opacity-40': activeActivityStatus && activeActivityStatus !== s }"
                    >
                      {{ row.counts[s] ?? 0 }}
                    </td>
                    <td class="text-end font-weight-bold tabular-nums">{{ row.total }}</td>
                  </tr>
                  <tr v-if="!activityRows.length">
                    <td colspan="6" class="text-center py-6 text-medium-emphasis">No activity records yet.</td>
                  </tr>
                </tbody>
              </VTable>
            </VCardText>
          </VCard>
        </VCol>
      </VRow>

      <!-- Join Requests & Reports Distribution -->
      <VRow>
        <VCol cols="12" md="6">
          <VCard class="h-100">
            <div class="d-flex align-center justify-space-between px-5 py-4 border-b">
              <div>
                <div class="text-subtitle-1 font-weight-bold">Join requests distribution</div>
                <div class="text-caption text-medium-emphasis">Breakdown across workflow states</div>
              </div>
              <VChip size="x-small" variant="tonal" color="primary" class="tabular-nums font-weight-semibold">
                {{ totalJoinRequests }} total
              </VChip>
            </div>
            <VCardText class="pa-5">
              <div class="stacked-bar mb-4">
                <div
                  v-for="seg in joinSegments"
                  :key="seg.status"
                  class="stacked-bar__seg"
                  :style="{ width: `${seg.pct}%`, background: seg.color }"
                >
                  <VTooltip activator="parent" location="top">{{ seg.status }}: {{ seg.count }} ({{ seg.pct }}%)</VTooltip>
                </div>
              </div>
              <div class="d-flex flex-column gap-3">
                <div v-for="seg in joinSegments" :key="seg.status" class="d-flex align-center justify-space-between">
                  <StatusChip :status="seg.status" />
                  <div class="d-flex align-center gap-3 tabular-nums">
                    <span class="text-caption text-medium-emphasis">{{ seg.pct }}%</span>
                    <strong class="text-body-2">{{ seg.count.toLocaleString() }}</strong>
                  </div>
                </div>
                <div v-if="!joinSegments.length" class="text-medium-emphasis text-body-2 py-2">No join requests yet.</div>
              </div>
            </VCardText>
          </VCard>
        </VCol>

        <VCol cols="12" md="6">
          <VCard class="h-100">
            <div class="d-flex align-center justify-space-between px-5 py-4 border-b">
              <div>
                <div class="text-subtitle-1 font-weight-bold">Report cases distribution</div>
                <div class="text-caption text-medium-emphasis">Resolution &amp; triage pipeline</div>
              </div>
              <VChip size="x-small" variant="tonal" :color="activeReports > 0 ? 'warning' : 'success'" class="tabular-nums font-weight-semibold">
                {{ totalReports }} total
              </VChip>
            </div>
            <VCardText class="pa-5">
              <div class="stacked-bar mb-4">
                <div
                  v-for="seg in reportSegments"
                  :key="seg.status"
                  class="stacked-bar__seg"
                  :style="{ width: `${seg.pct}%`, background: seg.color }"
                >
                  <VTooltip activator="parent" location="top">{{ seg.status }}: {{ seg.count }} ({{ seg.pct }}%)</VTooltip>
                </div>
              </div>
              <div class="d-flex flex-column gap-3">
                <div v-for="seg in reportSegments" :key="seg.status" class="d-flex align-center justify-space-between">
                  <StatusChip :status="seg.status" />
                  <div class="d-flex align-center gap-3 tabular-nums">
                    <span class="text-caption text-medium-emphasis">{{ seg.pct }}%</span>
                    <strong class="text-body-2">{{ seg.count.toLocaleString() }}</strong>
                  </div>
                </div>
                <div v-if="!reportSegments.length" class="text-medium-emphasis text-body-2 py-2">No report cases filed.</div>
              </div>
            </VCardText>
          </VCard>
        </VCol>
      </VRow>
    </template>
  </div>
</template>

<style scoped lang="scss">
.analytics-header {
  background:
    radial-gradient(560px circle at 100% 0%, rgba(var(--v-theme-primary), 0.1), transparent 60%),
    rgb(var(--v-theme-surface));
}

.gauge-ring {
  transition: stroke-dashoffset 0.55s ease;
}

.gauge-label {
  fill: rgb(var(--v-theme-on-surface));
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.weekly-chart__bars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(54px, 1fr));
  gap: 12px;
  align-items: end;
  min-block-size: 210px;
}

.weekly-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.weekly-bar-count {
  font-size: 0.78rem;
  font-weight: 700;
  color: rgba(var(--v-theme-on-surface), 0.75);
  transition: color 0.15s ease, transform 0.15s ease;

  &.is-active {
    color: rgb(var(--v-theme-primary));
    transform: translateY(-2px);
  }
}

.weekly-bar-track {
  display: flex;
  align-items: flex-end;
  inline-size: 100%;
  max-inline-size: 38px;
  block-size: 145px;
  padding: 3px;
  border-radius: 10px;
  background: rgba(var(--v-theme-grey-200), 0.55);
}

.weekly-bar-fill {
  inline-size: 100%;
  border-radius: 8px;
  background: linear-gradient(180deg, rgb(var(--v-theme-primary)) 0%, rgba(var(--v-theme-primary), 0.65) 100%);
  transition: height 0.35s ease, filter 0.15s ease, transform 0.15s ease;

  &.is-active {
    filter: brightness(1.12);
    transform: scaleY(1.03);
    transform-origin: bottom;
  }
}

.weekly-bar-label {
  font-size: 0.7rem;
  color: rgba(var(--v-theme-on-surface), 0.62);
  white-space: nowrap;
}

.stacked-bar {
  display: flex;
  gap: 2px;
  block-size: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(var(--v-border-color), 0.45);
}

.stacked-bar__seg {
  block-size: 100%;
  transition: width 0.35s ease, opacity 0.2s ease;

  &.is-dimmed {
    opacity: 0.22;
  }
}

.cursor-pointer {
  cursor: pointer;
}
</style>
