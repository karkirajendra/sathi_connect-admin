<script lang="ts" setup>
import { PerfectScrollbar } from 'vue3-perfect-scrollbar'
import { VNodeRenderer } from './VNodeRenderer'
import { appConfig } from '@themeConfig'
import { VerticalNavGroup, VerticalNavLink, VerticalNavSectionTitle } from '@/types/components'
import type { NavGroup, NavLink, NavSectionTitle, VerticalNavItems } from '@/types/layouts'
import { useAppConfigStore } from '@/store/config'
import { useBranding } from '@/composable/useBranding'

interface Props {
  tag?: string | Component
  navItems: VerticalNavItems
  isOverlayNavActive: boolean
  toggleIsOverlayNavActive: (value: boolean) => void
}

const props = withDefaults(defineProps<Props>(), {
  tag: 'aside',
})

const route = useRoute()

const refNav = ref()

const isHovered = useElementHover(refNav)

provide(injectionKeyIsVerticalNavHovered, isHovered)

const configStore = useAppConfigStore()

const resolveNavItemComponent = (item: NavLink | NavSectionTitle | NavGroup): unknown => {
  if ('heading' in item)
    return VerticalNavSectionTitle
  if ('children' in item)
    return VerticalNavGroup

  return VerticalNavLink
}


watch(() => route.name, () => {
  props.toggleIsOverlayNavActive(false)
})

const isVerticalNavScrolled = ref(false)
const updateIsVerticalNavScrolled = (val: boolean) => isVerticalNavScrolled.value = val

const handleNavScroll = (evt: Event) => {
  isVerticalNavScrolled.value = (evt.target as HTMLElement).scrollTop > 0
}

const handleNavItemClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement

  if (configStore.isLessThanOverlayNavBreakpoint && target.closest('a'))
    props.toggleIsOverlayNavActive(false)
}

const hideTitleAndIcon = configStore.isVerticalNavMini(isHovered)

const branding = useBranding()
const failedNavLogoSource = ref<string | null>(null)

const navLogo = computed(() => {
  const src = branding.value?.app_logo

  if (src && src !== failedNavLogoSource.value) {
    return h('img', {
      src,
      alt: `${appConfig.app.title} logo`,
      class: 'nav-brand-logo',
      onError: () => {
        failedNavLogoSource.value = src
      },
    })
  }

  return appConfig.app.logo
})
</script>

<template>
  <Component
    :is="props.tag"
    ref="refNav"
    class="layout-vertical-nav"
    :class="[
      {
        'overlay-nav': configStore.isLessThanOverlayNavBreakpoint,
        'visible': isOverlayNavActive,
        'scrolled': isVerticalNavScrolled,
      },
    ]"
  >
    <!--  Header -->
    <div class="nav-header">
      <slot name="nav-header">
        <RouterLink
          to="/"
          class="app-logo app-title-wrapper"
        >
          <!-- The logo already carries the brand name; app.title only namespaces stored preferences. -->
          <VNodeRenderer :nodes="navLogo" />
        </RouterLink>
        <!--  Vertical nav actions -->
        <!-- Show toggle collapsible in >md and close button in <md -->
        <div class="header-action">
          <IconBtn
            class="d-none d-lg-flex nav-collapse-toggle"
            :aria-label="configStore.isVerticalNavCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            :aria-expanded="!configStore.isVerticalNavCollapsed"
            @click="configStore.isVerticalNavPreferenceSet = true; configStore.isVerticalNavCollapsed = !configStore.isVerticalNavCollapsed"
          >
            <Component
              :is="appConfig.app.iconRenderer || 'div'"
              v-bind="configStore.isVerticalNavCollapsed
                ? appConfig.icons.verticalNavUnPinned
                : appConfig.icons.verticalNavPinned"
            />
            <VTooltip
              activator="parent"
              location="end"
              :text="configStore.isVerticalNavCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            />
          </IconBtn>
          <IconBtn
            class="d-lg-none"
            aria-label="Close navigation"
            @click="toggleIsOverlayNavActive(false)"
          >
            <Component
              :is="appConfig.app.iconRenderer || 'div'"
              v-bind="appConfig.icons.close"
            />
          </IconBtn>
        </div>
      </slot>
    </div>
    <slot name="before-nav-items">
      <div class="vertical-nav-items-shadow" />
    </slot>
    <slot
      name="nav-items"
      :update-is-vertical-nav-scrolled="updateIsVerticalNavScrolled"
    >
      <PerfectScrollbar
        :key="configStore.isAppRTL"
        tag="ul"
        class="nav-items"
        :options="{ wheelPropagation: false }"
        @click="handleNavItemClick"
        @ps-scroll-y="handleNavScroll"
      >
        <Component
          :is="resolveNavItemComponent(item)"
          v-for="(item, index) in navItems"
          :key="`${index}-${'heading' in item ? item.heading : item.title}-${'badgeContent' in item ? item.badgeContent : ''}`"
          :item="item"
        />
      </PerfectScrollbar>
    </slot>

    <slot name="after-nav-items" />
  </Component>
</template>

