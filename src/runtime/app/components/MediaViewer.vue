<template>
  <Teleport to="body">
    <Transition name="mv">
      <div
        v-if="modelValue"
        class="mv-root"
        :class="{ 'is-expanded': expanded }"
        @mousedown.self="close"
      >
        <div
          ref="panelRef"
          class="mv-panel"
          role="dialog"
          aria-modal="true"
          :aria-label="t('media_viewer')"
          tabindex="-1"
        >
          <!-- ── Title bar ─────────────────────────────────────────────── -->
          <header class="mv-titlebar" @dblclick.self="toggleExpanded">
            <div class="mv-titlebar__start">
              <div class="mv-lights">
                <button
                  type="button"
                  class="mv-light mv-light--close"
                  :title="t('close')"
                  :aria-label="t('close')"
                  @click="close"
                >
                  <UIcon name="i-lucide-x" class="mv-light__glyph" />
                </button>
                <button
                  type="button"
                  class="mv-light mv-light--zoom"
                  :title="expanded ? t('exit_fullscreen') : t('fullscreen')"
                  :aria-label="expanded ? t('exit_fullscreen') : t('fullscreen')"
                  @click="toggleExpanded"
                >
                  <UIcon
                    :name="expanded ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'"
                    class="mv-light__glyph"
                  />
                </button>
              </div>

              <div v-if="hasMany" class="mv-titlebar__nav">
                <button
                  type="button"
                  class="mv-tool"
                  :title="t('previous')"
                  :aria-label="t('previous')"
                  @click="prev"
                >
                  <UIcon name="i-lucide-chevron-left" class="size-4" />
                </button>
                <button
                  type="button"
                  class="mv-tool"
                  :title="t('next')"
                  :aria-label="t('next')"
                  @click="next"
                >
                  <UIcon name="i-lucide-chevron-right" class="size-4" />
                </button>
              </div>
            </div>

            <div class="mv-titlebar__title">
              <template v-if="current">
                <span class="mv-title">
                  <UIcon :name="iconOf(current)" class="size-4 shrink-0" />
                  <span class="mv-ellipsis">{{ title }}</span>
                </span>
                <span class="mv-subtitle mv-ellipsis">{{ subtitle }}</span>
              </template>
            </div>

            <div class="mv-titlebar__end">
              <template v-if="hasUrl">
                <button
                  type="button"
                  class="mv-tool"
                  :disabled="downloading"
                  :title="downloading ? t('downloading') : t('download')"
                  :aria-label="t('download')"
                  @click="downloadFile"
                >
                  <UIcon
                    :name="downloading ? 'i-lucide-loader-circle' : 'i-lucide-download'"
                    class="size-4"
                    :class="{ 'mv-spin': downloading }"
                  />
                </button>
                <button
                  type="button"
                  class="mv-tool"
                  :title="urlCopied ? t('copied') : t('copy_url')"
                  :aria-label="t('copy_url')"
                  @click="copyUrl"
                >
                  <UIcon :name="urlCopied ? 'i-lucide-check' : 'i-lucide-link'" class="size-4" />
                </button>
                <a
                  class="mv-tool"
                  :href="current.fileUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  :title="t('open_in_new_tab')"
                  :aria-label="t('open_in_new_tab')"
                >
                  <UIcon name="i-lucide-external-link" class="size-4" />
                </a>
              </template>
            </div>
          </header>

          <!-- ── Stage ─────────────────────────────────────────────────── -->
          <main class="mv-stage" @wheel="onWheel">
            <!-- nothing to show -->
            <div v-if="!current" class="mv-card">
              <UIcon name="i-lucide-image-off" class="mv-card__icon" />
              <p class="mv-card__name">{{ t('no_media_to_display') }}</p>
              <div class="mv-card__actions">
                <button type="button" class="mv-btn" @click="close">{{ t('close') }}</button>
              </div>
            </div>

            <!-- load failure (image / video / audio) -->
            <div v-else-if="status === 'error'" class="mv-card">
              <UIcon :name="errorIcon" class="mv-card__icon" />
              <p class="mv-card__name">{{ errorTitle }}</p>
              <p class="mv-card__hint">{{ hints.loadFailed }}</p>
              <div v-if="hasUrl" class="mv-card__actions">
                <a
                  class="mv-btn mv-btn--primary"
                  :href="current.fileUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <UIcon name="i-lucide-external-link" class="size-4" />
                  {{ t('open_directly') }}
                </a>
              </div>
            </div>

            <template v-else>
              <!-- IMAGE -->
              <template v-if="currentType === 'image'">
                <img
                  :key="`${currentIndex}-${current.fileUrl}`"
                  class="mv-img"
                  :class="{
                    'is-loading': status === 'loading',
                    'is-zoomed': zoom > 1,
                    'is-panning': panning,
                  }"
                  :src="current.fileUrl"
                  :alt="title"
                  :style="imgStyle"
                  draggable="false"
                  @load="onImgLoad"
                  @error="onMediaError"
                  @pointerdown="onPointerDown"
                  @pointermove="onPointerMove"
                  @pointerup="onPointerUp"
                  @pointercancel="onPointerUp"
                  @dblclick="toggleZoom"
                >
                <div v-if="status === 'loading'" class="mv-spinner" role="status" :aria-label="t('loading')">
                  <UIcon name="i-lucide-loader-circle" class="size-7 mv-spin" />
                </div>
                <div v-else class="mv-zoombar">
                  <button type="button" class="mv-tool" :title="t('zoom_out')" :aria-label="t('zoom_out')" @click="zoomOut">
                    <UIcon name="i-lucide-zoom-out" class="size-4" />
                  </button>
                  <span class="mv-zoombar__label">{{ Math.round(zoom * 100) }}%</span>
                  <button type="button" class="mv-tool" :title="t('zoom_in')" :aria-label="t('zoom_in')" @click="zoomIn">
                    <UIcon name="i-lucide-zoom-in" class="size-4" />
                  </button>
                  <button type="button" class="mv-tool" :title="t('reset_zoom')" :aria-label="t('reset_zoom')" @click="resetView">
                    <UIcon name="i-lucide-rotate-ccw" class="size-4" />
                  </button>
                </div>
              </template>

              <!-- VIDEO -->
              <video
                v-else-if="currentType === 'video'"
                :key="`${currentIndex}-${current.fileUrl}`"
                class="mv-video"
                :src="current.fileUrl"
                controls
                autoplay
                playsinline
                @error="onMediaError"
              />

              <!-- AUDIO -->
              <div v-else-if="currentType === 'audio'" class="mv-card">
                <UIcon name="i-lucide-music" class="mv-card__icon" />
                <p class="mv-card__name">{{ title }}</p>
                <audio
                  :key="`${currentIndex}-${current.fileUrl}`"
                  class="mv-audio"
                  :src="current.fileUrl"
                  controls
                  autoplay
                  @error="onMediaError"
                />
              </div>

              <!-- DOCUMENT / UNKNOWN -->
              <div v-else class="mv-card">
                <UIcon :name="iconOf(current)" class="mv-card__icon" />
                <p class="mv-card__name">{{ title }}</p>
                <p v-if="sizeLabel" class="mv-card__meta">{{ sizeLabel }}</p>
                <p class="mv-card__hint">{{ hasUrl ? hints.noPreview : t('no_download_url') }}</p>
                <div v-if="hasUrl" class="mv-card__actions">
                  <a
                    class="mv-btn"
                    :href="current.fileUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <UIcon name="i-lucide-external-link" class="size-4" />
                    {{ t('open') }}
                  </a>
                  <button
                    type="button"
                    class="mv-btn mv-btn--primary"
                    :disabled="downloading"
                    @click="downloadFile"
                  >
                    <UIcon
                      :name="downloading ? 'i-lucide-loader-circle' : 'i-lucide-download'"
                      class="size-4"
                      :class="{ 'mv-spin': downloading }"
                    />
                    {{ t('download') }}
                  </button>
                </div>
              </div>
            </template>
          </main>

          <!-- ── Filmstrip ─────────────────────────────────────────────── -->
          <footer v-if="hasMany" ref="stripRef" class="mv-strip">
            <button
              v-for="(item, i) in items"
              :key="item.id ?? i"
              type="button"
              class="mv-thumb"
              :class="{ 'is-active': i === currentIndex }"
              :aria-current="i === currentIndex ? 'true' : undefined"
              :aria-label="item.fileName || item.altText || String(i + 1)"
              :title="item.fileName || item.altText"
              @click="goTo(i)"
            >
              <img
                v-if="thumbSrc(item, i)"
                :src="thumbSrc(item, i)"
                alt=""
                loading="lazy"
                draggable="false"
                @error="thumbFailed.add(thumbKey(item, i))"
              >
              <UIcon v-else :name="iconOf(item)" class="mv-thumb__icon" />
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'

