/**
 * Admin CMS module definitions (mirrors App\Support\Cms\CmsModule on the
 * server, which remains the source of truth for validation and sorting).
 */
export type FieldType = 'text' | 'textarea' | 'richtext' | 'number' | 'switch' | 'select' | 'datetime' | 'rating' | 'slug' | 'link' | 'category'

export interface Field {
  key: string
  label: string
  type: FieldType
  required?: boolean
  hint?: string
  options?: { title: string; value: string }[]
  scope?: 'blog' | 'faq' // category fields
  cols?: number
  max?: number
  tab?: 'content' | 'settings' | 'seo'
}

export interface Column { title: string; key: string; sortable?: boolean; kind?: 'date' | 'bool' | 'image' | 'chip' | 'category' | 'rating' }

export interface ModuleDef {
  key: string
  title: string
  singular: string
  subtitle: string
  icon: string
  image: boolean
  defaultSort: { key: string; order: 'asc' | 'desc' }
  columns: Column[]
  fields: Field[]
  filters?: { key: string; label: string; options: { title: string; value: string | null }[] }[]
  defaults: Record<string, unknown>
  publicUrl?: (item: Record<string, any>) => string | null
}

const audience = [{ title: 'Everyone', value: 'all' }, { title: 'Visitors (signed out)', value: 'public' }, { title: 'Members (signed in)', value: 'members' }]
const seo: Field[] = [
  { key: 'seo_title', label: 'SEO title', type: 'text', max: 160, tab: 'seo' },
  { key: 'seo_description', label: 'SEO description', type: 'textarea', max: 300, tab: 'seo' },
  { key: 'seo_keywords', label: 'SEO keywords (comma separated)', type: 'text', max: 255, tab: 'seo' },
]
const position: Field = { key: 'position', label: 'Order', type: 'number', hint: 'Lower numbers appear first', cols: 6, tab: 'settings' }
const active: Field = { key: 'is_active', label: 'Active (visible on the website)', type: 'switch', cols: 6, tab: 'settings' }
const updated: Column = { title: 'Updated', key: 'updated_at', kind: 'date' }

