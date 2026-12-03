<script setup lang="ts">
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'

/**
 * Rich text for CMS content (Tiptap, MIT). The output is HTML that the
 * server sanitises again with an allow-list, so this editor only offers the
 * formatting the website can render: headings, lists, links, quotes, images
 * from the media library.
 */
const props = withDefaults(defineProps<{ modelValue: string | null; label?: string; errorMessages?: string | string[]; minHeight?: string }>(), { minHeight: '260px' })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const editor = useEditor({
  content: props.modelValue ?? '',
  extensions: [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: { openOnClick: false, autolink: true, protocols: ['http', 'https', 'mailto', 'tel'], HTMLAttributes: { rel: 'noopener noreferrer' } },
    }),
    Image.configure({ inline: false }),
  ],
  onUpdate: ({ editor: e }) => emit('update:modelValue', e.isEmpty ? '' : e.getHTML()),
})

watch(() => props.modelValue, value => {
  const e = editor.value
  if (e && (value ?? '') !== e.getHTML())
    e.commands.setContent(value ?? '', { emitUpdate: false })
})
onBeforeUnmount(() => editor.value?.destroy())

const mediaOpen = ref(false)
const insertImage = (media: { url: string; alt_text: string | null; title: string }) => {
  editor.value?.chain().focus().setImage({ src: media.url, alt: media.alt_text ?? media.title }).run()
  mediaOpen.value = false
}

const setLink = () => {
  const e = editor.value
  if (!e) return
  const previous = e.getAttributes('link').href as string | undefined
  const url = window.prompt('Link URL (https://…, /path, mailto: or tel:)', previous ?? 'https://')
  if (url === null) return
  if (url.trim() === '') { e.chain().focus().extendMarkRange('link').unsetLink().run(); return }
  if (!/^(https?:\/\/|\/(?!\/)|mailto:|tel:)/i.test(url.trim())) { window.alert('Use an https:// link, a site path starting with "/", mailto: or tel:.'); return }
  const external = /^https?:\/\//i.test(url.trim())
  e.chain().focus().extendMarkRange('link').setLink({ href: url.trim(), target: external ? '_blank' : null }).run()
}

type Tool = { icon: string; title: string; action: () => void; active?: () => boolean }
const tools = computed<Tool[][]>(() => {
  const e = editor.value
  if (!e) return []
  const c = () => e.chain().focus()
  return [
    [
      { icon: 'ri-bold', title: 'Bold', action: () => c().toggleBold().run(), active: () => e.isActive('bold') },
      { icon: 'ri-italic', title: 'Italic', action: () => c().toggleItalic().run(), active: () => e.isActive('italic') },
      { icon: 'ri-underline', title: 'Underline', action: () => c().toggleUnderline().run(), active: () => e.isActive('underline') },
      { icon: 'ri-strikethrough', title: 'Strikethrough', action: () => c().toggleStrike().run(), active: () => e.isActive('strike') },
    ],
    [
      { icon: 'ri-h-2', title: 'Heading', action: () => c().toggleHeading({ level: 2 }).run(), active: () => e.isActive('heading', { level: 2 }) },
      { icon: 'ri-h-3', title: 'Subheading', action: () => c().toggleHeading({ level: 3 }).run(), active: () => e.isActive('heading', { level: 3 }) },
      { icon: 'ri-list-unordered', title: 'Bullet list', action: () => c().toggleBulletList().run(), active: () => e.isActive('bulletList') },
      { icon: 'ri-list-ordered', title: 'Numbered list', action: () => c().toggleOrderedList().run(), active: () => e.isActive('orderedList') },
      { icon: 'ri-double-quotes-l', title: 'Quote', action: () => c().toggleBlockquote().run(), active: () => e.isActive('blockquote') },
      { icon: 'ri-separator', title: 'Divider', action: () => c().setHorizontalRule().run() },
    ],
    [
      { icon: 'ri-link', title: 'Link', action: setLink, active: () => e.isActive('link') },
      { icon: 'ri-image-add-line', title: 'Image from media library', action: () => { mediaOpen.value = true } },
    ],
    [
      { icon: 'ri-arrow-go-back-line', title: 'Undo', action: () => c().undo().run() },
      { icon: 'ri-arrow-go-forward-line', title: 'Redo', action: () => c().redo().run() },
      { icon: 'ri-format-clear', title: 'Clear formatting', action: () => c().unsetAllMarks().clearNodes().run() },
    ],
  ]
})
const errors = computed(() => (Array.isArray(props.errorMessages) ? props.errorMessages : props.errorMessages ? [props.errorMessages] : []))
</script>

<template>
  <div>
    <div v-if="label" class="text-body-2 mb-1">{{ label }}</div>
    <div class="rte" :class="{ 'rte--error': errors.length }">
      <div class="rte__toolbar">
        <template v-for="(group, gi) in tools" :key="gi">
          <VBtn
            v-for="tool in group" :key="tool.title" :icon="tool.icon" size="small" density="comfortable" variant="text"
            :color="tool.active?.() ? 'primary' : undefined" :title="tool.title" :aria-label="tool.title" @click="tool.action"
          />
          <VDivider v-if="gi < tools.length - 1" vertical class="mx-1" />
        </template>
      </div>
      <EditorContent :editor="editor" class="rte__content" :style="{ minBlockSize: minHeight }" />
    </div>
    <div v-for="m in errors" :key="m" class="text-error text-caption mt-1">{{ m }}</div>
    <MediaPicker v-model="mediaOpen" @select="insertImage" />
  </div>
</template>

<style lang="scss">
.rte {
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  &--error { border-color: rgb(var(--v-theme-error)); }
  &__toolbar {
    display: flex; flex-wrap: wrap; align-items: center; gap: 2px; padding: 4px 6px;
    border-block-end: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  }
  &__content {
    padding: 12px 16px; overflow-y: auto; max-block-size: 60vh;
    .ProseMirror { outline: none; min-block-size: inherit; }
    .ProseMirror > * + * { margin-block-start: .6em; }
    h2 { font-size: 1.35rem; font-weight: 600; } h3 { font-size: 1.15rem; font-weight: 600; } h4 { font-weight: 600; }
    ul, ol { padding-inline-start: 1.4em; }
    blockquote { border-inline-start: 3px solid rgba(var(--v-theme-primary), .4); padding-inline-start: 12px; opacity: .85; }
    img { max-inline-size: 100%; block-size: auto; border-radius: 8px; }
    a { color: rgb(var(--v-theme-primary)); text-decoration: underline; }
    img.ProseMirror-selectednode { outline: 2px solid rgb(var(--v-theme-primary)); }
  }
}
</style>