/**
 * Quick Look style media viewer.
 *
 * v-model        → open / close
 * v-model:index  → which item is shown (optional; kept in sync when bound)
 * items          → [{ id?, fileUrl, thumbnailUrl?, fileName?, altText?, mediaType?, mimeType?, fileSize? }]
 *
 * Section order matters: state first, then helpers, then watchers last, so nothing runs
 * against a binding that has not been initialised yet.
 */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  items: { type: Array, default: () => [] },
  index: { type: Number, default: 0 },
})
const emit = defineEmits(['update:modelValue', 'update:index'])

const { t } = useI18n()
const toast = useToast()

// ═════════════════════════════════════════════════════════════════════════════
// State
// ═════════════════════════════════════════════════════════════════════════════
const ZOOM_MIN = 0.5
const ZOOM_MAX = 5
const ZOOM_STEP = 1.25

const panelRef = ref(null)
const stripRef = ref(null)

const currentIndex = ref(0)
const status = ref('ready') // 'loading' | 'ready' | 'error'
const expanded = ref(false)

const zoom = ref(1)
const offset = ref({ x: 0, y: 0 })
const panning = ref(false)

const downloading = ref(false)
const urlCopied = ref(false)
const thumbFailed = reactive(new Set())

// non-reactive bookkeeping
const pointers = new Map()
let panOrigin = { x: 0, y: 0 }
let pinch = null
let opener = null
let listening = false
let scrollLocked = false
let previousOverflow = ''
let copyTimer = null

