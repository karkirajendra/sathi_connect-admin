<script setup lang="ts">
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/**
 * OpenStreetMap (Leaflet) picker. Click to choose a point; emits [lat, lng]
 * and the current zoom. Uses circle markers (no bundled marker images).
 * Tile URL/attribution come from site settings (host allowlisted server-side).
 */
const props = withDefaults(defineProps<{
  center: [number, number]
  zoom?: number
  tileUrl?: string
  attribution?: string
  height?: string
  picked?: [number, number] | null
}>(), {
  zoom: 12,
  tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
  height: '320px',
  picked: null,
})

const emit = defineEmits<{ pick: [point: [number, number], zoom: number]; zoom: [zoom: number] }>()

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
  tiles = L.tileLayer(props.tileUrl, { attribution: props.attribution, maxZoom: 19 }).addTo(map)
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
  tiles = L.tileLayer(url, { attribution, maxZoom: 19 }).addTo(map)
})
watch(() => props.picked, p => placeMarker(p))
watch(() => props.center, c => map?.setView(c, map.getZoom()))

onBeforeUnmount(() => { map?.remove(); map = null })
</script>

<template>
  <div ref="el" class="map-picker" :style="{ blockSize: height }" />
</template>

<style scoped>
.map-picker { border-radius: 8px; inline-size: 100%; z-index: 0; }
</style>