export const MODULES: Record<string, ModuleDef> = {
  pages: {
    key: 'pages', title: 'Pages', singular: 'page', icon: 'ri-pages-line', image: false,
    subtitle: 'Static pages. A page with slug about, safety, privacy or terms replaces the built-in page of that name.',
    defaultSort: { key: 'position', order: 'asc' },
    columns: [{ title: 'Title', key: 'title', sortable: true }, { title: 'Slug', key: 'slug' }, { title: 'Views', key: 'views', sortable: true }, { title: 'Active', key: 'is_active', kind: 'bool' }, { ...updated, sortable: true }],
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, max: 160 },
      { key: 'slug', label: 'Slug', type: 'slug', hint: 'Leave empty to generate from the title' },
      { key: 'excerpt', label: 'Intro', type: 'textarea', max: 300 },
      { key: 'body', label: 'Content', type: 'richtext', required: true },
      position, active, ...seo,
    ],
    defaults: { is_active: true, position: 0 },
    publicUrl: i => `/pages/${i.slug}`,
  },
  posts: {
    key: 'posts', title: 'Blog & news', singular: 'post', icon: 'ri-article-line', image: true,
    subtitle: 'Articles are published once active and the publish date has passed. News items may link to an external story.',
    defaultSort: { key: 'published_at', order: 'desc' },
    columns: [{ title: '', key: 'image_url', kind: 'image' }, { title: 'Title', key: 'title', sortable: true }, { title: 'Type', key: 'type', kind: 'chip' }, { title: 'Category', key: 'category', kind: 'category' }, { title: 'Published', key: 'published_at', sortable: true, kind: 'date' }, { title: 'Views', key: 'views', sortable: true }, { title: 'Active', key: 'is_active', kind: 'bool' }],
    fields: [
      { key: 'type', label: 'Type', type: 'select', required: true, options: [{ title: 'Blog', value: 'blog' }, { title: 'News & update', value: 'news' }], cols: 6 },
      { key: 'category_id', label: 'Blog category', type: 'category', scope: 'blog', cols: 6 },
      { key: 'title', label: 'Title', type: 'text', required: true, max: 200 },
      { key: 'slug', label: 'Slug', type: 'slug', hint: 'Leave empty to generate from the title' },
      { key: 'excerpt', label: 'Summary', type: 'textarea', max: 400 },
      { key: 'body', label: 'Content', type: 'richtext', hint: 'Required unless an external link is given' },
      { key: 'external_url', label: 'External link (news)', type: 'link', hint: 'https:// only', tab: 'settings' },
      { key: 'author_name', label: 'Author', type: 'text', max: 120, cols: 6, tab: 'settings' },
      { key: 'published_at', label: 'Publish date', type: 'datetime', cols: 6, tab: 'settings', hint: 'Empty = draft' },
      { key: 'is_featured', label: 'Featured', type: 'switch', cols: 6, tab: 'settings' },
      active, ...seo,
    ],
    filters: [
      { key: 'type', label: 'Type', options: [{ title: 'All', value: null }, { title: 'Blog', value: 'blog' }, { title: 'News', value: 'news' }] },
    ],
    defaults: { type: 'blog', is_active: true, is_featured: false },
    publicUrl: i => `/${i.type}/${i.slug}`,
  },
  categories: {
    key: 'categories', title: 'Categories', singular: 'category', icon: 'ri-folders-line', image: false,
    subtitle: 'Blog categories and FAQ groups.',
    defaultSort: { key: 'position', order: 'asc' },
    columns: [{ title: 'Name', key: 'name', sortable: true }, { title: 'Scope', key: 'scope', kind: 'chip' }, { title: 'Slug', key: 'slug' }, { title: 'Order', key: 'position', sortable: true }, { title: 'Active', key: 'is_active', kind: 'bool' }],
    fields: [
      { key: 'scope', label: 'Used for', type: 'select', required: true, options: [{ title: 'Blog', value: 'blog' }, { title: 'FAQ', value: 'faq' }], cols: 6 },
      { key: 'name', label: 'Name', type: 'text', required: true, max: 120, cols: 6 },
      { key: 'slug', label: 'Slug', type: 'slug' },
      { key: 'description', label: 'Description', type: 'textarea', max: 500 },
      position, active,
    ],
    filters: [{ key: 'scope', label: 'Scope', options: [{ title: 'All', value: null }, { title: 'Blog', value: 'blog' }, { title: 'FAQ', value: 'faq' }] }],
    defaults: { scope: 'blog', is_active: true, position: 0 },
  },
  faqs: {
    key: 'faqs', title: 'FAQs', singular: 'FAQ', icon: 'ri-question-answer-line', image: false,
    subtitle: 'Questions shown on /faqs, grouped by FAQ category.',
    defaultSort: { key: 'position', order: 'asc' },
    columns: [{ title: 'Question', key: 'question', sortable: true }, { title: 'Group', key: 'category', kind: 'category' }, { title: 'Order', key: 'position', sortable: true }, { title: 'Active', key: 'is_active', kind: 'bool' }],
    fields: [
      { key: 'category_id', label: 'Group', type: 'category', scope: 'faq' },
      { key: 'question', label: 'Question', type: 'text', required: true, max: 300 },
      { key: 'answer', label: 'Answer', type: 'richtext', required: true },
      position, active,
    ],
    defaults: { is_active: true, position: 0 },
  },
  notices: {
    key: 'notices', title: 'Notices', singular: 'notice', icon: 'ri-megaphone-line', image: false,
    subtitle: 'Announcements on /notices and the member dashboard, limited by audience and visibility window.',
    defaultSort: { key: 'position', order: 'asc' },
    columns: [{ title: 'Title', key: 'title', sortable: true }, { title: 'Audience', key: 'audience', kind: 'chip' }, { title: 'From', key: 'visible_from', sortable: true, kind: 'date' }, { title: 'Until', key: 'visible_until', kind: 'date' }, { title: 'Pinned', key: 'is_pinned', kind: 'bool' }, { title: 'Active', key: 'is_active', kind: 'bool' }],
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, max: 200 },
      { key: 'slug', label: 'Slug', type: 'slug' },
      { key: 'body', label: 'Content', type: 'richtext', required: true },
      { key: 'audience', label: 'Audience', type: 'select', required: true, options: audience, cols: 6, tab: 'settings' },
      { key: 'is_pinned', label: 'Pinned', type: 'switch', cols: 6, tab: 'settings' },
      { key: 'visible_from', label: 'Visible from', type: 'datetime', cols: 6, tab: 'settings' },
      { key: 'visible_until', label: 'Visible until', type: 'datetime', cols: 6, tab: 'settings' },
      position, active,
    ],
    filters: [{ key: 'audience', label: 'Audience', options: [{ title: 'All', value: null }, ...audience] }],
    defaults: { audience: 'all', is_pinned: false, is_active: true, position: 0 },
    publicUrl: i => `/notices/${i.slug}`,
  },
  sliders: {
    key: 'sliders', title: 'Sliders', singular: 'slide', icon: 'ri-slideshow-3-line', image: true,
    subtitle: 'Featured carousel on the home page.',
    defaultSort: { key: 'position', order: 'asc' },
    columns: [{ title: '', key: 'image_url', kind: 'image' }, { title: 'Title', key: 'title', sortable: true }, { title: 'Button', key: 'button_text' }, { title: 'Order', key: 'position', sortable: true }, { title: 'Active', key: 'is_active', kind: 'bool' }],
    fields: [
      { key: 'title', label: 'Heading', type: 'text', required: true, max: 160 },
      { key: 'subtitle', label: 'Sub-heading', type: 'textarea', max: 300 },
      { key: 'button_text', label: 'Button text', type: 'text', max: 60, cols: 6 },
      { key: 'button_url', label: 'Button link', type: 'link', hint: '/app/explore or https://…', cols: 6 },
      { key: 'new_tab', label: 'Open link in a new tab', type: 'switch', cols: 6 },
      position, active,
    ],
    defaults: { new_tab: false, is_active: true, position: 0 },
  },
  testimonials: {
    key: 'testimonials', title: 'Testimonials', singular: 'testimonial', icon: 'ri-chat-quote-line', image: true,
    subtitle: 'Shown on the home page. Publish only with the person\'s consent.',
    defaultSort: { key: 'position', order: 'asc' },
    columns: [{ title: '', key: 'image_url', kind: 'image' }, { title: 'Name', key: 'name', sortable: true }, { title: 'Role', key: 'role' }, { title: 'Rating', key: 'rating', sortable: true, kind: 'rating' }, { title: 'Active', key: 'is_active', kind: 'bool' }],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, max: 120, cols: 6 },
      { key: 'role', label: 'Role / place', type: 'text', max: 120, cols: 6 },
      { key: 'quote', label: 'Quote', type: 'textarea', required: true, max: 2000 },
      { key: 'rating', label: 'Rating', type: 'rating' },
      position, active,
    ],
    defaults: { is_active: true, position: 0, rating: null },
  },
  popups: {
    key: 'popups', title: 'Popups', singular: 'popup', icon: 'ri-window-line', image: true,
    subtitle: 'Shown once per browser (again after an edit) within the date window.',
    defaultSort: { key: 'position', order: 'asc' },
    columns: [{ title: '', key: 'image_url', kind: 'image' }, { title: 'Title', key: 'title', sortable: true }, { title: 'Audience', key: 'audience', kind: 'chip' }, { title: 'Starts', key: 'starts_at', sortable: true, kind: 'date' }, { title: 'Ends', key: 'ends_at', kind: 'date' }, { title: 'Active', key: 'is_active', kind: 'bool' }],
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, max: 160 },
      { key: 'body', label: 'Content', type: 'richtext' },
      { key: 'button_text', label: 'Button text', type: 'text', max: 60, cols: 6 },
      { key: 'button_url', label: 'Button link', type: 'link', cols: 6 },
      { key: 'audience', label: 'Audience', type: 'select', required: true, options: audience, cols: 6, tab: 'settings' },
      { key: 'starts_at', label: 'Starts', type: 'datetime', cols: 6, tab: 'settings' },
      { key: 'ends_at', label: 'Ends', type: 'datetime', cols: 6, tab: 'settings' },
      position, active,
    ],
    defaults: { audience: 'all', is_active: true, position: 0 },
  },
}

/** "2026-12-03T10:15:00+00:00" → "2026-12-03 15:45" (browser local) for the picker. */
export const isoToPicker = (iso: string | null | undefined): string => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Picker local "Y-m-d H:i" → ISO with offset (server stores UTC). */
export const pickerToIso = (value: string | null | undefined): string | null => {
  if (!value) return null
  const d = new Date(value.replace(' ', 'T'))
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}
