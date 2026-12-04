<script setup lang="ts">
import { api, toApiError, type ApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const data = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const loading = ref(true)
const syncedAt = ref<Date | null>(null)
const auditActorFilter = ref<'all' | 'admin' | 'user' | 'system'>('all')

const load = async () => {
  loading.value = true
  error.value = null
  try {
    data.value = (await api.get('/dashboard')).data.data
    syncedAt.value = new Date()
  }
  catch (e) {
    error.value = toApiError(e)
  }
  finally {
    loading.value = false
  }
}
onMounted(load)

const greeting = computed(() => {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kathmandu', hour: '2-digit', hour12: false }).format(new Date()))
  if (hour < 12)
    return 'Good morning'
  if (hour < 17)
    return 'Good afternoon'
  return 'Good evening'
})

const quickLinks = computed(() => [
  { title: 'Identity queue', icon: 'ri-id-card-line', to: { name: 'identity-verifications' }, permission: 'identity.review', color: 'primary' },
  { title: 'Report cases', icon: 'ri-flag-2-line', to: { name: 'reports' }, permission: 'reports.manage', color: 'warning' },
  { title: 'Analytics', icon: 'ri-bar-chart-2-line', to: { name: 'analytics' }, permission: 'users.view', color: 'info' },
  { title: 'Audit log', icon: 'ri-file-shield-2-line', to: { name: 'audit' }, permission: 'audit.view', color: 'secondary' },
].filter(item => auth.can(item.permission)))

interface Segment { label: string; value: number; color: string }
interface StatRow { label: string; value: number; dot?: string }
interface DomainCard {
  key: string
  title: string
  subtitle: string
  icon: string
  color: string
  link: string
  headlineLabel: string
  headlineValue: number
  segments: Segment[]
  rows: StatRow[]
}

const domainCards = computed<DomainCard[]>(() => {
  const d = data.value
  if (!d)
    return []

  const cards: DomainCard[] = []

  if (d.users) {
    const u = d.users
    const verifiedActive = Math.max(0, Number(u.active) - Number(u.unverified))
    cards.push({
      key: 'users',
      title: 'Members',
      subtitle: 'Account standing & growth',
      icon: 'ri-user-3-line',
      color: 'primary',
      link: 'users',
      headlineLabel: 'Total registered',
      headlineValue: Number(u.total),
      segments: [
        { label: 'Active & verified', value: verifiedActive, color: 'rgb(var(--v-theme-success))' },
        { label: 'Unverified', value: Number(u.unverified), color: 'rgb(var(--v-theme-warning))' },
        { label: 'Suspended', value: Number(u.suspended), color: 'rgb(var(--v-theme-error))' },
      ],
      rows: [
        { label: 'Active', value: Number(u.active), dot: 'success' },
        { label: 'New (7 days)', value: Number(u.new_last_7_days), dot: 'primary' },
        { label: 'Seen in last 24 h', value: Number(u.active_last_24h ?? 0), dot: 'info' },
        { label: 'ID verified', value: Number(u.identity_verified ?? 0), dot: 'success' },
        { label: 'ID waiting for review', value: Number(u.identity_pending ?? 0), dot: 'warning' },
        { label: 'Unverified', value: Number(u.unverified), dot: 'warning' },
        { label: 'Suspended', value: Number(u.suspended), dot: 'error' },
      ],
    })
  }

  if (d.activities) {
    const a = d.activities
    cards.push({
      key: 'activities',
      title: 'Activities',
      subtitle: 'Local events, trips & rides',
      icon: 'ri-map-pin-user-line',
      color: 'info',
      link: 'activities',
      headlineLabel: 'Upcoming published',
      headlineValue: Number(a.published_upcoming),
      segments: [
        { label: 'Upcoming', value: Number(a.published_upcoming), color: 'rgb(var(--v-theme-success))' },
        { label: 'Completed', value: Number(a.completed), color: 'rgb(var(--v-theme-info))' },
        { label: 'Drafts', value: Number(a.drafts), color: 'rgb(var(--v-theme-grey-400))' },
        { label: 'Cancelled', value: Number(a.cancelled), color: 'rgb(var(--v-theme-error))' },
      ],
      rows: [
        { label: 'Upcoming', value: Number(a.published_upcoming), dot: 'success' },
        { label: 'Completed', value: Number(a.completed), dot: 'info' },
        { label: 'Drafts', value: Number(a.drafts), dot: 'secondary' },
        { label: 'Cancelled', value: Number(a.cancelled), dot: 'error' },
      ],
    })
  }

  if (d.reports) {
    const r = d.reports
    const activeCases = Number(r.open) + Number(r.investigating)
    cards.push({
      key: 'reports',
      title: 'Safety queue',
      subtitle: 'Pending moderation cases',
      icon: 'ri-flag-2-line',
      color: activeCases > 0 ? 'warning' : 'success',
      link: 'reports',
      headlineLabel: 'Active cases',
      headlineValue: activeCases,
      segments: [
        { label: 'Open', value: Number(r.open), color: 'rgb(var(--v-theme-warning))' },
        { label: 'Investigating', value: Number(r.investigating), color: 'rgb(var(--v-theme-info))' },
      ],
      rows: [
        { label: 'Open', value: Number(r.open), dot: 'warning' },
        { label: 'Investigating', value: Number(r.investigating), dot: 'info' },
        { label: 'Assigned to me', value: Number(r.assigned_to_me), dot: 'primary' },
      ],
    })
  }

  return cards
})

interface EngagementTile { key: string; label: string; hint: string; icon: string; color: string }
const engagementTiles: EngagementTile[] = [
  { key: 'plans_next_7_days', label: 'Plans this week', hint: 'Published, next 7 days', icon: 'ri-calendar-event-line', color: 'primary' },
  { key: 'messages_24h', label: 'Messages (24 h)', hint: 'Count only, never content', icon: 'ri-chat-3-line', color: 'info' },
  { key: 'trip_updates_24h', label: 'Trip updates (24 h)', hint: 'Leaving / late / arrived', icon: 'ri-steering-2-line', color: 'success' },
  { key: 'active_ride_series', label: 'Repeating rides', hint: 'Active weekly series', icon: 'ri-repeat-line', color: 'primary' },
  { key: 'live_trip_shares', label: 'Live trip shares', hint: 'Links not yet expired', icon: 'ri-share-forward-line', color: 'warning' },
  { key: 'open_polls', label: 'Open polls', hint: 'Groups choosing a date', icon: 'ri-bar-chart-horizontal-line', color: 'info' },
  { key: 'photos_30d', label: 'Photos (30 days)', hint: 'Shared after plans', icon: 'ri-image-line', color: 'success' },
  { key: 'waitlisted', label: 'On waitlists', hint: 'Waiting for a spot', icon: 'ri-hourglass-line', color: 'warning' },
  { key: 'saved_ride_alerts', label: 'Saved route alerts', hint: 'Notify on matching rides', icon: 'ri-notification-badge-line', color: 'primary' },
  { key: 'push_devices', label: 'Push devices', hint: 'Browsers & phones', icon: 'ri-smartphone-line', color: 'secondary' },
  { key: 'digest_subscribers', label: 'Weekly email', hint: 'Members opted in', icon: 'ri-mail-line', color: 'secondary' },
]

const segTotal = (segments: Segment[]) => segments.reduce((acc, s) => acc + Math.max(0, s.value), 0)
const segPct = (val: number, total: number) => total > 0 ? Math.round((val / total) * 100) : 0

const filteredAudit = computed(() => {
  const list = (data.value?.recent_audit ?? []) as Array<{ action: string; actor_type: string; occurred_at: string }>
  if (auditActorFilter.value === 'all')
    return list
  return list.filter(item => item.actor_type === auditActorFilter.value)
})

const actionColor = (action: string) => {
  if (action.includes('suspend') || action.includes('reject') || action.includes('fail'))
    return 'error'
  if (action.includes('approve') || action.includes('activate') || action.includes('resolve') || action.includes('login'))
    return 'success'
  if (action.includes('report') || action.includes('reset'))
    return 'warning'
  return 'primary'
}

const actorColor = (actor: string) => actor === 'admin' ? 'primary' : actor === 'user' ? 'info' : 'secondary'

const relativeTime = (iso: string) => {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60)
    return 'just now'
  if (diffSec < 3600)
    return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400)
    return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86400)}d ago`
}

const fmtTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' })
</script>

<template>
  <div class="d-flex flex-column gap-6">
    <!-- Executive Hero Header -->
    <VCard class="dashboard-hero overflow-hidden">
      <VCardText class="pa-5 pa-sm-6">
        <div class="d-flex flex-wrap align-center justify-space-between gap-4">
          <div>
            <div class="d-flex flex-wrap align-center gap-2 mb-2">
              <VChip size="x-small" color="primary" variant="tonal" prepend-icon="ri-shield-check-line" class="font-weight-bold">
                Live operations
              </VChip>
              <VChip
                v-for="role in auth.admin?.roles"
                :key="role"
                size="x-small"
                variant="outlined"
                class="text-capitalize"
              >
                {{ role.replace(/_/g, ' ') }}
              </VChip>
            </div>
            <h4 class="text-h4 font-weight-bold mb-1">
              {{ greeting }}, {{ auth.admin?.full_name?.split(' ')[0] }}
            </h4>
            <p class="text-body-2 text-medium-emphasis mb-0">
              Real-time database aggregates scoped to your administrative permissions.
            </p>
          </div>

          <div class="d-flex flex-wrap align-center gap-2">
            <span v-if="syncedAt" class="text-caption text-medium-emphasis me-2 tabular-nums">
              Synced {{ syncedAt.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kathmandu', hour: '2-digit', minute: '2-digit', second: '2-digit' }) }}
            </span>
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
        </div>

        <div v-if="quickLinks.length" class="d-flex flex-wrap gap-2 mt-5 pt-4 border-t">
          <span class="text-caption text-medium-emphasis align-self-center me-2 font-weight-medium">Quick jump:</span>
          <VBtn
            v-for="link in quickLinks"
            :key="link.title"
            :to="link.to"
            size="small"
            variant="outlined"
            :color="link.color"
            :prepend-icon="link.icon"
          >
            {{ link.title }}
          </VBtn>
        </div>
      </VCardText>
    </VCard>

    <ErrorState :error="error" @retry="load" />

    <VRow v-if="loading && !data">
      <VCol v-for="i in 3" :key="i" cols="12" md="4">
        <VSkeletonLoader type="article" class="rounded-xl border" />
      </VCol>
    </VRow>

    <template v-else-if="data">
      <!-- Domain KPI Cards -->
      <VRow v-if="domainCards.length">
        <VCol v-for="card in domainCards" :key="card.key" cols="12" md="4">
          <VCard class="h-100 admin-card-interactive d-flex flex-column">
            <VCardText class="pa-5 d-flex flex-column flex-grow-1">
              <div class="d-flex align-start justify-space-between gap-3 mb-4">
                <div class="d-flex align-center gap-3">
                  <VAvatar :color="card.color" variant="tonal" size="44" rounded="lg">
                    <VIcon :icon="card.icon" size="22" />
                  </VAvatar>
                  <div>
                    <div class="text-subtitle-1 font-weight-bold lh-1">{{ card.title }}</div>
                    <div class="text-caption text-medium-emphasis mt-1">{{ card.subtitle }}</div>
                  </div>
                </div>
                <VBtn size="x-small" variant="tonal" :color="card.color" append-icon="ri-arrow-right-line" :to="{ name: card.link }">
                  Open
                </VBtn>
              </div>

              <div class="mb-4">
                <div class="text-caption text-medium-emphasis text-uppercase font-weight-semibold tracking-wide">
                  {{ card.headlineLabel }}
                </div>
                <div class="text-h3 font-weight-bold tabular-nums mt-1">
                  {{ card.headlineValue.toLocaleString() }}
                </div>
              </div>

              <!-- Interactive Segmented Ratio Bar -->
              <div class="ratio-bar mb-4" role="img" :aria-label="`${card.title} distribution`">
                <template v-if="segTotal(card.segments) > 0">
                  <div
                    v-for="seg in card.segments"
                    :key="seg.label"
                    class="ratio-bar__seg"
                    :style="{
                      width: `${Math.max(seg.value > 0 ? 4 : 0, (seg.value / segTotal(card.segments)) * 100)}%`,
                      background: seg.color,
                    }"
                  >
                    <VTooltip activator="parent" location="top">
                      {{ seg.label }}: {{ seg.value }} ({{ segPct(seg.value, segTotal(card.segments)) }}%)
                    </VTooltip>
                  </div>
                </template>
                <div v-else class="ratio-bar__empty" />
              </div>

              <!-- Metric Breakdown -->
              <div class="d-flex flex-column gap-2 mt-auto pt-3 border-t">
                <div v-for="row in card.rows" :key="row.label" class="d-flex align-center justify-space-between text-body-2">
                  <span class="d-flex align-center gap-2 text-medium-emphasis">
                    <span class="status-dot" :class="`bg-${row.dot ?? 'primary'}`" />
                    {{ row.label }}
                  </span>
                  <strong class="tabular-nums">{{ row.value.toLocaleString() }}</strong>
                </div>
              </div>
            </VCardText>
          </VCard>
        </VCol>
      </VRow>

      <!-- Member activity (counts only) -->
      <VCard v-if="data?.engagement">
        <div class="d-flex flex-wrap align-center justify-space-between gap-2 px-5 pt-5">
          <div>
            <h5 class="text-h6 font-weight-bold">Member activity</h5>
            <div class="text-caption text-medium-emphasis">How the community is using SathiConnect right now. Counts only.</div>
          </div>
        </div>
        <VCardText>
          <div class="engagement-grid">
            <div v-for="t in engagementTiles" :key="t.key" class="engagement-tile">
              <VAvatar :color="t.color" variant="tonal" rounded size="40">
                <VIcon :icon="t.icon" size="20" />
              </VAvatar>
              <div class="min-w-0">
                <div class="text-h6 font-weight-bold tabular-nums">{{ Number(data.engagement[t.key] ?? 0).toLocaleString() }}</div>
                <div class="text-body-2 font-weight-medium">{{ t.label }}</div>
                <div class="text-caption text-medium-emphasis">{{ t.hint }}</div>
              </div>
            </div>
          </div>
        </VCardText>
      </VCard>

      <!-- Recent Audit Activity -->
      <VCard v-if="data.recent_audit">
        <div class="d-flex flex-wrap align-center justify-space-between gap-3 px-5 py-4 border-b">
          <div class="d-flex align-center gap-3">
            <VAvatar color="primary" variant="tonal" size="38" rounded="lg">
              <VIcon icon="ri-file-shield-2-line" size="20" />
            </VAvatar>
            <div>
              <div class="text-subtitle-1 font-weight-bold">Recent audit trail</div>
              <div class="text-caption text-medium-emphasis">Latest 10 append-only security and moderation events</div>
            </div>
          </div>

          <div class="d-flex flex-wrap align-center gap-2">
            <VBtnToggle v-model="auditActorFilter" density="compact" variant="outlined" color="primary" mandatory>
              <VBtn value="all">All</VBtn>
              <VBtn value="admin">Admin</VBtn>
              <VBtn value="user">User</VBtn>
              <VBtn value="system">System</VBtn>
            </VBtnToggle>
            <VBtn size="small" variant="tonal" append-icon="ri-arrow-right-line" :to="{ name: 'audit' }">
              Full log
            </VBtn>
          </div>
        </div>

        <VTable density="comfortable">
          <thead>
            <tr>
              <th>Event action</th>
              <th>Actor</th>
              <th class="text-end">Occurred (NPT)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(e, i) in filteredAudit" :key="i">
              <td>
                <div class="d-flex align-center gap-2">
                  <span class="status-dot" :class="`bg-${actionColor(e.action)}`" />
                  <code>{{ e.action }}</code>
                </div>
              </td>
              <td>
                <VChip size="x-small" :color="actorColor(e.actor_type)" variant="tonal" class="text-capitalize font-weight-semibold">
                  {{ e.actor_type }}
                </VChip>
              </td>
              <td class="text-end">
                <span class="text-body-2 font-weight-medium">{{ relativeTime(e.occurred_at) }}</span>
                <span class="text-caption text-medium-emphasis ms-2 d-none d-sm-inline tabular-nums">
                  ({{ fmtTime(e.occurred_at) }})
                </span>
              </td>
            </tr>
            <tr v-if="!filteredAudit.length">
              <td colspan="3">
                <TableEmpty icon="ri-file-shield-2-line" title="No recent events" :hint="auditActorFilter === 'all' ? 'Activity will appear here as it happens.' : `Nothing from ${auditActorFilter} accounts lately.`" />
              </td>
            </tr>
          </tbody>
        </VTable>
      </VCard>

      <VAlert v-if="!domainCards.length && !data.recent_audit" type="info" variant="tonal">
        Your role has no dashboard sections. Use the navigation menu or Quick Jump (`Ctrl+K`) to open permitted areas.
      </VAlert>
    </template>
  </div>
</template>

<style scoped lang="scss">
.engagement-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
}

.engagement-tile {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 12px;
  transition: border-color 0.15s ease, transform 0.15s ease;

  &:hover {
    border-color: rgba(var(--v-theme-primary), 0.4);
    transform: translateY(-1px);
  }
}

.dashboard-hero {
  background:
    radial-gradient(620px circle at 100% 0%, rgba(var(--v-theme-primary), 0.1), transparent 60%),
    rgb(var(--v-theme-surface));
}

.lh-1 {
  line-height: 1.2;
}

.tracking-wide {
  letter-spacing: 0.05em;
}

.ratio-bar {
  display: flex;
  gap: 3px;
  block-size: 9px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(var(--v-border-color), 0.5);
}

.ratio-bar__seg {
  block-size: 100%;
  border-radius: 999px;
  transition: width 0.35s ease, opacity 0.15s ease;

  &:hover {
    opacity: 0.82;
  }
}

.ratio-bar__empty {
  width: 100%;
  background: rgba(var(--v-border-color), 0.4);
}

.status-dot {
  inline-size: 8px;
  block-size: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}
</style>
