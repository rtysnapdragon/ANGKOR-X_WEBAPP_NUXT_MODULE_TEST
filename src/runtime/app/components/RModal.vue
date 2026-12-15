<template>
  <div class="contents">
    <UModal
      v-if="!forTable"
      v-model:open="isOpen"
      :transition="transition"
      :dismissible="noClose"
      :close="false"
      :fullscreen="false"
      :content="{ id: modalContentId, style: contentStyle }"
      :ui="mergedUI"
    >
      <!-- ── HEADER (not mounted at all when noHeader) ── -->
      <template v-if="!noHeader" #header>
        <slot name="header" :close="onCloseModal" :fullscreen="isFs" :toggle-fullscreen="toggleFullscreen">
          <div class="rm-header">
            <div class="rm-header__left">
              <i v-if="icon" :class="[icon, 'rm-header__icon']" />
              <div class="rm-header__text">
                <h3 v-if="title" class="rm-header__title">{{ title }}</h3>
                <p v-if="description" class="rm-header__desc">{{ description }}</p>
              </div>
            </div>

            <div class="rm-header__actions">
              <slot name="headerCenter" />
              <slot name="headerRight" />
              <!-- hidden when fullscreen is forced through the legacy isFullScreen prop -->
              <button
                v-if="expandable && !isFullScreen"
                type="button"
                class="rm-btn-close"
                :aria-label="isFs ? 'Exit full screen' : 'Full screen'"
                @click="toggleFullscreen"
              >
                <i :class="isFs ? 'ri-fullscreen-exit-line' : 'ri-fullscreen-line'" />
              </button>
              <button v-if="noClose" type="button" class="rm-btn-close" aria-label="Close" @click="onCloseModal">
                <i :class="closeIcon || 'ri-close-line'" />
              </button>
            </div>
          </div>
        </slot>
        <div class="sub-title" v-if="$slots.subTitle">
          <slot name="subTitle" />
        </div>
      </template>

      <!-- ── BODY ── -->
      <template #body>
        <div ref="bodyEl" class="rm-body" :class="[props.height, props.bodyClass, props.overflowAuto && 'overflow-auto', { 'is-scroll': hasScroll, 'is-scrolling': isScrolling }]">
          <slot />
        </div>
      </template>

      <!-- ── FOOTER (only when provided and not noFooter) ── -->
      <template v-if="$slots.footer && !noFooter" #footer>
        <div class="rm-footer">
          <slot name="footer" />
        </div>
      </template>
    </UModal>

    <!-- Legacy table modal (styled elsewhere) -->
    <Teleport to="body" v-else>
      <Transition name="rm-popup">
      <div class="r-wrapper-modal" :style="{ '--rm-w': width }" :class="isOpen ? 'modal-ani-show' : ''" v-show="isOpen">
        <div class="overlay"  @click.self="fnOverlayClose()">
          <div class="r-modal" :class="props.height">
            <div class="r-modal-header" v-if="$slots.header">
              <div class="title"><slot name="header" /></div>
              <div :class="['btn-close', noClose ? '!hidden' : '']" @click="isOpen = false">
                <i class="ri-close-large-fill"></i>
              </div>
            </div>
            <div class="r-modal-body"><slot /></div>
            <div class="r-modal-footer" v-if="$slots.footer"><slot name="footer" /></div>
          </div>
        </div>
      </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, useId } from 'vue'
const isOpen = defineModel()
// v-model:fullscreen (controlled) or the expandable toggle (uncontrolled)
const isFullscreen = defineModel('fullscreen', { default: false })
const emit = defineEmits(['onClose'])

const props = defineProps({
  title:        { type: String,  default: undefined },
  description:  { type: String,  default: undefined },
  icon:         { type: String,  default: undefined },
  closeIcon:    { type: String,  default: undefined },
  isFullScreen: { type: Boolean, default: false },      // legacy: forces fullscreen (no toggle)
  expandable:   { type: Boolean, default: false },      // adds a full-screen toggle to the header
  modalWidth:   { type: String,  default: undefined }, // '600px' | '80vw' ...
  modalHeight:  { type: String,  default: undefined }, // '600px' | '80vh' ...
  modalRadius:  { type: [String, Number], default: undefined }, // '8px' | 16 (px) | 'var(--r-lg)' | '0'
  bodyClass:    { type: String,  default: undefined },
  noClose:      { type: Boolean, default: true },      // true = close button shown + dismissible
  noHeader:     { type: Boolean, default: false },
  noFooter:     { type: Boolean, default: false },
  overflowAuto: { type: Boolean, default: false },
  ui:           { type: Object,  default: () => ({}) },
  transition:   { type: Boolean, default: false },
  height:       { type: String,  default: 'auto' },
  forTable:     { type: Boolean, default: false },
  // kept for caller compatibility (unused)
  overlay:      { type: Boolean, default: false },
  preventClose: { type: Boolean, default: false },
  appear:       { type: Boolean, default: false },
  width:        { type: String,  default: 'fit-content' },
})

