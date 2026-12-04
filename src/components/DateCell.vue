<script setup lang="ts">
/**
 * A date in a table: friendly text ("3 h ago" / "Tomorrow, 14:30") with the
 * exact Nepal time on a second line or on hover. All times are Asia/Kathmandu.
 */
const props = withDefaults(defineProps<{ value: string | null | undefined; mode?: 'relative' | 'datetime' | 'date'; stacked?: boolean; empty?: string }>(), {
  mode: 'relative',
  stacked: false,
  empty: '—',
})

const tz = 'Asia/Kathmandu'
const date = computed(() => (props.value ? new Date(props.value) : null))
const exact = computed(() => date.value?.toLocaleString('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) ?? '')
const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: tz })
const time = (d: Date) => d.toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' })

const text = computed(() => {
  const d = date.value
  if (!d) return props.empty
  if (props.mode === 'date') return d.toLocaleDateString('en-GB', { timeZone: tz, day: 'numeric', month: 'short', year: 'numeric' })
  if (props.mode === 'datetime') {
    const now = new Date()
    const tomorrow = new Date(now.getTime() + 86_400_000)
    const yesterday = new Date(now.getTime() - 86_400_000)
    const k = dayKey(d)
    if (k === dayKey(now)) return `Today, ${time(d)}`
    if (k === dayKey(tomorrow)) return `Tomorrow, ${time(d)}`
    if (k === dayKey(yesterday)) return `Yesterday, ${time(d)}`
    return d.toLocaleString('en-GB', { timeZone: tz, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  }
  const s = (Date.now() - d.getTime()) / 1000
  const future = s < 0
  const a = Math.abs(s)
  const unit = a < 60 ? null : a < 3600 ? `${Math.floor(a / 60)} min` : a < 86400 ? `${Math.floor(a / 3600)} h` : a < 30 * 86400 ? `${Math.floor(a / 86400)} d` : null
  if (a < 60) return 'Just now'
  if (!unit) return d.toLocaleDateString('en-GB', { timeZone: tz, day: 'numeric', month: 'short', year: 'numeric' })
  return future ? `in ${unit}` : `${unit} ago`
})
</script>

<template>
  <span v-if="!date" class="text-disabled">{{ empty }}</span>
  <div v-else-if="stacked" class="text-no-wrap">
    <div class="text-body-2">{{ text }}</div>
    <div class="cell-secondary">{{ exact }}</div>
  </div>
  <span v-else class="text-body-2 text-no-wrap">
    {{ text }}
    <VTooltip activator="parent">{{ exact }}</VTooltip>
  </span>
</template>