// ═════════════════════════════════════════════════════════════════════════════
// Type detection
// ═════════════════════════════════════════════════════════════════════════════
const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'avif', 'bmp']
const VIDEO_EXT = ['mp4', 'webm', 'ogv', 'mov', 'avi', 'mkv']
const AUDIO_EXT = ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a']

/** Extension from a file name or URL path (query / hash ignored). '' when there is none. */
function extOf(value) {
  const clean = String(value ?? '').split(/[?#]/)[0]
  const dot = clean.lastIndexOf('.')
  const ext = dot > -1 ? clean.slice(dot + 1).toLowerCase() : ''
  return /^[a-z0-9]{1,5}$/.test(ext) ? ext : ''
}

const itemExt = (item) => extOf(item?.fileName) || extOf(item?.fileUrl)

/** 'image' | 'video' | 'audio' | 'file' — media type first, then MIME, then extension. */
function typeOf(item) {
  const declared = String(item?.mediaType ?? '').toUpperCase()
  if (declared === 'IMAGE') return 'image'
  if (declared === 'VIDEO') return 'video'
  if (declared === 'AUDIO') return 'audio'
  if (declared === 'DOCUMENT') return 'file'

  const mime = String(item?.mimeType ?? '').toLowerCase()
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime) return 'file'

  const ext = itemExt(item)
  if (IMAGE_EXT.includes(ext)) return 'image'
  if (VIDEO_EXT.includes(ext)) return 'video'
  if (AUDIO_EXT.includes(ext)) return 'audio'
  return 'file'
}

const FILE_ICONS = {
  pdf: 'i-lucide-file-text',
  doc: 'i-lucide-file-text',
  docx: 'i-lucide-file-text',
  txt: 'i-lucide-file-text',
  xls: 'i-lucide-file-spreadsheet',
  xlsx: 'i-lucide-file-spreadsheet',
  csv: 'i-lucide-file-spreadsheet',
  ppt: 'i-lucide-presentation',
  pptx: 'i-lucide-presentation',
  zip: 'i-lucide-file-archive',
  rar: 'i-lucide-file-archive',
  '7z': 'i-lucide-file-archive',
}

function iconOf(item) {
  const type = typeOf(item)
  if (type === 'image') return 'i-lucide-file-image'
  if (type === 'video') return 'i-lucide-file-video'
  if (type === 'audio') return 'i-lucide-file-audio'
  return FILE_ICONS[itemExt(item)] ?? 'i-lucide-file-question'
}

function formatSize(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(1)} GB`
}

// ═════════════════════════════════════════════════════════════════════════════
// Derived
// ═════════════════════════════════════════════════════════════════════════════
const total = computed(() => props.items.length)
const hasMany = computed(() => total.value > 1)
const current = computed(() => props.items[currentIndex.value] ?? null)
const currentType = computed(() => (current.value ? typeOf(current.value) : 'file'))
const hasUrl = computed(() => Boolean(current.value?.fileUrl))
const sizeLabel = computed(() => formatSize(current.value?.fileSize))

const title = computed(
  () => current.value?.altText || current.value?.fileName || t('unknown_file'),
)
const subtitle = computed(() =>
  [
    hasMany.value ? `${currentIndex.value + 1} / ${total.value}` : '',
    sizeLabel.value,
    current.value?.mimeType,
  ].filter(Boolean).join(' · '),
)

const errorIcon = computed(
  () => ({ image: 'i-lucide-image-off', video: 'i-lucide-video-off' })[currentType.value] ?? 'i-lucide-circle-alert',
)
const errorTitle = computed(
  () => ({
    image: t('failed_to_load_image'),
    video: t('failed_to_load_video'),
    audio: t('failed_to_load_audio'),
  })[currentType.value] ?? t('unknown_file'),
)

// Long sentences are inline en / km pairs; short labels are snake_case keys.
const hints = computed(() => ({
  loadFailed: tBy({
    en: 'The file could not be loaded. It may have been moved or deleted, or you may not have permission to view it.',
    km: 'មិនអាចផ្ទុកឯកសារបានទេ។ ឯកសារអាចត្រូវបានផ្លាស់ទី ឬលុប ឬអ្នកអាចគ្មានសិទ្ធិមើលវា។',
  }),
  noPreview: tBy({
    en: 'This file type cannot be previewed here. Open it in a new tab or download it to view it.',
    km: 'ប្រភេទឯកសារនេះមិនអាចមើលជាមុននៅទីនេះបានទេ។ សូមបើកវានៅក្នុងផ្ទាំងថ្មី ឬទាញយកដើម្បីមើល។',
  }),
}))

const imgStyle = computed(() => ({
  transform: `scale(${zoom.value}) translate(${offset.value.x / zoom.value}px, ${offset.value.y / zoom.value}px)`,
}))

// filmstrip thumbnails
const thumbKey = (item, i) => String(item.id ?? i)
function thumbSrc(item, i) {
  if (thumbFailed.has(thumbKey(item, i))) return ''
  return item.thumbnailUrl || (typeOf(item) === 'image' ? item.fileUrl : '') || ''
}

// ═════════════════════════════════════════════════════════════════════════════
// Navigation
// ═════════════════════════════════════════════════════════════════════════════
function clampIndex(value) {
  if (!total.value) return 0
  const n = Number.isFinite(value) ? Math.trunc(value) : 0
  return Math.min(Math.max(n, 0), total.value - 1)
}

function goTo(i) {
  if (!total.value) return
  currentIndex.value = ((i % total.value) + total.value) % total.value
}
const prev = () => goTo(currentIndex.value - 1)
const next = () => goTo(currentIndex.value + 1)
const close = () => emit('update:modelValue', false)
const toggleExpanded = () => { expanded.value = !expanded.value }

async function scrollStripToActive() {
  await nextTick()
  stripRef.value
    ?.querySelector('[aria-current="true"]')
    ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
}

// ═════════════════════════════════════════════════════════════════════════════
// Load status
// ═════════════════════════════════════════════════════════════════════════════
function resetStatus() {
  status.value = current.value && currentType.value === 'image' ? 'loading' : 'ready'
}
const onImgLoad = () => { status.value = 'ready' }
const onMediaError = () => { status.value = 'error' }

// ═════════════════════════════════════════════════════════════════════════════
// Zoom & pan (images). Pointer events cover mouse, touch and pen; one pointer pans, two pinch.
// ═════════════════════════════════════════════════════════════════════════════
const clampZoom = (v) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v))

function setZoom(value) {
  zoom.value = clampZoom(value)
  if (zoom.value <= 1) offset.value = { x: 0, y: 0 }
}
const zoomIn = () => setZoom(zoom.value * ZOOM_STEP)
const zoomOut = () => setZoom(zoom.value / ZOOM_STEP)
const toggleZoom = () => setZoom(zoom.value > 1 ? 1 : 2)

function resetView() {
  zoom.value = 1
  offset.value = { x: 0, y: 0 }
  panning.value = false
  pointers.clear()
  pinch = null
}

function onWheel(event) {
  if (currentType.value !== 'image' || status.value !== 'ready') return
  event.preventDefault()
  const delta = Math.max(-100, Math.min(100, event.deltaY))
  setZoom(zoom.value * Math.exp(-delta * 0.002))
}

const spread = () => {
  const [a, b] = [...pointers.values()]
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}

function onPointerDown(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  try {
    event.currentTarget.setPointerCapture(event.pointerId)
  } catch {
    /* capture is an enhancement only */
  }
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (pointers.size === 2) pinch = { dist: spread() || 1, zoom: zoom.value }
  panOrigin = { x: event.clientX - offset.value.x, y: event.clientY - offset.value.y }
  panning.value = zoom.value > 1 && pointers.size === 1
}

function onPointerMove(event) {
  if (!pointers.has(event.pointerId)) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (pointers.size === 2 && pinch) {
    setZoom(pinch.zoom * (spread() / pinch.dist))
    return
  }
  if (pointers.size === 1 && zoom.value > 1) {
    offset.value = { x: event.clientX - panOrigin.x, y: event.clientY - panOrigin.y }
  }
}

function onPointerUp(event) {
  pointers.delete(event.pointerId)
  pinch = null
  panning.value = false
  const [rest] = pointers.values()
  if (rest) panOrigin = { x: rest.x - offset.value.x, y: rest.y - offset.value.y }
}

// ═════════════════════════════════════════════════════════════════════════════
// Copy / download
// ═════════════════════════════════════════════════════════════════════════════
async function copyUrl() {
  const url = current.value?.fileUrl
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    urlCopied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { urlCopied.value = false }, 1800)
  } catch {
    toast.add({ color: 'error', title: t('copy_failed') })
  }
}

async function downloadFile() {
  const url = current.value?.fileUrl
  if (!url || downloading.value) return
  downloading.value = true
  try {
    const res = await fetch(url, { mode: 'cors' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const objectUrl = URL.createObjectURL(await res.blob())
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = current.value?.fileName || url.split(/[?#]/)[0].split('/').pop() || 'download'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  } catch {
    // cross-origin without CORS headers: let the browser handle it in a new tab
    window.open(url, '_blank', 'noopener,noreferrer')
  } finally {
    downloading.value = false
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// Keyboard, focus, scroll lock
// ═════════════════════════════════════════════════════════════════════════════
function trapFocus(event) {
  const panel = panelRef.value
  if (!panel) return
  const nodes = [
    ...panel.querySelectorAll('button:not(:disabled), a[href], video[controls], audio[controls]'),
  ]
  if (!nodes.length) {
    event.preventDefault()
    return
  }
  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  const active = document.activeElement
  if (event.shiftKey && (active === first || active === panel)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

function onKey(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return

  const tag = event.target?.tagName
  const onMedia = tag === 'VIDEO' || tag === 'AUDIO' // leave their own key handling alone
  const handle = (fn) => {
    event.preventDefault()
    event.stopPropagation()
    fn()
  }
  const isImage = currentType.value === 'image' && status.value === 'ready'

  if (event.key === 'Escape') handle(close)
  else if (event.key === 'Tab') trapFocus(event)
  else if (onMedia) return
  else if (event.key === 'ArrowLeft' && hasMany.value) handle(prev)
  else if (event.key === 'ArrowRight' && hasMany.value) handle(next)
  else if ((event.key === '+' || event.key === '=') && isImage) handle(zoomIn)
  else if (event.key === '-' && isImage) handle(zoomOut)
  else if (event.key === '0' && isImage) handle(resetView)
  else if (event.key.toLowerCase() === 'f') handle(toggleExpanded)
}

function lockScroll() {
  if (scrollLocked || typeof document === 'undefined') return
  previousOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  scrollLocked = true
}

function unlockScroll() {
  if (!scrollLocked) return
  document.documentElement.style.overflow = previousOverflow
  scrollLocked = false
}

function openViewer() {
  currentIndex.value = clampIndex(props.index)
  resetView()
  resetStatus()
  urlCopied.value = false
  if (typeof window === 'undefined') return

  opener = document.activeElement
  if (!listening) {
    // capture phase: runs before page-level shortcuts (Delete, Enter, …)
    window.addEventListener('keydown', onKey, true)
    listening = true
  }
  lockScroll()
  nextTick(() => {
    panelRef.value?.focus({ preventScroll: true })
    scrollStripToActive()
  })
}

function teardown() {
  if (listening) {
    window.removeEventListener('keydown', onKey, true)
    listening = false
  }
  unlockScroll()
  expanded.value = false
  resetView()
  if (opener && typeof opener.focus === 'function') opener.focus({ preventScroll: true })
  opener = null
}

// ═════════════════════════════════════════════════════════════════════════════
// Watchers (last: every binding they touch exists by now)
// ═════════════════════════════════════════════════════════════════════════════
watch(() => props.modelValue, (isOpen) => (isOpen ? openViewer() : teardown()), { immediate: true })

watch(() => props.index, (value) => {
  if (props.modelValue) currentIndex.value = clampIndex(value)
})

// the list shrank (e.g. a file was deleted while open): keep the index valid
watch(total, () => {
  const fixed = clampIndex(currentIndex.value)
  if (fixed !== currentIndex.value) currentIndex.value = fixed
})

// a different item is on screen (new index or new URL): fresh zoom, fresh load status
watch(() => [currentIndex.value, current.value?.fileUrl], () => {
  resetView()
  resetStatus()
  urlCopied.value = false
  scrollStripToActive()
})

watch(currentIndex, (value) => emit('update:index', value))

onBeforeUnmount(() => {
  teardown()
  clearTimeout(copyTimer)
})
</script>

<style lang="scss" scoped>
// Self-contained: no shared layout sheet. Colours come from the project tokens with fallbacks,
// so the panel follows light / dark like the rest of the app.

.mv-root {
  --mv-surface: var(--bg-surface, #ffffff);
  --mv-text: var(--c-text, #1d1d1f);
  --mv-muted: var(--c-muted, #6e6e73);
  --mv-border: var(--c-border, rgb(0 0 0 / 0.12));
  --mv-accent: #0a84ff;
  --mv-hover: color-mix(in srgb, var(--mv-text) 8%, transparent);
  --mv-bar: color-mix(in srgb, var(--mv-text) 4%, var(--mv-surface));
  --mv-stage: color-mix(in srgb, var(--mv-text) 5%, var(--mv-surface));

  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(0px, 3vw, 2rem);
  background: rgb(0 0 0 / 0.45);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  color: var(--mv-text);
  font-size: 0.8125rem;

  &.is-expanded {
    padding: 0;
  }

  // the project styles bare span / button / a; keep the panel neutral
  span {
    font-weight: inherit;
    letter-spacing: normal;
  }

  button {
    font: inherit;
    color: inherit;
    background: none;
    border: 0;
    padding: 0;
    cursor: default;
  }

  a {
    color: inherit;
    text-decoration: none;
  }
}

// ── Transition ───────────────────────────────────────────────────────────────
.mv-enter-active,
.mv-leave-active {
  transition: opacity 0.16s ease;

  .mv-panel {
    transition: transform 0.16s ease;
  }
}

.mv-enter-from,
.mv-leave-to {
  opacity: 0;

  .mv-panel {
    transform: scale(0.97);
  }
}

// ── Panel ────────────────────────────────────────────────────────────────────
.mv-panel {
  display: flex;
  flex-direction: column;
  width: min(100%, 1120px);
  height: min(100%, 820px);
  overflow: hidden;
  border: 1px solid var(--mv-border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--mv-surface) 94%, transparent);
  box-shadow: 0 30px 80px -20px rgb(0 0 0 / 0.6);
  outline: none;
  user-select: none;
  -webkit-user-select: none;

  .is-expanded & {
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
  }
}

.mv-ellipsis {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// ── Title bar ────────────────────────────────────────────────────────────────
.mv-titlebar {
  display: grid;
  grid-template-columns: 1fr minmax(0, 2fr) 1fr;
  align-items: center;
  gap: 0.75rem;
  padding: 0.55rem 0.8rem;
  border-bottom: 1px solid var(--mv-border);
  background: var(--mv-bar);

  &__start,
  &__end {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  &__start {
    gap: 0.75rem;
  }

  &__end {
    justify-content: flex-end;
  }

  &__nav {
    display: flex;
    gap: 0.1rem;
  }

  &__title {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 0;
    line-height: 1.3;
  }
}

.mv-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  max-width: 100%;
  font-weight: 600;
}

.mv-subtitle {
  max-width: 100%;
  color: var(--mv-muted);
  font-size: 0.72rem;
}

.mv-lights {
  display: flex;
  gap: 0.5rem;
}

.mv-light {
  display: grid;
  place-items: center;
  width: 0.8rem;
  height: 0.8rem;
  border-radius: 50%;
  color: rgb(0 0 0 / 0.55);
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.15);

  &--close { background: #ff5f57; }
  &--zoom { background: #28c840; }

  &__glyph {
    width: 0.5rem;
    height: 0.5rem;
    opacity: 0;
    transition: opacity 0.1s ease;
  }

  &:focus-visible {
    outline: 2px solid var(--mv-accent);
    outline-offset: 2px;
  }
}

.mv-lights:hover .mv-light__glyph,
.mv-light:focus-visible .mv-light__glyph {
  opacity: 1;
}

.mv-tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.9rem;
  height: 1.6rem;
  border-radius: 6px;
  color: var(--mv-muted);
  transition: background-color 0.12s ease, color 0.12s ease;

  &:hover:not(:disabled) {
    background: var(--mv-hover);
    color: var(--mv-text);
  }

  &:disabled {
    opacity: 0.4;
  }

  &:focus-visible {
    outline: 2px solid var(--mv-accent);
    outline-offset: 1px;
  }
}

// ── Stage ────────────────────────────────────────────────────────────────────
.mv-stage {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 1rem;
  overflow: hidden;
  background: var(--mv-stage);
  touch-action: none;
}

.mv-img {
  max-width: 100%;
  max-height: 100%;
  border-radius: 3px;
  object-fit: contain;
  transform-origin: center;
  transition: transform 0.08s ease-out, opacity 0.15s ease;
  will-change: transform;
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.1), 0 8px 24px rgb(0 0 0 / 0.25);
  -webkit-user-drag: none;

  &.is-loading { opacity: 0; }
  &.is-zoomed { cursor: grab; }
  &.is-panning { cursor: grabbing; transition: none; }
}

.mv-video {
  max-width: 100%;
  max-height: 100%;
  border-radius: 6px;
  background: #000;
  outline: none;
}

.mv-spinner {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--mv-muted);
  pointer-events: none;
}

.mv-spin {
  animation: mv-spin 0.8s linear infinite;
}

@keyframes mv-spin {
  to { transform: rotate(360deg); }
}

.mv-zoombar {
  position: absolute;
  bottom: 0.9rem;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 0.15rem;
  padding: 0.2rem 0.5rem;
  transform: translateX(-50%);
  border: 1px solid var(--mv-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--mv-surface) 80%, transparent);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);

  &__label {
    min-width: 2.6rem;
    color: var(--mv-muted);
    font-size: 0.72rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
}

// ── Cards (audio / document / error / empty) ─────────────────────────────────
.mv-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.7rem;
  max-width: min(26rem, 92%);
  padding: 2rem 2.25rem;
  border: 1px solid var(--mv-border);
  border-radius: 16px;
  background: var(--mv-surface);
  text-align: center;
  user-select: text;
  -webkit-user-select: text;

  &__icon {
    width: 3.5rem;
    height: 3.5rem;
    color: var(--mv-muted);
  }

  &__name {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  &__meta,
  &__hint {
    margin: 0;
    color: var(--mv-muted);
    font-size: 0.8rem;
    line-height: 1.5;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
    margin-top: 0.25rem;
  }
}

.mv-audio {
  width: min(22rem, 100%);
}

.mv-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--mv-border) !important;
  border-radius: 8px;
  background: var(--mv-hover) !important;
  transition: background-color 0.12s ease, filter 0.12s ease;

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--mv-text) 14%, transparent) !important;
  }

  &--primary {
    border-color: transparent !important;
    background: var(--mv-accent) !important;
    color: #fff !important;

    &:hover:not(:disabled) {
      background: var(--mv-accent) !important;
      filter: brightness(1.1);
    }
  }

  &:disabled {
    opacity: 0.5;
  }

  &:focus-visible {
    outline: 2px solid var(--mv-accent);
    outline-offset: 2px;
  }
}

// ── Filmstrip ────────────────────────────────────────────────────────────────
.mv-strip {
  display: flex;
  flex: none;
  gap: 0.4rem;
  padding: 0.55rem 0.8rem;
  overflow-x: auto;
  border-top: 1px solid var(--mv-border);
  background: var(--mv-bar);
  scrollbar-width: thin;

  // centre while it fits, scroll from the start when it overflows
  .mv-thumb:first-child { margin-inline-start: auto; }
  .mv-thumb:last-child { margin-inline-end: auto; }
}

.mv-thumb {
  display: grid;
  flex: none;
  place-items: center;
  width: 3.25rem;
  height: 3.25rem;
  overflow: hidden;
  border: 2px solid transparent !important;
  border-radius: 6px;
  background: var(--mv-hover) !important;
  transition: transform 0.12s ease, border-color 0.12s ease;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &:hover {
    transform: scale(1.05);
  }

  &.is-active {
    border-color: var(--mv-accent) !important;
  }

  &:focus-visible {
    outline: 2px solid var(--mv-accent);
    outline-offset: 1px;
  }

  &__icon {
    width: 1.3rem;
    height: 1.3rem;
    color: var(--mv-muted);
  }
}

// ── Small screens: full-bleed sheet ──────────────────────────────────────────
@media (max-width: 640px) {
  .mv-root {
    padding: 0;
  }

  .mv-panel {
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
  }

  .mv-titlebar {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.5rem;
  }

  .mv-light--zoom {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mv-enter-active,
  .mv-leave-active,
  .mv-enter-active .mv-panel,
  .mv-leave-active .mv-panel,
  .mv-img,
  .mv-thumb,
  .mv-tool {
    transition: none;
  }

  .mv-spin {
    animation-duration: 2s;
  }
}
</style>