<template>
  <!-- eslint-disable vue/no-v-html -->
  <!-- 1. HTML / SVG string, e.g. '<i class="ri-home-line"></i>' or '<svg>...</svg>' -->
  <span v-if="isHtml" class="r-icon r-icon--html" :style="style" v-bind="a11y" v-html="html" />
  <!-- eslint-enable vue/no-v-html -->

  <!-- 2. icon-font class, e.g. 'ri-home-line' -->
  <i v-else-if="isFont" class="r-icon" :class="iconName" :style="style" v-bind="a11y" />

  <!-- 3. Iconify name via Nuxt UI, e.g. 'i-lucide-user' / 'lucide:user' -->
  <UIcon v-else-if="iconName" :name="iconName" class="r-icon" :style="style" v-bind="a11y" />
</template>

<script setup>
/**
 * RIcon: one icon component for icon-font classes, Iconify names and HTML/SVG strings.
 *
 *   <RIcon name="ri-home-line" />                         Remix (or fa- / bi-) font class
 *   <RIcon name="i-lucide-user" :size="20" />             Iconify via UIcon
 *   <RIcon name='<i class="ri-home-line"></i>' />          HTML string (sanitized)
 *   <RIcon name="<svg>...</svg>" trusted />                HTML string from your own code (not sanitized)
 *   <RIcon name="ri-delete-bin-line" label="Delete" />     meaningful icon: gets role="img" + aria-label
 *
 * `class` and `style` are NOT props: they fall through to the root element, so they work on all three branches.
 */
defineOptions({ name: 'RIcon' })

const props = defineProps({
  name: { type: String, default: '' },
  size: { type: [Number, String], default: undefined }, // 20 | '20' -> px, '1.5rem' -> as is
  label: { type: String, default: '' }, // accessible name; without it the icon is decorative
  trusted: { type: Boolean, default: false }, // skip the HTML sanitizer (only for strings you wrote yourself)
})

/* ───────── classification ───────── */
const FONT_PREFIXES = ['ri-', 'fa-', 'fas ', 'far ', 'fab ', 'bi-', 'bi '] // icon-font class styles

const iconName = computed(() => (typeof props.name === 'string' ? props.name.trim() : ''))
const isHtml = computed(() => /<\/?[a-z][^>]*>/i.test(iconName.value))
const isFont = computed(() => FONT_PREFIXES.some((p) => iconName.value.startsWith(p)))

/* ───────── output ───────── */
const style = computed(() => {
  const s = props.size
  if (s === undefined || s === null || s === '') return undefined
  const n = Number(s)
  return { fontSize: Number.isFinite(n) ? `${n}px` : String(s) }
})

// decorative by default; a label turns it into an image for screen readers
const a11y = computed(() => (props.label ? { role: 'img', 'aria-label': props.label } : { 'aria-hidden': 'true' }))

/* ───────── HTML sanitizer ─────────
   Rebuilds the markup from scratch: only allow-listed tags and attributes are written out,
   everything else (script, style, on* handlers, javascript: URLs, foreignObject, use ...) is dropped.
   Pure string code, so server and client render identical HTML (no hydration mismatch).
   For user-generated content prefer a dedicated library such as DOMPurify. */
const SAFE_TAGS = new Set([
  'i', 'span', 'b', 'strong', 'em', 'img', 'title',
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
])
const SAFE_ATTRS = new Set([
  'class', 'width', 'height', 'viewbox', 'xmlns', 'focusable', 'transform', 'opacity',
  'fill', 'fill-opacity', 'fill-rule', 'clip-rule',
  'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points',
  'src', 'alt',
])
const SAFE_SRC = /^(https?:\/\/|\/(?!\/)|data:image\/(png|jpe?g|gif|webp);base64,)/i // no svg data URIs, no javascript:
const BAD_VALUE = /[<>"'`]|javascript:|expression\(|url\(/i

const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g
const ATTR_RE = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function sanitize(input) {
  const src = input
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '') // drop the element AND its contents
  let out = ''
  let last = 0
  let m
  TAG_RE.lastIndex = 0
  while ((m = TAG_RE.exec(src))) {
    out += esc(src.slice(last, m.index))
    last = TAG_RE.lastIndex
    const [, closing, rawName, rawAttrs, selfClose] = m
    const tag = rawName.toLowerCase()
    if (!SAFE_TAGS?.has(tag)) continue
    if (closing) {
      out += `</${tag}>`
      continue
    }

    let attrs = ''
    let hasSrc = false
    let a
    ATTR_RE.lastIndex = 0
    while ((a = ATTR_RE.exec(rawAttrs))) {
      const name = a[1].toLowerCase()
      if (!SAFE_ATTRS?.has(name)) continue
      const value = (a[2] ?? a[3] ?? a[4] ?? '').trim()
      if (name === 'src') {
        if (tag !== 'img' || !SAFE_SRC.test(value)) continue
        hasSrc = true
      } else if (BAD_VALUE.test(value)) continue
      attrs += ` ${name === 'viewbox' ? 'viewBox' : name}="${esc(value)}"`
    }
    if (tag === 'img' && !hasSrc) continue // an image without a safe source is dropped
    out += `<${tag}${attrs}${selfClose ? '/' : ''}>`
  }
  return out + esc(src.slice(last))
}

const html = computed(() => (props.trusted ? iconName.value : sanitize(iconName.value)))
</script>

<style lang="scss">
.r-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  font-size: 1em;
  line-height: 1;
  vertical-align: middle;

  &--html {
    svg {
      display: block;
      width: 1em;
      height: 1em;
      // fill solid icons, but leave outline icons (fill="none") alone
      &:not([fill]) { fill: currentColor; }
    }
    img {
      display: block;
      width: 1em;
      height: 1em;
      object-fit: contain;
    }
  }
}
</style>