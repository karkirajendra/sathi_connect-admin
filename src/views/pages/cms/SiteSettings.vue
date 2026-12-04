<script setup lang="ts">
import { toApiError, type ApiError } from '@/services/api'
import MapPicker from '@/components/MapPicker.vue'
import { useToastStore } from '@/store/toast'

/** Site settings (settings.manage). Each tab saves only its own fields. */
const { api, run, busy } = useAdminApi()
const tab = ref('general')
const form = ref<Record<string, any> | null>(null)
const error = ref<ApiError | null>(null)
const fieldErrors = ref<Record<string, string[]>>({})

const load = async () => {
  error.value = null
  try { form.value = (await api.get('/site-settings')).data.data }
  catch (e) { error.value = toApiError(e) }
}
onMounted(load)

const groups: Record<string, string[]> = {
  general: ['site_name', 'tagline', 'description', 'copyright_text', 'registration_open', 'announcement'],
  contact: ['contact_email', 'contact_phone', 'support_phone', 'address', 'facebook_url', 'instagram_url', 'tiktok_url', 'youtube_url', 'x_url', 'linkedin_url', 'whatsapp_number', 'viber_number'],
  seo: ['seo_title', 'seo_description', 'seo_keywords', 'cookie_notice_enabled', 'cookie_notice_text'],
  map: ['map_tile_url', 'map_attribution', 'map_default_lat', 'map_default_lng', 'map_default_zoom', 'near_me_enabled', 'near_me_radius_km', 'place_search_enabled'],
}

const save = async (group: string) => {
  if (!form.value) return
  fieldErrors.value = {}
  const payload = Object.fromEntries(groups[group].map(k => [k, form.value![k] === '' ? null : form.value![k]]))
  try {
    busy.value = true
    form.value = (await api.put('/site-settings', payload)).data.data
    useToastStore().success('Settings saved.')
  }
  catch (e) {
    const err = toApiError(e)
    fieldErrors.value = err.errors
    useToastStore().error(Object.values(err.errors)[0]?.[0] ?? err.message)
  }
  finally { busy.value = false }
}

const upload = async (slot: 'logo' | 'footer_logo' | 'favicon', files: File | File[] | null) => {
  const file = Array.isArray(files) ? files[0] : files
  if (!file) return
  const body = new FormData()
  body.append('image', file)
  const res = await run(() => api.post(`/site-settings/images/${slot}`, body), 'Image updated.')
  if (res) form.value = res.data.data
}
const removeImage = async (slot: string) => {
  const res = await run(() => api.delete(`/site-settings/images/${slot}`), 'Image removed.')
  if (res) form.value = res.data.data
}

const err = (k: string) => fieldErrors.value[k]?.[0]
const center = computed<[number, number]>(() => [Number(form.value?.map_default_lat ?? 27.7), Number(form.value?.map_default_lng ?? 85.32)])
const pickCenter = (p: [number, number], zoom: number) => {
  if (!form.value) return
  form.value.map_default_lat = p[0]
  form.value.map_default_lng = p[1]
  form.value.map_default_zoom = Math.min(18, Math.max(3, zoom))
}
const images = [
  { slot: 'logo', key: 'logo_url', label: 'Header logo', hint: 'PNG/JPG/WebP, transparent PNG works best. Shown in the site header.' },
  { slot: 'footer_logo', key: 'footer_logo_url', label: 'Footer logo', hint: 'Optional. Falls back to the header logo.' },
  { slot: 'favicon', key: 'favicon_url', label: 'Favicon', hint: 'Square image; resized to 256×256 PNG.' },
] as const
</script>

