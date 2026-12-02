import type { RouteLocationMatched, Router } from 'vue-router'
import type { NavGroup, NavLink, NavLinkProps } from '@/types/layouts'
import { useAppConfigStore } from '@/store/config'

export const openGroups = ref<string[]>([])

export const injectionKeyIsVerticalNavHovered: InjectionKey<Ref<boolean>> = Symbol('isVerticalNavHovered')

export const getComputedNavLinkToProp = computed(() => (link: NavLink) => {
  const props: NavLinkProps = {
    target: link.target,
    rel: link.rel,
  }

  if (link.to)
    props.to = typeof link.to === 'string' ? { name: link.to } : link.to
  else props.href = link.href

  return props
})

export const resolveNavLinkRouteName = (link: NavLink, router: Router) => {
  if (!link.to)
    return null

  if (typeof link.to === 'string')
    return link.to

  if (typeof link.to === 'object') {
    const resolved = router.resolve(link.to)
    
    return (resolved.params?.path as string) || resolved.name || null
  }

  return router.resolve(link.to).name || null
}

export const isNavLinkActive = (link: NavLink, router: Router) => {
  const currentRoute = router.currentRoute.value
  const matchedRoutes = currentRoute.matched
  const resolveRoutedName = resolveNavLinkRouteName(link, router)

  if (!resolveRoutedName)
    return false

  const routeNameMatches = matchedRoutes.some((matchedRoute: RouteLocationMatched) => {
    return matchedRoute.name === resolveRoutedName || matchedRoute.meta.navActiveLink === resolveRoutedName
  })

  if (!routeNameMatches)
    return false

  if (link.to && typeof link.to === 'object') {
    const linkTo = link.to as Record<string, any>
    const currentQuery = currentRoute.query

    if (linkTo.query && Object.keys(linkTo.query).length > 0)

      // Link defines query params — all must match current route
      return Object.entries(linkTo.query).every(([key, value]) => currentQuery[key] === value)
    else

      // Link defines no query — only active when current route also has no query params
      return Object.keys(currentQuery).length === 0
  }

  return true
}

export const isNavGroupActive = (children: (NavLink | NavGroup)[], router: Router): boolean =>
  children.some(child => {
    if ('children' in child)
      return isNavGroupActive(child.children, router)

    return isNavLinkActive(child, router)
  })


export const _setDirAttr = (dir: 'ltr' | 'rtl') => {
  if (typeof document !== 'undefined')
    document.documentElement.setAttribute('dir', dir)
}

export const hexToRgbColor = (hex: string) => {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i

  hex = hex.replace(shorthandRegex, (m: string, r: string, g: string, b: string) => {
    return r + r + g + g + b + b
  })

  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)

  if (!result)
    return null

  const [, r = '', g = '', b = ''] = result

  if (!r || !g || !b)
    return null

  return `${Number.parseInt(r, 16)},${Number.parseInt(g, 16)},${Number.parseInt(b, 16)}`
}

export const rgbaToHex = (rgba: string, forceRemoveAlpha = false) => {
  const components = rgba
    .replace(/^rgba?\(|\s+|\)$/g, '')
    .split(',')
    .map(part => part.trim())

  const componentsToUse = forceRemoveAlpha ? components.slice(0, 3) : components

  const numericValues = componentsToUse.map((part, index) => {
    const value = Number.parseFloat(part)

    return index === 3 ? Math.round(value * 255) : value
  })

  const hex = numericValues
    .map(value => value.toString(16))
    .map(piece => (piece.length === 1 ? `0${piece}` : piece))
    .join('')

  return `#${hex}`
}

export const switchToVerticalNavOnLtOverlayNavBreakpoint = () => {
  const configStore = useAppConfigStore()

  const lgAndUpNav = ref<string>(configStore.appContentLayoutNav)

  watch(
    () => configStore.appContentLayoutNav,
    (value: string) => {
      if (!configStore.isLessThanOverlayNavBreakpoint)
        lgAndUpNav.value = value
    },
  )

  watch(() => configStore.isLessThanOverlayNavBreakpoint, (val: boolean) => {
    configStore.appContentLayoutNav = val ? 'vertical' : lgAndUpNav.value
  }, { immediate: true })
}

export const getDynamicI18nProps = (key: string, tag = 'span') => {
  const data = false
  if (!data)
    return {}

  return {
    keypath: key,
    tag,
    scope: 'global',
  }
}

// utils/utils.ts
export const convertFormData = (data: Record<string, any>): FormData => {
  const formData = new FormData()

  const fileKeys = [
    'logo',
    'fav_icon',
    'app_logo',
    'email_logo_image',
    'footer_logo',
    'login_bg_image',
    'image',
    'file',
    'avatar',
    'attachment',
    'document',
    'media',
    'thumbnail',
    'icon',
    'banner',
    'fav_icon_file',
    'logo_file',
    'app_logo_file',
    'footer_logo_file',
    'login_bg_image_file',
    'email_logo_image_file',
  ]

  const append = (key: string, val: any) => {
    if (val === undefined) return

    if (val === null || val === '') {
      if (fileKeys.includes(key) || key.endsWith('_file') || key.endsWith('_path')) {
        return
      }
      formData.append(key, '')
      
      return
    }

    // File
    if (val instanceof File) {
      formData.append(key, val)
      
      return
    }

    // Array → key[]
    if (Array.isArray(val)) {
      if (val.length === 0) return // don’t append empty arrays
      val.forEach(item => {
        if (item instanceof File) formData.append(`${key}[]`, item)
        else if (typeof item === 'object') formData.append(`${key}[]`, JSON.stringify(item))
        else formData.append(`${key}[]`, String(item))
      })
      
      return
    }

    // Booleans / numbers / strings
    if (typeof val === 'boolean') {
      formData.append(key, val ? '1' : '0')
      
      return
    }

    if (typeof val === 'number') {
      formData.append(key, String(val))
      
      return
    }

    formData.append(key, String(val))
  }

  for (const [key, value] of Object.entries(data)) {
    if (key === 'question_media' || (key === 'image' && !(value instanceof File))) continue // skip non-file image values (string URLs, path objects, null)
    append(key, value)
  }

  return formData
}
