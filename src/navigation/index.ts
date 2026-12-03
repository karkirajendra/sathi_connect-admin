import { useAuthStore } from '@/store/auth'
import type { NavLink, NavSectionTitle, VerticalNavItems } from '@/types/layouts'

type Item = (NavLink & { permission?: string | string[] }) | (NavSectionTitle & { permission?: string | string[] })

/**
 * Sidebar (blueprint §26.1). Items are hidden when the admin lacks the
 * permission — a UX convenience only; the API enforces every permission.
 */
const items: Item[] = [
  { title: 'Dashboard', icon: { icon: 'ri-dashboard-3-line' }, to: { name: 'dashboard' } },
  { heading: 'Community', permission: ['users.view', 'activities.moderate', 'identity.review'] },
  { title: 'Users', icon: { icon: 'ri-user-3-line' }, to: { name: 'users' }, permission: 'users.view' },
  { title: 'Identity verification', icon: { icon: 'ri-id-card-line' }, to: { name: 'identity-verifications' }, permission: 'identity.review' },
  { title: 'Activities', icon: { icon: 'ri-map-pin-user-line' }, to: { name: 'activities' }, permission: 'activities.moderate' },
  { title: 'Rides', icon: { icon: 'ri-car-line' }, to: { name: 'rides' }, permission: 'activities.moderate' },
  { heading: 'Safety', permission: ['reports.manage', 'activities.moderate'] },
  { title: 'Reports', icon: { icon: 'ri-flag-2-line' }, to: { name: 'reports' }, permission: 'reports.manage' },
  { title: 'Reviews', icon: { icon: 'ri-star-half-line' }, to: { name: 'reviews' }, permission: 'activities.moderate' },
  { title: 'Moderation history', icon: { icon: 'ri-history-line' }, to: { name: 'moderation-actions' }, permission: 'reports.manage' },
  { heading: 'Configuration', permission: ['catalog.view', 'matching.view'] },
  { title: 'Categories', icon: { icon: 'ri-price-tag-3-line' }, to: { name: 'catalog', params: { catalog: 'categories' } }, permission: 'catalog.view' },
  { title: 'Interests', icon: { icon: 'ri-heart-3-line' }, to: { name: 'catalog', params: { catalog: 'interests' } }, permission: 'catalog.view' },
  { title: 'Locations', icon: { icon: 'ri-map-2-line' }, to: { name: 'catalog', params: { catalog: 'locations' } }, permission: 'catalog.view' },
  { title: 'Matching', icon: { icon: 'ri-equalizer-line' }, to: { name: 'matching' }, permission: 'matching.view' },
  { heading: 'Website', permission: ['settings.manage', 'cms.manage'] },
  { title: 'Site settings', icon: { icon: 'ri-settings-4-line' }, to: { name: 'site-settings' }, permission: 'settings.manage' },
  { title: 'Pages', icon: { icon: 'ri-pages-line' }, to: { name: 'cms-content', params: { module: 'pages' } }, permission: 'cms.manage' },
  { title: 'Blog & news', icon: { icon: 'ri-article-line' }, to: { name: 'cms-content', params: { module: 'posts' } }, permission: 'cms.manage' },
  { title: 'Categories', icon: { icon: 'ri-folders-line' }, to: { name: 'cms-content', params: { module: 'categories' } }, permission: 'cms.manage' },
  { title: 'FAQs', icon: { icon: 'ri-question-answer-line' }, to: { name: 'cms-content', params: { module: 'faqs' } }, permission: 'cms.manage' },
  { title: 'Notices', icon: { icon: 'ri-megaphone-line' }, to: { name: 'cms-content', params: { module: 'notices' } }, permission: 'cms.manage' },
  { title: 'Sliders', icon: { icon: 'ri-slideshow-3-line' }, to: { name: 'cms-content', params: { module: 'sliders' } }, permission: 'cms.manage' },
  { title: 'Testimonials', icon: { icon: 'ri-chat-quote-line' }, to: { name: 'cms-content', params: { module: 'testimonials' } }, permission: 'cms.manage' },
  { title: 'Popups', icon: { icon: 'ri-window-line' }, to: { name: 'cms-content', params: { module: 'popups' } }, permission: 'cms.manage' },
  { title: 'Menus', icon: { icon: 'ri-menu-2-line' }, to: { name: 'cms-menus' }, permission: 'cms.manage' },
  { title: 'Media library', icon: { icon: 'ri-image-2-line' }, to: { name: 'cms-media' }, permission: 'cms.manage' },
  { title: 'Contact enquiries', icon: { icon: 'ri-mail-open-line' }, to: { name: 'cms-enquiries' }, permission: 'cms.manage' },
  { heading: 'Access & audit', permission: ['admins.manage', 'roles.manage', 'audit.view', 'users.view'] },
  { title: 'Staff', icon: { icon: 'ri-team-line' }, to: { name: 'staff' }, permission: 'admins.manage' },
  { title: 'Roles', icon: { icon: 'ri-shield-keyhole-line' }, to: { name: 'roles' }, permission: 'roles.manage' },
  { title: 'Audit log', icon: { icon: 'ri-file-shield-2-line' }, to: { name: 'audit' }, permission: 'audit.view' },
  { title: 'Analytics', icon: { icon: 'ri-bar-chart-2-line' }, to: { name: 'analytics' }, permission: 'users.view' },
]

export const useNavItems = () => {
  const auth = useAuthStore()
  const mainItems = computed<VerticalNavItems>(() => items
    .filter(i => auth.can(i.permission))
    .map(({ permission: _p, ...rest }) => rest as NavLink | NavSectionTitle))

  return { mainItems }
}