const forTable = computed(() => props.forTable ?? false)
// Portal content lives outside this component's DOM, so a CSS var set on our
// root never reaches it. Set the var on the content element itself instead.
const hasRadius = computed(() => props.modalRadius !== undefined && props.modalRadius !== null && props.modalRadius !== '')
const bodyEl = ref(null)
const hasScroll = ref(false)
const checkScroll = () => {
  const el = bodyEl.value
  hasScroll.value = !!el && el.scrollHeight > el.clientHeight + 1
}
useResizeObserver(bodyEl, checkScroll)
useMutationObserver(bodyEl, checkScroll, { childList: true, subtree: true })
const { isScrolling } = useScroll(bodyEl, { idle: 700 })

const contentStyle = computed(() => {
  const style = {}
  if (props.modalWidth) style['--rm-w'] = props.modalWidth
  if (props.modalHeight) style['--rm-h'] = props.modalHeight
  if (hasRadius.value) {
    style['--rm-radius'] = typeof props.modalRadius === 'number' ? `${props.modalRadius}px` : props.modalRadius
  }
  return style
})

// Effective fullscreen: the model / toggle OR the legacy `isFullScreen` prop.
const isFs = computed(() => isFullscreen.value || props.isFullScreen)

function _toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value
}
const modalContentId = useId()
let fullscreenAnimation = null

async function toggleFullscreen() {
  const el = document.getElementById(modalContentId)

  if (!el) {
    isFullscreen.value = !isFs.value
    return
  }

  // Capture current visual dimensions before changing state.
  const from = el.getBoundingClientRect()
  const fromStyle = getComputedStyle(el)

  const start = {
    width: `${from.width}px`,
    height: `${from.height}px`,
    maxWidth: fromStyle.maxWidth,
    maxHeight: fromStyle.maxHeight,
    borderRadius: fromStyle.borderRadius,
  }

  fullscreenAnimation?.cancel()

  // Change fullscreen state.
  isFullscreen.value = !isFs.value

  await nextTick()

  // Measure the new target dimensions.
  const to = el.getBoundingClientRect()
  const toStyle = getComputedStyle(el)

  const end = {
    width: `${to.width}px`,
    height: `${to.height}px`,
    maxWidth: toStyle.maxWidth,
    maxHeight: toStyle.maxHeight,
    borderRadius: toStyle.borderRadius,
  }

  // Animate the actual panel dimensions.
  fullscreenAnimation = el.animate(
    [start, end],
    {
      duration: 380,
      easing: 'cubic-bezier(.16, 1, .3, 1)',
      fill: 'none',
    },
  )
}
function fnOverlayClose() {
  // if (props.preventClose) return
  if (props.preventClose || props.preventClose == "") return;
  isOpen.value = false;
}
// Hook classes per UModal slot; caller's `ui` is appended per slot, not replacing.
// `ref_content_h` is relied on by RTable for scroll calculation — keep it.
const _mergedUI = computed(() => {
  const base = {
    overlay: 'rm-overlay',
    content: ['rm-content ref_content_h', isFs.value && 'rm-content--fullscreen'],
    header: 'rm-ui-header',
    body: 'rm-ui-body',
    footer: 'rm-ui-footer',
  }
  const user = props.ui || {}
  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(user)])].map((k) => [
      k,
      [base[k], user[k]].flat().filter(Boolean).join(' '),
    ]),
  )
})
const mergedUI = computed(() => {
  const base = {
    base:'rty-modal',
    overlay: [
      'rm-overlay',
      props.transition && 'rm-animated',
    ],
    content: [
      'rm-content ref_content_h',
      props.transition && 'rm-animated',
      isFs.value && 'rm-content--fullscreen',
    ],
    header: 'rm-ui-header',
    body: 'rm-ui-body',
    footer: 'rm-ui-footer',
  }

  const user = props.ui || {}

  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(user)])].map((k) => [
      k,
      [base[k], user[k]].flat().filter(Boolean).join(' '),
    ]),
  )
})

function onCloseModal() {
  isOpen.value = false
  emit('onClose')
}
</script>

