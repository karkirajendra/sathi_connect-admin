<script setup lang="ts">
import { toApiError, type ApiError } from '@/services/api'
import { useAuthStore } from '@/store/auth'
import MemberPasswordDialog from '@/components/users/MemberPasswordDialog.vue'
import ViewAsMemberDialog from '@/components/users/ViewAsMemberDialog.vue'
import MemberFormDialog from '@/components/users/MemberFormDialog.vue'
import StepUpDialog from '@/components/StepUpDialog.vue'

const route = useRoute()
const auth = useAuthStore()
const { api, run, busy, needsStepUp } = useAdminApi()
const user = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const dialog = ref<'suspend' | 'restore' | 'close' | null>(null)
const editOpen = ref(false)
let pendingReason = ''
const passwordOpen = ref(false)
const viewAsOpen = ref(false)
const tab = ref('profile')

const identityCases = ref<Record<string, any>[]>([])

const load = async () => {
  error.value = null
  try { user.value = (await api.get(`/users/${route.params.id}`)).data.data }
  catch (e) { error.value = toApiError(e) }
  if (auth.can('identity.review')) {
    try { identityCases.value = (await api.get(`/users/${route.params.id}/identity-verifications`)).data.data }
    catch { identityCases.value = [] }
  }
}
onMounted(load)
watch(() => route.params.id, () => { user.value = null; load() })

const messages = {
  suspend: 'Account suspended. Sessions revoked and future hosting cancelled.',
  restore: 'Account restored.',
  close: 'Account deleted (closed). History is kept for moderation.',
}
const act = async (reason: string) => {
  const action = dialog.value!
  pendingReason = reason
  const ok = await run(
    () => action === 'close'
      ? api.delete(`/users/${route.params.id}`, { data: { reason } })
      : api.post(`/users/${route.params.id}/${action}`, { reason }),
    messages[action],
  )
  if (ok) { dialog.value = null; await load() }
}
// Deleting needs a fresh 2FA code; retry once it is confirmed.
const retryAfterStepUp = () => { if (dialog.value) act(pendingReason) }

