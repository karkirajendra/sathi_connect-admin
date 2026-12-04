<script lang="ts" setup>
import CommandPalette from '@/components/CommandPalette.vue'
import Footer from '@/layouts/components/Footer.vue'
import NavbarNotifications from '@/layouts/components/NavbarNotifications.vue'
import NavbarThemeSwitcher from '@/layouts/components/NavbarThemeSwitcher.vue'
import UserProfile from '@/layouts/components/UserProfile.vue'
import VerticalNavLayout from '@/core/components/VerticalNavLayout.vue'
import { useNavItems } from '@/navigation'
import { useAppConfigStore } from '@/store/config'

// Adapted from the consultancy admin shell. The read-only "Login as member" view lives on the member page,
// not here; no heartbeat, no push bridge.
const { mainItems } = useNavItems()
const route = useRoute()
const commandOpen = ref(false)
const configStore = useAppConfigStore()

const pageTitle = computed(() => String(route.meta.title ?? 'Control center'))

function fitNavigationToViewport(): void {
  if (configStore.isVerticalNavPreferenceSet || configStore.isLessThanOverlayNavBreakpoint)
    return

  configStore.isVerticalNavCollapsed = window.innerWidth < 1280
}

function toggleDesktopNavigation(): void {
  configStore.isVerticalNavPreferenceSet = true
  configStore.isVerticalNavCollapsed = !configStore.isVerticalNavCollapsed
}

onMounted(() => {
  fitNavigationToViewport()
  window.addEventListener('resize', fitNavigationToViewport, { passive: true })
})

onUnmounted(() => window.removeEventListener('resize', fitNavigationToViewport))
</script>

<template>
  <VerticalNavLayout :nav-items="mainItems">
    <template #navbar="{ toggleVerticalOverlayNavActive }">
      <div class="d-flex h-100 align-center gap-2 px-4 px-sm-6">
        <IconBtn
          id="vertical-nav-toggle-btn"
          class="ms-n2 d-lg-none"
          aria-label="Open menu"
          @click="toggleVerticalOverlayNavActive(true)"
        >
          <VIcon icon="ri-menu-line" />
        </IconBtn>

        <div class="d-none d-sm-flex align-center gap-2 ms-1 min-w-0">
          <RouterLink :to="{ name: 'dashboard' }" class="text-caption text-medium-emphasis text-decoration-none hover-primary">
            SathiConnect
          </RouterLink>
          <VIcon icon="ri-arrow-right-s-line" size="14" class="text-medium-emphasis" />
          <span class="text-body-2 font-weight-bold text-truncate">{{ pageTitle }}</span>
          <IconBtn
            class="d-none d-lg-inline-flex ms-1"
            :aria-label="configStore.isVerticalNavCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            :title="configStore.isVerticalNavCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            @click="toggleDesktopNavigation"
          >
            <VIcon :icon="configStore.isVerticalNavCollapsed ? 'ri-menu-unfold-line' : 'ri-menu-fold-line'" />
          </IconBtn>
        </div>

        <VSpacer class="d-none d-sm-flex" />
        <VSpacer class="d-sm-none" />

        <button
          type="button"
          class="quick-jump-trigger d-none d-md-flex align-center gap-2 me-2"
          aria-label="Quick jump (Ctrl+K)"
          @click="commandOpen = true"
        >
          <VIcon icon="ri-search-2-line" size="16" class="text-medium-emphasis" />
          <span class="text-body-2 text-medium-emphasis">Quick jump…</span>
          <kbd class="quick-jump-kbd">Ctrl K</kbd>
        </button>

        <IconBtn
          class="d-md-none"
          aria-label="Quick jump"
          @click="commandOpen = true"
        >
          <VIcon icon="ri-search-2-line" />
        </IconBtn>

        <NavbarThemeSwitcher />
        <NavbarNotifications />
        <UserProfile class="ms-1" />
      </div>
    </template>

    <slot />

    <template #footer>
      <Footer />
    </template>
  </VerticalNavLayout>

  <CommandPalette v-model="commandOpen" />
</template>

<style scoped lang="scss">
.hover-primary:hover {
  color: rgb(var(--v-theme-primary)) !important;
}

.quick-jump-trigger {
  padding: 0.38rem 0.65rem 0.38rem 0.8rem;
  border-radius: 10px;
  border: 1px solid rgba(var(--v-border-color), 0.9);
  background: rgba(var(--v-theme-grey-100), 0.7);
  min-inline-size: 210px;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    border-color: rgba(var(--v-theme-primary), 0.55);
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 2px 8px rgba(var(--v-theme-primary), 0.08);
  }
}

.quick-jump-kbd {
  margin-inline-start: auto;
  padding: 0.1rem 0.4rem;
  border-radius: 6px;
  border: 1px solid rgba(var(--v-border-color), 0.9);
  background: rgb(var(--v-theme-surface));
  color: rgba(var(--v-theme-on-surface), 0.65);
  font-family: inherit;
  font-size: 0.7rem;
  font-weight: 600;
}
</style>