<style lang="scss">
/* ── Overlay ── */
.rm-overlay {
  // background: color-mix(in srgb, var(--c-bg) 55%, transparent);
  // -webkit-backdrop-filter: var(--glass-blur-sm);
  // backdrop-filter: var(--glass-blur-sm);

  background: color-mix(in srgb, #0b0820 55%, transparent);
  backdrop-filter: blur(3px);

  &[data-state='open'] {
    animation: rm-overlay-in 300ms ease-out both !important;
  }

  &[data-state='closed'] {
    animation: rm-overlay-out 200ms ease-in both !important;
  }
}

/* ── Panel ── */
// .rm-content {
//   display: flex;
//   flex-direction: column;
//   // width: var(--rm-w, 560px);
//   width: var(--rm-w, min(560px, calc(100vw - 2rem)));
//   height: var(--rm-h, auto);
//   max-width: calc(100vw - 2rem);
//   max-height: calc(100dvh - 4rem);
//   overflow: hidden;
//   background: var(--bg-wrapper, var(--c-surface));
//   color: var(--c-text);
//   font-family: var(--font-400, var(--font-fallback));
//   border: 0;
//   border-radius: var(--rm-radius, var(--r-xl)); // modalRadius prop
//   box-shadow: none; // kills Tailwind ring/shadow defaults

//   // kills default divide-y between header/body/footer
//   > * { border-width: 0; }

//   &--fullscreen {
//     width: 100vw;
//     max-width: 100vw;
//     height: 100dvh;
//     max-height: 100dvh;
//     border-radius: 0;
//   }

//   transform-origin: center;
//   will-change: opacity, transform;

//   &[data-state='open'] {
//     animation: rm-modal-in 340ms cubic-bezier(.16, 1, .3, 1) both !important;
//   }

//   &[data-state='closed'] {
//     animation: rm-modal-out 200ms ease-in both !important;
//   }
// }
.rm-content {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;

  width: var(--rm-w, min(560px, calc(100vw - 2rem)));
  height: var(--rm-h, auto);

  max-width: calc(100vw - 2rem);
  max-height: calc(100dvh - 4rem);

  overflow: hidden;
  background: var(--c-bg, var(--c-surface));
  color: var(--c-text);
  font-family: var(--font-400, var(--font-fallback));

  border: 0;
  border-radius: var(--rm-radius, var(--r-xl));
  // box-shadow: none;
  box-shadow:
    0 0 4px rgb(0 0 0 / 0.06),
    0 0 10px rgb(0 0 0 / 0.05),
    0 2px 8px rgb(0 0 0 / 0.06),
    -4px 0 8px rgb(0 0 0 / 0.08);

  > * {
    border-width: 0;
  }

  &--fullscreen {
    width: 100vw;
    height: 100dvh;
    max-width: 100vw;
    max-height: 100dvh;
    border-radius: 0;
  }

  transform-origin: center;
  will-change: opacity, transform;

  &[data-state='open'] {
    animation: rm-modal-in 340ms cubic-bezier(.16, 1, .3, 1) both !important;
  }

  &[data-state='closed'] {
    animation: rm-modal-out 200ms ease-in both !important;
  }
}
/* ── UModal slots ── */
.rm-ui-header { padding: 0; min-height: 0; flex-shrink: 0;border-bottom: 1px solid var(--c-border); }

.rm-ui-body {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0; // lets .rm-body scroll — replaces the old JS height measuring
  padding: 0;
  overflow: hidden;
}

.rm-ui-footer {
  flex-shrink: 0;
  padding: 0;
  border-top: 1px solid var(--c-border);
}

/* ── Header ── */
.rm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  width: 100%;
  min-height: 60px;
  padding: var(--sp-4) var(--sp-5);

  &__left { display: flex; align-items: center; gap: var(--sp-3); flex: 1; min-width: 0; }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    font-size: 22px;
    color: var(--c-accent);
    border-radius: var(--r-full);
    filter: drop-shadow(var(--glow-text));
  }

  &__text { display: flex; flex-direction: column; min-width: 0; }

  &__title {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    line-height: 1.4;
    color: var(--c-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__desc { margin: 2px 0 0; font-size: 0.78rem; line-height: 1.4; color: var(--c-muted); }

  &__actions { display: flex; align-items: center; gap: var(--sp-2); flex-shrink: 0; }
}

/* ── Close button ── */
.rm-btn-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  font-size: 16px;
  color: var(--c-muted);
  background: transparent;
  border: 1px solid var(--c-border);
  border-radius: var(--r-full);
  cursor: pointer;
  transition:
    background var(--t-fast) var(--ease-out),
    border-color var(--t-fast) var(--ease-out),
    color var(--t-fast) var(--ease-out);

  &:hover { background: var(--c-hover); border-color: var(--c-accent); color: var(--c-accent); }
}
@mixin mac-scroll {
  scrollbar-gutter: stable;

  @supports selector(::-webkit-scrollbar) {
    scrollbar-width: auto;
    scrollbar-color: auto;
  }
  &::-webkit-scrollbar { width: 8px; }
  &::-webkit-scrollbar-track { background: transparent; }
  &::-webkit-scrollbar-thumb {
    background-color: transparent;
    background-clip: content-box;
    border: 2px solid transparent;
    border-radius: 999px;
    transition: background-color .3s ease;
  }
  &.is-scrolling::-webkit-scrollbar-thumb,
  &::-webkit-scrollbar-thumb:hover {
    background-color: color-mix(in srgb, var(--c-text) 35%, transparent);
  }
  @supports not selector(::-webkit-scrollbar) {
    scrollbar-width: thin;
    scrollbar-color: color-mix(in srgb, var(--c-text) 28%, transparent) transparent;
  }
  &.is-scroll { padding-right: 10px; }
}

