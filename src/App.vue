<script setup lang="ts">
import { useTheme } from 'vuetify'
import initCore from '@/core/initConfig'
import { initAppConfigStore } from '@/store/config'
import { useToastStore } from '@/store/toast'
import { hexToRgbColor } from '@/utils/utils'

const { global } = useTheme()
const toast = useToastStore()

const primaryRgb = computed(() => hexToRgbColor(String(global.current.value.colors.primary)))

initCore()
initAppConfigStore()
</script>

<template>
  <VApp :style="`--v-global-theme-primary: ${primaryRgb}`">
    <RouterView />
    <ScrollToTop />
    <VSnackbar v-model="toast.show" :color="toast.color" location="top end" timeout="4000">
      {{ toast.text }}
    </VSnackbar>
  </VApp>
</template>