<template>
  <div>
    <ErrorState :error="error" @retry="load" />
    <VCard v-if="form" title="Site settings" subtitle="Public website configuration. Secrets (mail, storage, keys) are never stored here — they stay in the server .env.">
      <VTabs v-model="tab" class="px-4">
        <VTab value="general" prepend-icon="ri-settings-3-line">General</VTab>
        <VTab value="contact" prepend-icon="ri-contacts-line">Contact & social</VTab>
        <VTab value="branding" prepend-icon="ri-image-line">Branding</VTab>
        <VTab value="seo" prepend-icon="ri-search-eye-line">SEO & notices</VTab>
        <VTab value="map" prepend-icon="ri-map-2-line">Map & location</VTab>
      </VTabs>
      <VDivider />
      <VWindow v-model="tab">
        <VWindowItem value="general">
          <VCardText>
            <VRow>
              <VCol cols="12" md="6"><VTextField v-model="form.site_name" label="Site name" counter="80" maxlength="80" :error-messages="err('site_name')" /></VCol>
              <VCol cols="12" md="6"><VTextField v-model="form.tagline" label="Tagline" counter="160" maxlength="160" :error-messages="err('tagline')" /></VCol>
              <VCol cols="12"><VTextarea v-model="form.description" label="Short description (footer, meta fallback)" rows="2" counter="500" maxlength="500" :error-messages="err('description')" /></VCol>
              <VCol cols="12" md="6"><VTextField v-model="form.copyright_text" label="Copyright text" placeholder="© 2026 SathiConnect" counter="160" maxlength="160" /></VCol>
              <VCol cols="12" md="6"><VTextField v-model="form.announcement" label="Announcement bar (optional)" counter="300" maxlength="300" hint="Shown at the top of public pages. Leave empty to hide." persistent-hint /></VCol>
              <VCol cols="12"><VSwitch v-model="form.registration_open" color="primary" label="Allow new member sign-ups" hint="When off, the register page shows a notice and the API refuses registrations." persistent-hint /></VCol>
            </VRow>
          </VCardText>
          <VCardActions><VSpacer /><VBtn color="primary" variant="flat" :loading="busy" @click="save('general')">Save general</VBtn></VCardActions>
        </VWindowItem>

        <VWindowItem value="contact">
          <VCardText>
            <VRow>
              <VCol cols="12" md="6"><VTextField v-model="form.contact_email" label="Contact email" type="email" :error-messages="err('contact_email')" /></VCol>
              <VCol cols="12" md="3"><VTextField v-model="form.contact_phone" label="Phone" /></VCol>
              <VCol cols="12" md="3"><VTextField v-model="form.support_phone" label="Support phone" /></VCol>
              <VCol cols="12"><VTextField v-model="form.address" label="Address" /></VCol>
              <VCol v-for="s in ['facebook', 'instagram', 'tiktok', 'youtube', 'x', 'linkedin']" :key="s" cols="12" md="4">
                <VTextField v-model="form[`${s}_url`]" :label="`${s === 'x' ? 'X (Twitter)' : s.charAt(0).toUpperCase() + s.slice(1)} URL`" placeholder="https://" :error-messages="err(`${s}_url`)" />
              </VCol>
              <VCol cols="12" md="6"><VTextField v-model="form.whatsapp_number" label="WhatsApp number" placeholder="+97798XXXXXXXX" :error-messages="err('whatsapp_number')" /></VCol>
              <VCol cols="12" md="6"><VTextField v-model="form.viber_number" label="Viber number" :error-messages="err('viber_number')" /></VCol>
            </VRow>
          </VCardText>
          <VCardActions><VSpacer /><VBtn color="primary" variant="flat" :loading="busy" @click="save('contact')">Save contact</VBtn></VCardActions>
        </VWindowItem>

        <VWindowItem value="branding">
          <VCardText>
            <VRow>
              <VCol v-for="img in images" :key="img.slot" cols="12" md="4">
                <VCard variant="outlined">
                  <div class="d-flex align-center justify-center bg-subtle" style="block-size: 140px">
                    <VImg v-if="form[img.key]" :src="form[img.key]" max-height="110" max-width="220" contain />
                    <span v-else class="text-medium-emphasis text-caption">Default SathiConnect mark</span>
                  </div>
                  <VCardText>
                    <div class="font-weight-medium mb-1">{{ img.label }}</div>
                    <div class="text-caption text-medium-emphasis mb-3">{{ img.hint }}</div>
                    <VFileInput accept="image/png,image/jpeg,image/webp" density="compact" label="Upload" prepend-icon="" prepend-inner-icon="ri-upload-2-line" hide-details @update:model-value="f => upload(img.slot, f)" />
                  </VCardText>
                  <VCardActions v-if="form[img.key]"><VBtn size="small" color="error" variant="text" @click="removeImage(img.slot)">Remove</VBtn></VCardActions>
                </VCard>
              </VCol>
            </VRow>
          </VCardText>
        </VWindowItem>

        <VWindowItem value="seo">
          <VCardText>
            <VRow>
              <VCol cols="12" md="6"><VTextField v-model="form.seo_title" label="Default page title" counter="120" maxlength="120" /></VCol>
              <VCol cols="12" md="6"><VTextField v-model="form.seo_keywords" label="Keywords (comma separated)" counter="255" maxlength="255" /></VCol>
              <VCol cols="12"><VTextarea v-model="form.seo_description" label="Meta description" rows="2" counter="300" maxlength="300" /></VCol>
              <VCol cols="12"><VSwitch v-model="form.cookie_notice_enabled" color="primary" label="Show cookie notice on public pages" hide-details /></VCol>
              <VCol cols="12"><VTextarea v-model="form.cookie_notice_text" label="Cookie notice text" rows="2" counter="500" maxlength="500" :disabled="!form.cookie_notice_enabled" /></VCol>
            </VRow>
          </VCardText>
          <VCardActions><VSpacer /><VBtn color="primary" variant="flat" :loading="busy" @click="save('seo')">Save SEO & notices</VBtn></VCardActions>
        </VWindowItem>

        <VWindowItem value="map">
          <VCardText>
            <VRow>
              <VCol cols="12" md="5">
                <VTextField v-model="form.map_tile_url" label="Tile URL" :error-messages="err('map_tile_url')" :hint="`Allowed hosts: ${(form.allowed_tile_hosts || []).join(', ')}`" persistent-hint class="mb-4" />
                <VTextField v-model="form.map_attribution" label="Attribution" :error-messages="err('map_attribution')" hint="Required by the tile provider's licence." persistent-hint class="mb-4" />
                <VRow dense>
                  <VCol cols="6"><VTextField v-model.number="form.map_default_lat" label="Default latitude" type="number" step="0.000001" :error-messages="err('map_default_lat')" /></VCol>
                  <VCol cols="6"><VTextField v-model.number="form.map_default_lng" label="Default longitude" type="number" step="0.000001" :error-messages="err('map_default_lng')" /></VCol>
                  <VCol cols="12"><VSlider v-model="form.map_default_zoom" label="Default zoom" :min="3" :max="18" :step="1" thumb-label hide-details /></VCol>
                </VRow>
                <VDivider class="my-4" />
                <VSwitch v-model="form.near_me_enabled" color="primary" label="Offer “Near me” to members" hint="The browser asks permission once; the location is used only on the device to sort nearby places and is never stored." persistent-hint />
                <VSlider v-model="form.near_me_radius_km" class="mt-4" label="Near-me radius (km)" :min="1" :max="50" :step="1" thumb-label :disabled="!form.near_me_enabled" hide-details />
                <VSwitch v-model="form.place_search_enabled" class="mt-4" color="primary" label="Place search on member maps" hint="Members can search towns and landmarks on maps. Searches go through this server to OpenStreetMap Nominatim; they are cached but never stored with the member or logged." persistent-hint />
              </VCol>
              <VCol cols="12" md="7">
                <div class="text-caption text-medium-emphasis mb-2">Click the map to set the default centre (Kathmandu Valley by default).</div>
                <MapPicker searchable :center="center" :zoom="form.map_default_zoom" :tile-url="form.map_tile_url" :attribution="form.map_attribution" :picked="center" height="380px" @pick="pickCenter" />
              </VCol>
            </VRow>
          </VCardText>
          <VCardActions><VSpacer /><VBtn color="primary" variant="flat" :loading="busy" @click="save('map')">Save map settings</VBtn></VCardActions>
        </VWindowItem>
      </VWindow>
    </VCard>
    <VSkeletonLoader v-else-if="!error" type="heading, divider, list-item-two-line@4, actions" class="rounded-lg border" aria-label="Loading settings" />
  </div>
</template>