/* ── Body / Footer content ── */
.rm-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: var(--sp-2) var(--sp-5);
  font-size: 13px;
  color: var(--c-text);
  @include mac-scroll;
}

.rm-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--sp-2);
  width: 100%;
  min-height: 66px;
  padding: var(--sp-3) var(--sp-5);
}

/* ── Mobile ── */
@media (max-width: 480px) {
  .rm-content:not(.rm-content--fullscreen) {
    max-width: calc(100vw - 1rem);
    border-radius: var(--rm-radius, var(--r-lg));
  }
}

/* ── RModal: Fade + Scale Animation ───────────────── */

.rm-overlay {
  &[data-state='open'] {
    animation: rm-overlay-in 300ms ease-out both !important;
  }

  &[data-state='closed'] {
    animation: rm-overlay-out 200ms ease-in both !important;
  }
}

@keyframes rm-overlay-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes rm-overlay-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes rm-modal-in {
  from {
    opacity: 0;
    transform: scale(.90);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes rm-modal-out {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(.94);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rm-overlay,
  .rm-content {
    animation: none !important;
  }
}

.r-wrapper-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 100000;

  &.overlay {
    width: 100%;
    height: 100%;
    background: #0000004e;
    padding: 60px;
    display: flex;
    justify-content: center;
    align-items: center;

    .r-modal {
      position: relative;
      display: flex;
      flex-direction: column;
      background: var(--bg-card) !important;
      width: 100%;
      box-sizing: border-box;
      border-radius: 14px;
      padding: 13px;
    }
  }

  &.modal-ani-show {
    .overlay {
      animation: show_overlay 0.25s ease-in-out;
      opacity: 1;

      @keyframes show_overlay {
        from {
          opacity: 0;
        }

        to {
          opacity: 1;
        }
      }

      .r-modal {
        animation: show_modal 0.25s ease-in-out;
        opacity: 1;
        transform: scale(1);

        @keyframes show_modal {
          from {
            opacity: 0;
            transform: scale(0.9);
          }

          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      }
    }
  }

  .r-modal-container {
    position: fixed;
    inset: 0;
    z-index: 100000;

    .overlay {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      padding: 16px;
      background: #0000004e;
    }

    .r-modal {
      position: relative;
      display: flex;
      flex-direction: column;
      width: min(420px, calc(100vw - 32px));
      max-width: 100%;
      max-height: calc(100dvh - 32px);
      overflow: auto;
      box-sizing: border-box;
      border-radius: 14px;
      background: var(--bg-card) !important;
    }

    /* Fade + depth animation */
    .rm-popup-enter-active,
    .rm-popup-leave-active {
      transition:
        opacity .22s ease,
        transform .22s cubic-bezier(.16, 1, .3, 1);
    }

    .rm-popup-enter-from,
    .rm-popup-leave-to {
      opacity: 0;
      transform: scale(.94) translateY(8px);
    }

    .rm-popup-enter-to,
    .rm-popup-leave-from {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }
}
</style>

<!-- 
<RModal v-model="open" title="Report" expandable :modal-radius="16" />
<RModal v-model="open" v-model:fullscreen="fs" expandable modal-radius="0" />
<RModal v-model="open" v-model:fullscreen="fs" expandable modal-radius="0" />
-->