const tz = 'Asia/Kathmandu'
const fmt = (d: string | null) => d ? new Date(d).toLocaleString('en-GB', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }) : '—'
const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-GB', { timeZone: tz, dateStyle: 'medium' }) : '—'
const fmtRange = (a: string, b: string) => {
  const day = new Date(a).toLocaleDateString('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' })
  const t = (x: string) => new Date(x).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' })
  return `${day} · ${t(a)}–${t(b)}`
}
const ago = (iso: string | null) => {
  if (!iso) return 'never'
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 120) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} days ago`
}
const money = (minor: number | null, cur = 'NPR') => minor == null ? 'No limit' : `${cur} ${(minor / 100).toLocaleString()}`
const label = (s: string | null | undefined) => s ? s.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()) : ''
const initials = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

const status = computed(() => user.value?.closed ? 'closed' : (user.value?.is_active ? 'active' : 'suspended'))
const identity = computed(() => user.value?.identity_verified_at ? 'approved' : (user.value?.identity_pending ? 'pending' : 'unverified'))
const online = computed(() => {
  const seen = user.value?.last_seen_at
  return seen ? Date.now() - new Date(seen).getTime() < 10 * 60_000 : false
})

const stats = computed(() => {
  const s = user.value?.stats ?? {}
  const c = user.value?.counts ?? {}
  return [
    { label: 'Hosted', value: s.hosted ?? 0, sub: `${s.hosted_completed ?? 0} completed`, icon: 'ri-flag-2-line', color: 'primary' },
    { label: 'Joined', value: s.joined ?? 0, sub: 'as participant', icon: 'ri-group-line', color: 'info' },
    { label: 'Rides offered', value: s.rides_offered ?? 0, sub: `${s.seats_booked ?? 0} seats booked`, icon: 'ri-steering-2-line', color: 'success' },
    { label: 'Connections', value: s.connections ?? 0, sub: `blocked by ${s.blocked_by ?? 0}`, icon: 'ri-team-line', color: 'secondary' },
    { label: 'Rating', value: s.rating != null ? `${s.rating} ★` : '—', sub: `${s.reviews ?? 0} reviews`, icon: 'ri-star-line', color: 'warning' },
    { label: 'Reports against', value: c.reports_against ?? 0, sub: `${c.reports_filed ?? 0} filed by them`, icon: 'ri-alarm-warning-line', color: (c.reports_against ?? 0) > 0 ? 'error' : 'secondary' },
  ]
})

const canManage = computed(() => user.value && !user.value.closed)
</script>

<template>
  <div>
    <VBtn variant="text" prepend-icon="ri-arrow-left-line" class="mb-4" :to="{ name: 'users' }">All users</VBtn>
    <ErrorState :error="error" @retry="load" />

    <template v-if="user">
      <!-- Header -->
      <VCard class="member-hero mb-6">
        <div class="member-hero__band" />
        <VCardText class="pt-0">
          <div class="d-flex flex-wrap align-end gap-5 member-hero__row">
            <div class="position-relative">
              <VAvatar size="104" class="member-hero__avatar" color="primary" variant="tonal">
                <VImg v-if="user.avatar_url" :src="user.avatar_url" :alt="user.full_name" cover />
                <span v-else class="text-h4 font-weight-bold">{{ initials(user.full_name) }}</span>
              </VAvatar>
              <span v-if="online" class="member-hero__online" title="Online in the last 10 minutes" />
            </div>

            <div class="flex-grow-1 min-w-0 pb-1">
              <div class="d-flex flex-wrap align-center gap-2">
                <h4 class="text-h4 font-weight-bold text-truncate">{{ user.full_name }}</h4>
                <StatusChip :status="status" />
              </div>
              <div class="text-body-1 text-medium-emphasis">@{{ user.username }} · {{ user.email }}</div>
              <div class="d-flex flex-wrap gap-2 mt-3">
                <VChip size="small" :color="identity === 'approved' ? 'success' : identity === 'pending' ? 'warning' : 'secondary'" variant="tonal" prepend-icon="ri-id-card-line">
                  {{ identity === 'approved' ? 'ID verified' : identity === 'pending' ? 'ID under review' : 'ID not verified' }}
                </VChip>
                <VChip size="small" :color="user.email_verified ? 'success' : 'secondary'" variant="tonal" prepend-icon="ri-mail-check-line">
                  {{ user.email_verified ? 'Email verified' : 'Email unverified' }}
                </VChip>
                <VChip size="small" :color="user.is_mfa_enabled ? 'success' : 'secondary'" variant="tonal" prepend-icon="ri-shield-keyhole-line">
                  {{ user.is_mfa_enabled ? '2FA on' : '2FA off' }}
                </VChip>
                <VChip v-if="user.password_must_change" size="small" color="warning" variant="tonal" prepend-icon="ri-key-2-line">Must change password</VChip>
                <VChip v-if="user.profile?.area" size="small" variant="tonal" prepend-icon="ri-map-pin-line">{{ user.profile.area }}</VChip>
              </div>
            </div>

            <div v-if="canManage" class="d-flex flex-wrap gap-2 pb-1">
              <VBtn v-if="auth.can('users.impersonate') && user.is_active" color="info" variant="flat" prepend-icon="ri-login-box-line" @click="viewAsOpen = true">Login as member</VBtn>
              <VBtn v-if="auth.can('users.manage')" color="primary" variant="tonal" prepend-icon="ri-edit-line" @click="editOpen = true">Edit</VBtn>
              <VBtn v-if="auth.can('users.password')" color="warning" variant="tonal" prepend-icon="ri-key-2-line" @click="passwordOpen = true">Change password</VBtn>
              <template v-if="auth.can('users.suspend')">
                <VBtn v-if="user.is_active" color="error" variant="tonal" prepend-icon="ri-forbid-line" @click="dialog = 'suspend'">Suspend</VBtn>
                <VBtn v-else color="success" variant="tonal" prepend-icon="ri-refresh-line" @click="dialog = 'restore'">Restore</VBtn>
              </template>
              <VBtn v-if="auth.can('users.manage')" color="error" variant="text" prepend-icon="ri-delete-bin-line" @click="dialog = 'close'">Delete</VBtn>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-x-8 gap-y-2 mt-5 text-body-2 text-medium-emphasis">
            <span><VIcon icon="ri-calendar-line" size="16" class="me-1" />Joined {{ fmtDate(user.created_at) }}</span>
            <span><VIcon icon="ri-login-circle-line" size="16" class="me-1" />Last sign-in {{ ago(user.last_login_at) }}</span>
            <span><VIcon icon="ri-pulse-line" size="16" class="me-1" />Last seen {{ ago(user.last_seen_at) }}</span>
            <span><VIcon icon="ri-hashtag" size="16" class="me-1" />Member #{{ user.id }}</span>
          </div>
        </VCardText>
      </VCard>

      <!-- Stats -->
      <div class="stat-strip mb-6">
        <VCard v-for="s in stats" :key="s.label">
          <VCardText class="d-flex align-center gap-3">
            <VAvatar :color="s.color" variant="tonal" rounded size="42"><VIcon :icon="s.icon" size="22" /></VAvatar>
            <div class="min-w-0">
              <div class="text-h5 font-weight-bold tabular-nums">{{ s.value }}</div>
              <div class="text-body-2 font-weight-medium">{{ s.label }}</div>
              <div class="text-caption text-medium-emphasis text-truncate">{{ s.sub }}</div>
            </div>
          </VCardText>
        </VCard>
      </div>

      <VCard>
        <VTabs v-model="tab" class="px-2 border-b" show-arrows>
          <VTab value="profile" prepend-icon="ri-user-3-line">Profile</VTab>
          <VTab value="plans" prepend-icon="ri-calendar-event-line">Plans &amp; rides</VTab>
          <VTab value="trust" prepend-icon="ri-shield-star-line">Trust &amp; safety</VTab>
          <VTab v-if="auth.can('identity.review')" value="identity" prepend-icon="ri-id-card-line">Identity</VTab>
          <VTab value="account" prepend-icon="ri-settings-4-line">Account</VTab>
        </VTabs>

        <VWindow v-model="tab">
          <!-- Profile -->
          <VWindowItem value="profile">
            <VCardText>
              <VRow>
                <VCol cols="12" md="7">
                  <div class="section-label">About</div>
                  <p v-if="user.profile?.bio" class="text-body-1 mb-6" style="white-space: pre-line">{{ user.profile.bio }}</p>
                  <p v-else class="text-medium-emphasis mb-6">No bio written yet.</p>

                  <div class="section-label">Interests</div>
                  <div class="d-flex flex-wrap gap-2 mb-6">
                    <VChip v-for="i in user.profile?.interests ?? []" :key="i" size="small" color="primary" variant="tonal">{{ i }}</VChip>
                    <span v-if="!user.profile?.interests?.length" class="text-medium-emphasis">None chosen</span>
                  </div>

                  <div class="section-label">Favourite activity types</div>
                  <div class="d-flex flex-wrap gap-2 mb-6">
                    <VChip v-for="c in user.profile?.categories ?? []" :key="c" size="small" color="info" variant="tonal">{{ c }}</VChip>
                    <span v-if="!user.profile?.categories?.length" class="text-medium-emphasis">None chosen</span>
                  </div>

                  <div class="section-label">Upcoming free time</div>
                  <VList v-if="user.profile?.availability?.length" density="compact" class="py-0">
                    <VListItem v-for="(a, i) in user.profile.availability" :key="i" prepend-icon="ri-time-line" :title="fmtRange(a.starts_at, a.ends_at)" />
                  </VList>
                  <span v-else class="text-medium-emphasis">No availability shared</span>
                </VCol>
                <VCol cols="12" md="5">
                  <VCard variant="tonal" color="primary" class="pa-1">
                    <VList density="comfortable" bg-color="transparent">
                      <VListItem prepend-icon="ri-medal-line" title="Experience" :subtitle="label(user.profile?.experience_level) || 'Not set'" />
                      <VListItem prepend-icon="ri-map-pin-2-line" title="Area" :subtitle="user.profile?.area ? `${user.profile.area}${user.profile.district ? `, ${user.profile.district}` : ''}` : 'Not set'" />
                      <VListItem prepend-icon="ri-eye-line" title="Shows area to others" :subtitle="user.profile?.show_area ? 'Yes' : 'No'" />
                      <VListItem prepend-icon="ri-focus-3-line" title="Search radius" :subtitle="user.profile?.radius_km ? `${user.profile.radius_km} km` : 'Default'" />
                      <VListItem prepend-icon="ri-money-rupee-circle-line" title="Budget per plan" :subtitle="money(user.profile?.budget_max_minor, user.profile?.currency)" />
                      <VListItem prepend-icon="ri-user-search-line" title="Find Sathi discovery" :subtitle="user.discovery_enabled ? 'Opted in' : 'Hidden from suggestions'" />
                    </VList>
                  </VCard>
                </VCol>
              </VRow>
            </VCardText>
          </VWindowItem>

          <!-- Plans & rides -->
          <VWindowItem value="plans">
            <VTable v-if="user.recent_plans?.length" class="text-no-wrap">
              <thead><tr><th>Plan</th><th>Type</th><th>Role</th><th>Starts</th><th>Status</th><th /></tr></thead>
              <tbody>
                <tr v-for="p in user.recent_plans" :key="p.id">
                  <td class="font-weight-medium">{{ p.title }}</td>
                  <td>
                    <VChip size="x-small" variant="tonal" :color="p.kind === 'ride' ? 'success' : 'info'" :prepend-icon="p.kind === 'ride' ? 'ri-car-line' : 'ri-map-pin-user-line'">
                      {{ p.kind === 'ride' ? 'Ride' : p.category ?? 'Activity' }}
                    </VChip>
                  </td>
                  <td class="text-capitalize">{{ p.role }}</td>
                  <td>{{ fmt(p.starts_at) }}</td>
                  <td><StatusChip :status="p.status" /></td>
                  <td class="text-end">
                    <VBtn v-if="auth.can('activities.moderate')" size="small" variant="text" icon="ri-arrow-right-s-line" :to="{ name: 'activity', params: { id: p.id } }" :aria-label="`Open ${p.title}`" />
                  </td>
                </tr>
              </tbody>
            </VTable>
            <VCardText v-else class="empty">
              <VIcon icon="ri-calendar-close-line" size="36" class="mb-2" />
              <div>Hasn't hosted or joined any plans yet.</div>
            </VCardText>
          </VWindowItem>

          <!-- Trust & safety -->
          <VWindowItem value="trust">
            <VCardText>
              <VRow>
                <VCol cols="12" md="6">
                  <div class="section-label">Latest reviews about them</div>
                  <div v-if="user.recent_reviews?.length" class="d-flex flex-column gap-3">
                    <div v-for="r in user.recent_reviews" :key="r.id" class="review">
                      <div class="d-flex align-center justify-space-between gap-2">
                        <VRating :model-value="r.rating" readonly density="compact" size="small" color="warning" />
                        <StatusChip v-if="r.status !== 'visible'" :status="r.status" />
                      </div>
                      <p v-if="r.comment" class="text-body-2 my-1">“{{ r.comment }}”</p>
                      <div class="text-caption text-medium-emphasis">@{{ r.reviewer }} · {{ fmtDate(r.created_at) }}</div>
                    </div>
                  </div>
                  <span v-else class="text-medium-emphasis">No reviews yet.</span>
                </VCol>
                <VCol cols="12" md="6">
                  <div class="section-label">Safety signals</div>
                  <VList density="compact" class="py-0 mb-4">
                    <VListItem prepend-icon="ri-alarm-warning-line" title="Reports against them" :subtitle="String(user.counts?.reports_against ?? 0)" />
                    <VListItem prepend-icon="ri-flag-line" title="Reports they filed" :subtitle="String(user.counts?.reports_filed ?? 0)" />
                    <VListItem prepend-icon="ri-user-forbid-line" title="Blocked by others" :subtitle="String(user.stats?.blocked_by ?? 0)" />
                    <VListItem prepend-icon="ri-forbid-2-line" title="People they blocked" :subtitle="String(user.stats?.blocks_made ?? 0)" />
                  </VList>
                </VCol>
              </VRow>
              <div class="section-label mt-2">Moderation history</div>
              <VTable density="compact">
                <thead><tr><th>Action</th><th>Reason</th><th>By</th><th>When</th></tr></thead>
                <tbody>
                  <tr v-for="m in user.moderation_history" :key="m.id"><td class="text-capitalize">{{ m.action.replace(/_/g, ' ') }}</td><td>{{ m.reason }}</td><td>Staff #{{ m.admin.id }}</td><td>{{ fmt(m.occurred_at) }}</td></tr>
                  <tr v-if="!user.moderation_history.length"><td colspan="4" class="text-medium-emphasis">No moderation actions.</td></tr>
                </tbody>
              </VTable>
            </VCardText>
          </VWindowItem>

          <!-- Identity -->
          <VWindowItem v-if="auth.can('identity.review')" value="identity">
            <VCardText class="text-body-2 text-medium-emphasis pb-0">Documents and family details open in the case view (audited).</VCardText>
            <VList v-if="identityCases.length" density="compact">
              <VListItem v-for="c in identityCases" :key="c.id" :to="{ name: 'identity-verification', params: { id: c.id } }" :title="`Case #${c.id} · ${c.document_type.replace(/_/g, ' ')}`" :subtitle="`Submitted ${fmt(c.submitted_at)}${c.rejection_reason ? ` · ${c.rejection_reason}` : ''}`" prepend-icon="ri-file-user-line">
                <template #append><StatusChip :status="c.status" /></template>
              </VListItem>
            </VList>
            <VCardText v-else class="empty">
              <VIcon icon="ri-id-card-line" size="36" class="mb-2" />
              <div>No documents submitted yet.</div>
            </VCardText>
          </VWindowItem>

          <!-- Account -->
          <VWindowItem value="account">
            <VCardText>
              <VRow>
                <VCol cols="12" md="6">
                  <VList density="compact" class="py-0">
                    <VListItem prepend-icon="ri-user-line" title="Legal name" :subtitle="[user.first_name, user.middle_name, user.last_name].filter(Boolean).join(' ')" />
                    <VListItem prepend-icon="ri-phone-line" title="Mobile" :subtitle="user.mobile || 'Not provided'" />
                    <VListItem prepend-icon="ri-mail-line" title="Email" :subtitle="`${user.email} · ${user.email_verified ? 'verified (mailbox only)' : 'not verified'}`" />
                    <VListItem prepend-icon="ri-user-star-line" title="Adult (18+)" :subtitle="user.adult_confirmed ? 'Confirmed (self-declared)' : 'Not confirmed'" />
                    <VListItem prepend-icon="ri-id-card-line" title="Identity" :subtitle="user.identity_verified_at ? `Verified by staff · ${fmt(user.identity_verified_at)}` : (user.identity_pending ? 'Documents waiting for review' : 'Not verified')" />
                  </VList>
                </VCol>
                <VCol cols="12" md="6">
                  <VList density="compact" class="py-0">
                    <VListItem prepend-icon="ri-shield-keyhole-line" title="Two-factor sign-in" :subtitle="user.is_mfa_enabled ? 'Enabled' : 'Off'" />
                    <VListItem prepend-icon="ri-key-2-line" title="Password last changed" :subtitle="user.password_changed_at ? fmt(user.password_changed_at) : 'Since sign-up'">
                      <template v-if="user.password_must_change" #append><VChip size="x-small" color="warning" variant="tonal">Must change</VChip></template>
                    </VListItem>
                    <VListItem prepend-icon="ri-smartphone-line" title="Push notification devices" :subtitle="String(user.stats?.devices ?? 0)" />
                    <VListItem prepend-icon="ri-mail-open-line" title="Weekly email" :subtitle="user.stats?.weekly_digest ? 'Subscribed' : 'Off'" />
                    <VListItem prepend-icon="ri-login-circle-line" title="Last sign-in" :subtitle="fmt(user.last_login_at)" />
                  </VList>
                </VCol>
              </VRow>
              <VAlert type="info" variant="tonal" density="compact" class="mt-4" icon="ri-lock-2-line">
                Passwords, two-factor secrets and private messages are never shown here.
              </VAlert>
            </VCardText>
          </VWindowItem>
        </VWindow>
      </VCard>
    </template>
    <div v-else-if="!error">
      <VSkeletonLoader type="card-avatar" class="mb-6" />
      <VSkeletonLoader type="table" />
    </div>

    <ReasonDialog
      :model-value="dialog !== null" :title="{ suspend: 'Suspend this account?', restore: 'Restore this account?', close: 'Delete this account?' }[dialog ?? 'suspend']"
      :confirm-text="{ suspend: 'Suspend', restore: 'Restore', close: 'Delete account' }[dialog ?? 'suspend']" :color="dialog === 'restore' ? 'success' : 'error'" :loading="busy"
      @update:model-value="v => !v && (dialog = null)" @confirm="act"
    >
      <p v-if="dialog === 'suspend'">All sessions end immediately, future hosted activities are cancelled and future seats are released. History is kept.</p>
      <p v-else-if="dialog === 'restore'">The account can sign in again. Cancelled activities and bookings are not restored.</p>
      <p v-else>The member is signed out and can no longer sign in. Their future plans are cancelled, seats released and connections ended. History stays for moderation and the audit log. This cannot be undone from the portal.</p>
    </ReasonDialog>
    <MemberPasswordDialog v-if="user" v-model="passwordOpen" :user-id="user.id" :email="user.email" :name="user.full_name" @done="load" />
    <ViewAsMemberDialog v-if="user" v-model="viewAsOpen" :user-id="user.id" :name="user.full_name" />
    <MemberFormDialog v-if="user" v-model="editOpen" :member="user as any" @saved="load" />
    <StepUpDialog v-model="needsStepUp" @confirmed="retryAfterStepUp" />
  </div>
</template>

<style scoped lang="scss">
.member-hero {
  overflow: hidden;

  &__band {
    block-size: 96px;
    background:
      radial-gradient(circle at 85% 20%, rgba(var(--v-theme-warning), 0.25), transparent 45%),
      linear-gradient(120deg, rgb(var(--v-theme-primary)) 0%, rgba(var(--v-theme-primary), 0.65) 100%);
  }

  &__row {
    margin-block-start: -44px;
  }

  &__avatar {
    border: 4px solid rgb(var(--v-theme-surface));
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
  }

  &__online {
    position: absolute;
    inset-block-end: 8px;
    inset-inline-end: 8px;
    block-size: 16px;
    inline-size: 16px;
    border: 3px solid rgb(var(--v-theme-surface));
    border-radius: 50%;
    background: rgb(var(--v-theme-success));
  }
}

.stat-strip {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
}

.section-label {
  margin-block-end: 8px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.review {
  padding: 12px 14px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 10px;
}

.empty {
  padding-block: 40px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  text-align: center;
}
</style>
