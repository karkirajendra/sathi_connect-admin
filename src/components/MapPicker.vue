<script setup lang="ts">
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { api } from '@/services/api'

/**
 * OpenStreetMap (Leaflet) picker. Click to choose a point; emits [lat, lng]
 * and the current zoom. Uses circle markers (no bundled marker images).
 * Tile URL/attribution come from site settings (host allowlisted server-side).
 *
 * `searchable` adds a place search box (GET /admin/geo/places, a server-side
 * geocoder proxy): choosing a result moves the map there and picks that point.
 */
const props = withDefaults(defineProps<{
  center: [number, number]
  zoom?: number
  tileUrl?: string
  attribution?: string
  height?: string
  picked?: [number, number] | null
  searchable?: boolean
}>(), {
  zoom: 12,
  tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
  height: '320px',
  picked: null,
  searchable: false,
})

const emit = defineEmits<{ pick: [point: [number, number], zoom: number]; zoom: [zoom: number]; place: [place: Place] }>()

interface Place { name: string; detail: string; lat: number; lng: number; kind: string }

const query = ref('')
const results = ref<Place[]>([])
const searching = ref(false)
const searchNote = ref<string | null>(null)
let timer: ReturnType<typeof setTimeout> | null = null
let controller: AbortController | null = null

watch(query, value => {
  const q = (value ?? '').trim()
  if (timer) clearTimeout(timer)
  controller?.abort()
  searchNote.value = null
  if (q.length < 3) { results.value = []; searching.value = false; return }
  searching.value = true
  timer = setTimeout(async () => {
    controller = new AbortController()
    try {
      const { data } = await api.get<{ data: Place[]; meta: { available: boolean } }>('/geo/places', { params: { q }, signal: controller.signal })
      results.value = data.data
      if (!data.meta.available) searchNote.value = 'Place search is busy — try again in a moment.'
      else if (!data.data.length) searchNote.value = 'No places found.'
    }
    catch (e) {
      if ((e as { name?: string }).name !== 'CanceledError') searchNote.value = 'Place search is not available right now.'
    }
    finally { searching.value = false }
  }, 450)
})

const choosePlace = (place: Place) => {
  const point: [number, number] = [place.lat, place.lng]
  map?.flyTo(point, 16, { duration: 0.6 })
  placeMarker(point)
  emit('pick', point, 16)
  emit('place', place)
  results.value = []
  searchNote.value = null
}

// The admin page sends no Referer cross-site (<meta name="referrer" content="same-origin">),
// but OpenStreetMap's tile servers answer 403 "Access blocked" without one. Tiles alone
// send just the origin (no path or query), as the tile usage policy asks.
const TILE_REFERRER = 'strict-origin-when-cross-origin'

const el = ref<HTMLElement | null>(null)
let map: L.Map | null = null
let tiles: L.TileLayer | null = null
let marker: L.CircleMarker | null = null

const placeMarker = (point: [number, number] | null) => {
  if (!map) return
  if (!point) { marker?.remove(); marker = null; return }
  if (!marker) marker = L.circleMarker(point, { radius: 9, color: '#0f766e', weight: 3, fillColor: '#14b8a6', fillOpacity: 0.6 }).addTo(map)
  else marker.setLatLng(point)
}

onMounted(() => {
  if (!el.value) return
  map = L.map(el.value, { scrollWheelZoom: false }).setView(props.center, props.zoom)
  tiles = L.tileLayer(props.tileUrl, { attribution: props.attribution, maxZoom: 19, referrerPolicy: TILE_REFERRER }).addTo(map)
  placeMarker(props.picked)
  map.on('click', (e: L.LeafletMouseEvent) => {
    const point: [number, number] = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))]
    placeMarker(point)
    emit('pick', point, map!.getZoom())
  })
  map.on('zoomend', () => emit('zoom', map!.getZoom()))
})

watch(() => [props.tileUrl, props.attribution] as const, ([url, attribution]) => {
  if (!map) return
  tiles?.remove()
  tiles = L.tileLayer(url, { attribution, maxZoom: 19, referrerPolicy: TILE_REFERRER }).addTo(map)
})
watch(() => props.picked, p => placeMarker(p))
watch(() => props.center, c => map?.setView(c, map.getZoom()))

onBeforeUnmount(() => { controller?.abort(); if (timer) clearTimeout(timer); map?.remove(); map = null })
</script>

<template>
  <div>
    <div v-if="searchable" class="mb-2">
      <VTextField
        v-model="query"
        prepend-inner-icon="ri-search-line"
        label="Search a place (town, landmark, street)"
        density="compact"
        clearable
        hide-details
        :loading="searching"
        autocomplete="off"
      />
      <VCard v-if="results.length || searchNote" variant="outlined" class="mt-1">
        <VList density="compact" class="py-0">
          <VListItem v-for="(place, i) in results" :key="i" :title="place.name" :subtitle="place.detail || place.kind" prepend-icon="ri-map-pin-2-line" @click="choosePlace(place)" />
        </VList>
        <div v-if="searchNote" class="text-caption text-medium-emphasis px-4 py-2">{{ searchNote }}</div>
        <div v-else class="text-caption text-disabled px-4 pb-2">Places © OpenStreetMap contributors</div>
      </VCard>
    </div>
    <div ref="el" class="map-picker" :style="{ blockSize: height }" />
  </div>
</template>

<style scoped>
.map-picker { border-radius: 8px; inline-size: 100%; z-index: 0; }
</style>
