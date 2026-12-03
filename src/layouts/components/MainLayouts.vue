<script lang="ts" setup>
import Footer from '@/layouts/components/Footer.vue'
import NavbarNotifications from '@/layouts/components/NavbarNotifications.vue'
import NavbarThemeSwitcher from '@/layouts/components/NavbarThemeSwitcher.vue'
import UserProfile from '@/layouts/components/UserProfile.vue'
import VerticalNavLayout from '@/core/components/VerticalNavLayout.vue'
import { useNavItems } from '@/navigation'

// Adapted from the consultancy admin shell: no impersonation/"preview as",
// no heartbeat, no push bridge (blueprint: admins never act as users).
const { mainItems } = useNavItems()
</script>

<template>
  <VerticalNavLayout :nav-items="mainItems">
    <template #navbar="{ toggleVerticalOverlayNavActive }">
      <div class="d-flex h-100 align-center">
        <IconBtn
          id="vertical-nav-toggle-btn"
          class="ms-n2 d-lg-none"
          aria-label="Open menu"
          @click="toggleVerticalOverlayNavActive(true)"
        >
          <VIcon icon="ri-menu-line" />
        </IconBtn>
        <VSpacer />
        <NavbarThemeSwitcher />
        <NavbarNotifications />
        <UserProfile class="ms-2" />
      </div>
    </template>

    <slot />

    <template #footer>
      <Footer />
    </template>
  </VerticalNavLayout>
</template>
