<script setup lang="ts">
import { useTheme } from 'vuetify'
import initCore from '@/core/initConfig'
import { initAppConfigStore } from '@/store/config'
import { useToastStore } from '@/store/toast'
import { hexToRgbColor } from '@/utils/utils'

const { global } = useTheme()
const toast = useToastStore()

const primaryRgb = computed(() => hexToRgbColor(String(global.current.value.colors.primary)))
const toastIcon = computed(() => {
  if (toast.color === 'error')
    return 'ri-error-warning-line'
  if (toast.color === 'info')
    return 'ri-information-line'
  return 'ri-checkbox-circle-line'
})

initCore()
initAppConfigStore()
</script>

<template>
  <VApp :style="`--v-global-theme-primary: ${primaryRgb}`">
    <RouterView />
    <ScrollToTop />
    <VSnackbar v-model="toast.show" :color="toast.color" location="top end" timeout="4000" rounded="lg" elevation="6">
      <div class="d-flex align-center gap-2 font-weight-medium">
        <VIcon :icon="toastIcon" size="18" />
        <span>{{ toast.text }}</span>
      </div>
    </VSnackbar>
  </VApp>
</template>
