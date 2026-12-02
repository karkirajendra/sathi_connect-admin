import { breakpointsVuetifyV3 } from '@vueuse/core'
import { VIcon } from 'vuetify/components/VIcon'
import logoUrl from '@/assets/logo.svg?url'
import { defineLayoutThemeConfig } from '@/core'
import { ContentWidth, FooterType, NavbarType, Skins } from '@/types/enums'

export const { appConfig } = defineLayoutThemeConfig({
  app: {
    title: 'sathiconnect', // namespaces local theme preferences; the visible brand is in `logo`
    tagline: 'Administration',
    logo: h('span', { style: 'display:flex;align-items:center;gap:10px;margin-left:18px' }, [
      h('img', { src: logoUrl, alt: 'SathiConnect logo', style: 'height:36px;width:36px' }),
      h('strong', { style: 'font-size:1.15rem;color:rgb(var(--v-theme-on-surface))' }, 'SathiConnect'),
    ]),
    contentWidth: ContentWidth.Fluid,
    overlayNavFromBreakpoint: breakpointsVuetifyV3.md + 16,
    theme: 'light',
    skin: Skins.Bordered,
    iconRenderer: VIcon,
  },
  navbar: {
    type: NavbarType.Sticky,
    navbarBlur: true,
    isVerticalNavCollapsed: false,
    defaultNavItemIconProps: undefined,
    isVerticalNavSemiDark: false,
  },
  topNavbar: { transition: 'slide-y-reverse-transition', popoverOffset: 4 },
  footer: { type: FooterType.Static },
  icons: {
    chevronDown: { icon: 'ri-arrow-down-s-line' },
    chevronRight: { icon: 'ri-arrow-right-s-line' },
    close: { icon: 'ri-close-line' },
    verticalNavPinned: { icon: 'ri-arrow-left-s-line' },
    verticalNavUnPinned: { icon: 'ri-arrow-right-s-line' },
    sectionTitlePlaceholder: { icon: 'ri-subtract-line' },
  },
})
