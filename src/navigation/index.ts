import { useAuthStore } from '@/store/auth'
import type { NavGroup, NavLink, NavSectionTitle, VerticalNavItems } from '@/types/layouts'

type Item =
  | (NavLink & { permission?: string | string[] })
  | (NavSectionTitle & { permission?: string | string[] })
  | (Omit<NavGroup, 'children'> & { children: Item[]; permission?: string | string[] })

/**
 * Sidebar (blueprint §26.1). Items are hidden when the admin lacks the
 * permission — a UX convenience only; the API enforces every permission.
 */
const items: Item[] = [
  { title: 'Dashboard', icon: { icon: 'ri-dashboard-3-line' }, to: { name: 'dashboard' } },
  { heading: 'Community', permission: ['users.view', 'activities.moderate', 'identity.review'] },
  { title: 'Members', icon: { icon: 'ri-group-line' }, to: { name: 'users' }, permission: 'users.view' },
  { title: 'Identity verification', icon: { icon: 'ri-shield-user-line' }, to: { name: 'identity-verifications' }, permission: 'identity.review' },
  { title: 'Activities', icon: { icon: 'ri-map-pin-user-line' }, to: { name: 'activities' }, permission: 'activities.moderate' },
  { title: 'Rides', icon: { icon: 'ri-steering-2-line' }, to: { name: 'rides' }, permission: 'activities.moderate' },
  { heading: 'Safety', permission: ['reports.manage', 'activities.moderate'] },
  { title: 'Reports', icon: { icon: 'ri-alarm-warning-line' }, to: { name: 'reports' }, permission: 'reports.manage' },
  { title: 'Reviews', icon: { icon: 'ri-star-smile-line' }, to: { name: 'reviews' }, permission: 'activities.moderate' },
  { title: 'Moderation history', icon: { icon: 'ri-scales-3-line' }, to: { name: 'moderation-actions' }, permission: 'reports.manage' },
  { heading: 'Configuration', permission: ['catalog.view', 'matching.view'] },
  {
    title: 'Catalog', icon: { icon: 'ri-folders-line' }, permission: 'catalog.view', children: [
      { title: 'Activity categories', icon: { icon: 'ri-apps-2-line' }, to: { name: 'catalog', params: { catalog: 'categories' } }, permission: 'catalog.view' },
      { title: 'Interests', icon: { icon: 'ri-heart-3-line' }, to: { name: 'catalog', params: { catalog: 'interests' } }, permission: 'catalog.view' },
      { title: 'Meeting places', icon: { icon: 'ri-map-pin-2-line' }, to: { name: 'catalog', params: { catalog: 'locations' } }, permission: 'catalog.view' },
    ],
  },
  { title: 'Matching', icon: { icon: 'ri-equalizer-line' }, to: { name: 'matching' }, permission: 'matching.view' },
  {
    title: 'Website', icon: { icon: 'ri-pages-line' }, permission: ['settings.manage', 'cms.manage'], children: [
      { title: 'Site settings', icon: { icon: 'ri-settings-4-line' }, to: { name: 'site-settings' }, permission: 'settings.manage' },
      { title: 'Pages', icon: { icon: 'ri-pages-line' }, to: { name: 'cms-content', params: { module: 'pages' } }, permission: 'cms.manage' },
      { title: 'Blog & news', icon: { icon: 'ri-article-line' }, to: { name: 'cms-content', params: { module: 'posts' } }, permission: 'cms.manage' },
      { title: 'Content categories', icon: { icon: 'ri-folders-line' }, to: { name: 'cms-content', params: { module: 'categories' } }, permission: 'cms.manage' },
      { title: 'FAQs', icon: { icon: 'ri-question-answer-line' }, to: { name: 'cms-content', params: { module: 'faqs' } }, permission: 'cms.manage' },
      { title: 'Notices', icon: { icon: 'ri-megaphone-line' }, to: { name: 'cms-content', params: { module: 'notices' } }, permission: 'cms.manage' },
      { title: 'Sliders', icon: { icon: 'ri-slideshow-3-line' }, to: { name: 'cms-content', params: { module: 'sliders' } }, permission: 'cms.manage' },
      { title: 'Testimonials', icon: { icon: 'ri-chat-quote-line' }, to: { name: 'cms-content', params: { module: 'testimonials' } }, permission: 'cms.manage' },
      { title: 'Popups', icon: { icon: 'ri-window-line' }, to: { name: 'cms-content', params: { module: 'popups' } }, permission: 'cms.manage' },
      { title: 'Menus', icon: { icon: 'ri-menu-2-line' }, to: { name: 'cms-menus' }, permission: 'cms.manage' },
      { title: 'Media library', icon: { icon: 'ri-image-2-line' }, to: { name: 'cms-media' }, permission: 'cms.manage' },
      { title: 'Contact enquiries', icon: { icon: 'ri-mail-open-line' }, to: { name: 'cms-enquiries' }, permission: 'cms.manage' },
    ],
  },
  { heading: 'Access & audit', permission: ['admins.manage', 'roles.manage', 'audit.view', 'users.view'] },
  { title: 'Staff', icon: { icon: 'ri-team-line' }, to: { name: 'staff' }, permission: 'admins.manage' },
  { title: 'Roles', icon: { icon: 'ri-key-2-line' }, to: { name: 'roles' }, permission: 'roles.manage' },
  { title: 'Audit log', icon: { icon: 'ri-file-shield-2-line' }, to: { name: 'audit' }, permission: 'audit.view' },
  { title: 'Analytics', icon: { icon: 'ri-bar-chart-2-line' }, to: { name: 'analytics' }, permission: 'users.view' },
]

export const useNavItems = () => {
  const auth = useAuthStore()
  const visibleItems = (entries: Item[]): VerticalNavItems => {
    const visible: VerticalNavItems = []

    for (const item of entries) {
    if ('children' in item) {
      if (!auth.can(item.permission))
        continue

      const children = visibleItems(item.children)
      if (children.length)
        visible.push({ ...item, children } as NavGroup)

      continue
    }

    if (!auth.can(item.permission))
      continue

    const { permission: _permission, ...visibleItem } = item
      visible.push(visibleItem as NavLink | NavSectionTitle)
    }

    return visible
  }

  const mainItems = computed<VerticalNavItems>(() => visibleItems(items))

  return { mainItems }
}
