<script setup lang="ts">
import { useTheme } from 'vuetify'
import { useAppConfigStore } from '@/store/config'

// Light/dark toggle. The consultancy shell's <ThemeStyle> widget was not ported.
const configStore = useAppConfigStore()
const vuetifyTheme = useTheme()

const isDark = computed(() => vuetifyTheme.global.name.value === 'dark')

function toggle(): void {
  const next = isDark.value ? 'light' : 'dark'
  configStore.theme = next
  vuetifyTheme.change(next)
}
</script>

<template>
  <IconBtn
    :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
    @click="toggle"
  >
    <VIcon :icon="isDark ? 'ri-sun-line' : 'ri-moon-clear-line'" />
  </IconBtn>
</template>
