<script setup lang="ts">
import { useTheme } from 'vuetify'
import { useNavItems } from '@/navigation'
import { useAppConfigStore } from '@/store/config'
import type { NavLink } from '@/types/layouts'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const router = useRouter()
const { mainItems } = useNavItems()
const configStore = useAppConfigStore()
const vuetifyTheme = useTheme()

const query = ref('')
const activeIndex = ref(0)

interface CommandEntry {
  id: string
  title: string
  section: string
  icon: string
  action: () => void
  keywords?: string
}

const entries = computed<CommandEntry[]>(() => {
  const list: CommandEntry[] = []
  let currentSection = 'Overview'

  for (const item of mainItems.value) {
    if ('heading' in item) {
      currentSection = item.heading
      continue
    }
    if ('to' in item && item.to) {
      const link = item as NavLink
      list.push({
        id: `nav-${currentSection}-${link.title}`,
        title: link.title,
        section: currentSection,
        icon: (link.icon as { icon?: string } | undefined)?.icon ?? 'ri-arrow-right-s-line',
        action: () => {
          router.push(link.to as any)
        },
      })
    }
  }

  list.push({
    id: 'account-security',
    title: 'Account security',
    section: 'Account',
    icon: 'ri-shield-keyhole-line',
    keywords: 'password mfa recovery profile',
    action: () => {
      router.push({ name: 'settings' })
    },
  })

  list.push({
    id: 'toggle-theme',
    title: vuetifyTheme.global.name.value === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
    section: 'Preferences',
    icon: vuetifyTheme.global.name.value === 'dark' ? 'ri-sun-line' : 'ri-moon-clear-line',
    keywords: 'dark light appearance mode',
    action: () => {
      const next = vuetifyTheme.global.name.value === 'dark' ? 'light' : 'dark'
      configStore.theme = next
      vuetifyTheme.change(next)
    },
  })

  return list
})

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q)
    return entries.value

  return entries.value.filter(entry =>
    entry.title.toLowerCase().includes(q)
    || entry.section.toLowerCase().includes(q)
    || (entry.keywords?.toLowerCase().includes(q) ?? false),
  )
})

watch(filtered, () => {
  activeIndex.value = 0
})

watch(() => props.modelValue, (open) => {
  if (open) {
    query.value = ''
    activeIndex.value = 0
  }
})

const close = () => emit('update:modelValue', false)

const runEntry = (entry?: CommandEntry) => {
  if (!entry)
    return
  close()
  entry.action()
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (filtered.value.length)
      activeIndex.value = (activeIndex.value + 1) % filtered.value.length
  }
  else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (filtered.value.length)
      activeIndex.value = (activeIndex.value - 1 + filtered.value.length) % filtered.value.length
  }
  else if (event.key === 'Enter') {
    event.preventDefault()
    runEntry(filtered.value[activeIndex.value])
  }
}

onMounted(() => {
  const handler = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      emit('update:modelValue', !props.modelValue)
    }
  }
  window.addEventListener('keydown', handler)
  onUnmounted(() => window.removeEventListener('keydown', handler))
})
</script>

<template>
  <VDialog
    :model-value="modelValue"
    max-width="580"
    scrim="rgba(11, 18, 21, 0.55)"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <VCard class="command-palette-card overflow-hidden">
      <div class="d-flex align-center px-4 py-3 border-b">
        <VIcon icon="ri-search-2-line" color="primary" class="me-3" />
        <input
          v-model="query"
          type="text"
          class="command-palette-input"
          placeholder="Jump to a section, moderation queue, CMS module, or action…"
          autofocus
          @keydown="onKeydown"
        >
        <VChip size="x-small" variant="tonal" class="ms-2 font-weight-medium">ESC</VChip>
      </div>

      <VList v-if="filtered.length" max-height="380" class="py-2 overflow-y-auto">
        <VListItem
          v-for="(entry, idx) in filtered"
          :key="entry.id"
          :active="idx === activeIndex"
          color="primary"
          rounded="lg"
          class="mx-2 my-1"
          @mouseenter="activeIndex = idx"
          @click="runEntry(entry)"
        >
          <template #prepend>
            <VAvatar size="34" :color="idx === activeIndex ? 'primary' : 'default'" variant="tonal" rounded="lg">
              <VIcon :icon="entry.icon" size="18" />
            </VAvatar>
          </template>
          <VListItemTitle class="font-weight-medium">{{ entry.title }}</VListItemTitle>
          <template #append>
            <VChip size="x-small" variant="outlined" class="text-medium-emphasis">{{ entry.section }}</VChip>
          </template>
        </VListItem>
      </VList>

      <div v-else class="pa-8 text-center text-medium-emphasis">
        <VIcon icon="ri-compass-3-line" size="32" class="mb-2 opacity-60" />
        <div class="text-body-2">No matching sections for “{{ query }}”.</div>
      </div>

      <div class="d-flex align-center justify-space-between px-4 py-2 border-t text-caption text-medium-emphasis bg-grey-50">
        <span class="d-flex align-center gap-3">
          <span><kbd class="cmd-kbd">↑↓</kbd> Navigate</span>
          <span><kbd class="cmd-kbd">↵</kbd> Open</span>
        </span>
        <span>Permission-scoped navigation</span>
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped lang="scss">
.command-palette-card {
  border-radius: 18px !important;
  border: 1px solid rgba(var(--v-border-color), 0.9);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.24) !important;
}

.command-palette-input {
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: rgb(var(--v-theme-on-surface));
  font-size: 0.95rem;

  &::placeholder {
    color: rgba(var(--v-theme-on-surface), 0.5);
  }
}

.cmd-kbd {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 5px;
  border: 1px solid rgba(var(--v-border-color), 0.9);
  background: rgb(var(--v-theme-surface));
  font-family: inherit;
  font-size: 0.7rem;
  font-weight: 600;
}
</style>