<style lang="scss" scoped>
.app-logo {
  display: flex;
  align-items: center;
  column-gap: 0.75rem;

  .app-logo-title {
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.75rem;
    text-transform: uppercase;
  }
}

.nav-header {
  position: relative;
  z-index: 2;
}
</style>

<style lang="scss">
@use "@theme-variables" as variables;
@use "@styles/layouts/mixins";

//  Vertical Nav
.layout-vertical-nav {
  position: fixed;
  z-index: variables.$layout-vertical-nav-z-index;
  display: flex;
  flex-direction: column;
  block-size: 100%;
  inline-size: variables.$layout-vertical-nav-width;
  inset-block-start: 0;
  inset-inline-start: 0;
  transition:
    inline-size variables.$layout-vertical-nav-transition,
    box-shadow variables.$layout-vertical-nav-transition;
  will-change: transform, inline-size;

  .nav-header {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    overflow: visible;

    .header-action {
      // %nav-header-action zeroes the font size to collapse the inline
      // whitespace between these buttons. Vuetify 4 sizes icons in `em`, so
      // anything inheriting that zero renders at 0x0 — the buttons have to
      // re-establish a font size of their own.
      // 1rem, because Vuetify's default icon is 1.5em — landing on its
      // usual 24px rather than an oversized glyph in a 36px button.
      .v-btn {
        font-size: 1rem;
      }

      .nav-collapse-toggle:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
        outline-offset: 2px;
      }
    }
  }

  .app-title-wrapper {
    margin-inline-end: auto;
  }

  .nav-brand-logo {
    display: block;
    block-size: auto;
    max-inline-size: 120px;
  }

  .nav-items {
    block-size: 100%;

    // PerfectScrollbar renders this as a <ul>, so it carries the browser's
    // default 40px list indent. The expanded rail is wide enough to hide it;
    // the collapsed rail is not, and every row gets pushed out past the edge.
    padding-inline-start: 0;
    list-style: none;

    // ℹ️ We no loner needs this overflow styles as perfect scrollbar applies it
    // overflow-x: hidden;

    // // ℹ️ We used `overflow-y` instead of `overflow` to mitigate overflow x. Revert back if any issue found.
    // overflow-y: auto;
  }

  .nav-item-title {
    overflow: hidden;
    margin-inline-end: auto;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  //  Collapsed
  .layout-vertical-nav-collapsed & {
    // Hover-to-expand is deliberately not wired up: widening the rail on
    // hover leaves the item titles stuck visible and clipped once the pointer
    // leaves, because their show/hide transition never completes. The toggle
    // button is the only way in and out of the rail.
    & {
      inline-size: variables.$layout-vertical-nav-collapsed-width;

      .nav-header {
        justify-content: center;
        overflow: visible !important;
        padding-inline: 0 !important;
        margin-inline: 0 !important;

        .app-title-wrapper {
          inline-size: variables.$layout-vertical-nav-collapsed-width;
          min-inline-size: 0;
          overflow: hidden;
          justify-content: center;
          margin-inline: auto;
          transform: none !important;

          img {
            inline-size: 42px !important;
            max-inline-size: 42px !important;
            margin-inline: 0 !important;
            object-fit: contain;
          }
        }

        // Keep the brand inside the mini rail while allowing only the
        // collapse control to sit just beyond its edge.
        .app-title-wrapper :deep(svg) {
          inline-size: 42px;
          max-inline-size: 42px;
          flex: 0 0 42px;
        }

        // Straddles the rail edge on purpose, so the control stays reachable
        // without stealing width from the icons.
        .header-action {
          position: absolute;
          inset-inline-end: -14px;

          .nav-collapse-toggle {
            border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
            background: rgb(var(--v-theme-surface));
            box-shadow: 0 2px 8px rgba(var(--v-shadow-color), 12%);
          }
        }
      }

      .nav-items {
        overflow-x: hidden;
      }

      // The expanded rail's horizontal padding (23px/16px) leaves no content
      // box at all inside a 68px rail, so the icon spills out past the edge.
      // Zero it and let each row be exactly the rail's width.
      .nav-link > a,
      .nav-group > .nav-group-label,
      .nav-section-title {
        inline-size: variables.$layout-vertical-nav-collapsed-width;
        margin-inline: 0 !important;
        padding-inline: 0 !important;
      }

      .nav-link > a,
      .nav-group > .nav-group-label,
      .nav-section-title .title-wrapper {
        justify-content: center;
      }

      .nav-item-icon {
        margin-inline: 0 !important;
      }

      .nav-section-title .placeholder-icon {
        transform: none !important;
      }

      .nav-link > a:focus-visible,
      .nav-group > .nav-group-label:focus-visible {
        outline: 2px solid rgb(var(--v-theme-primary));
        outline-offset: -2px;
      }
    }
  }
}

// Small screen vertical nav transition
@media (max-width: 1279px) {
  .layout-vertical-nav {
    &:not(.visible) {
      transform: translateX(-#{variables.$layout-vertical-nav-width});

      @include mixins.rtl {
        transform: translateX(variables.$layout-vertical-nav-width);
      }
    }

    transition: transform 0.25s ease-in-out;
  }
}
</style>
