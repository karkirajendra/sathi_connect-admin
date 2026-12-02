<script lang="ts" setup>
import { appConfig } from '@themeConfig'
import { useAppConfigStore } from '@/store/config'
import type { NavLink } from '@/types/layouts'
import { getComputedNavLinkToProp, isNavLinkActive, getDynamicI18nProps } from '@/utils/utils'
import { useRouter } from 'vue-router'

const props = defineProps<{
  item: NavLink
}>()

const configStore = useAppConfigStore()

const hideTitleAndBadge = configStore.isVerticalNavMini()
const $router = useRouter()

// Prevent navigation if already on the target route
const handleClick = (event: Event) => {
  if (isNavLinkActive(props.item, $router)) {
    event.preventDefault()
    event.stopPropagation()
  }
}
</script>

<template>
  <li
    class="nav-link"
    :class="{ disabled: item.disable }"
  >
    <a
      
      href="javascript:void(0);"
      @click="handleClick"
    >
      <Component
        :is="item.to ? 'RouterLink' : 'a'"
        v-bind="getComputedNavLinkToProp(item)"
        @click="handleClick"
      >
        <Component
          :is="appConfig.app.iconRenderer || 'div'"
          v-if="item.icon || appConfig.navbar.defaultNavItemIconProps"
          v-bind="(item.icon as Record<string, any>) || (appConfig.navbar.defaultNavItemIconProps as Record<string, any>)"
          class="nav-item-icon"
        />
        <VTooltip
          v-if="hideTitleAndBadge"
          activator="parent"
          location="end"
          :text="String(item.title)"
        />
        <TransitionGroup name="transition-slide-x">
          <span
            v-show="!hideTitleAndBadge"
            key="title"
            class="nav-item-title"
            v-bind="getDynamicI18nProps(item.title, 'span')"
          >
            {{ item.title }}
          </span>

          <span
            v-if="item.badgeContent"
            v-show="!hideTitleAndBadge"
            key="badge"
            class="nav-item-badge"
            :class="item.badgeClass"
            v-bind="getDynamicI18nProps(item.badgeContent, 'span')"
          >
            {{ item.badgeContent }}
          </span>
        </TransitionGroup>
        <span
          v-if="item.badgeContent && hideTitleAndBadge"
          class="nav-item-badge-mini"
          :class="item.badgeClass"
          :aria-label="`${item.badgeContent} notifications`"
        >
          {{ item.badgeContent }}
        </span>
      </Component>
    </a>
  </li>
</template>

<style lang="scss">
.layout-vertical-nav {
  .nav-link a {
    position: relative;
    display: flex;
    align-items: center;
  }

  // Inner link fills the row so the badge sits at the far end
  .nav-link > a > a {
    flex: 1 1 auto;
    min-inline-size: 0;

    // Icon, title and badge live in this inner link, so it needs the row's gap too
    gap: inherit;
  }

  // Collapsed rail centres the icon, so the inner link must shrink back to it
  .layout-vertical-nav-collapsed & .nav-link > a > a {
    flex: 0 0 auto;
  }

  .nav-item-badge-mini {
    position: absolute;
    inset-block-start: 4px;
    inset-inline-end: 8px;
    display: grid;
    min-inline-size: 18px;
    block-size: 18px;
    place-items: center;
    border-radius: 9px;
    font-size: 0.625rem;
    line-height: 1;
    padding-inline: 4px;
  }
}
</style>
