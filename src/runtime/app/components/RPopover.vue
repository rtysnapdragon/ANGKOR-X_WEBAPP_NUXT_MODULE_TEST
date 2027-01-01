<template>
  <div class="r-wrapper-popover">
    <!-- ───────────── use = "nuxtui" (default) · Nuxt UI 4 <UPopover> ───────────── -->
    <UPopover
      v-if="engine === 'nuxtui'"
      v-model:open="openModel"
      :mode="mode"
      :modal="modal"
      :reference="reference"
      :dismissible="!noClose"
      :open-delay="openDelay"
      :close-delay="closeDelay"
      :content="contentCus"
      :ui="upopoverUI"
      :arrow="arrow || !!$slots.arrow"
    >
      <!-- trigger: omitted only when the popover is positioned by the #anchor slot -->
      <template v-if="hasTrigger()" #default="{ open }">
        <slot name="trigger" :open="open">
          <button type="button" class="btn-leading" :aria-label="label" :disabled="disabled" @click.stop>
            <i class="ri-more-2-fill" aria-hidden="true"></i>
          </button>
        </slot>
      </template>

      <!-- anchor: position against another element (click mode only) -->
      <template v-if="$slots.anchor" #anchor>
        <slot name="anchor" :open="openModel" />
      </template>

      <!-- Panel. Plain content goes in the default slot; header/body/footer unlock "panel mode". -->
      <template #content>
        <div class="dialog rpopover" :class="panelClasses()" :style="panelStyle" @pointerdown.stop @mousedown.stop @click.stop>
          <div v-if="title || showClose || $slots.header" class="rpopover__header">
            <slot name="header" :close="closePanel">
              <span class="rpopover__title">{{ title }}</span>
            </slot>
            <button v-if="showClose" type="button" class="rpopover__close" :aria-label="closeLabel" @click="closePanel">
              <i class="ri-close-line" aria-hidden="true"></i>
            </button>
          </div>

          <div v-if="$slots.body || $slots.content || $slots.default" class="rpopover__body" :class="bodyClasses()">
            <slot name="body" :close="closePanel">
              <slot name="content" :close="closePanel">
                <slot :close="closePanel" />
              </slot>
            </slot>
          </div>

          <div v-if="$slots.footer" class="rpopover__footer">
            <slot name="footer" :close="closePanel" />
          </div>
        </div>
      </template>
    </UPopover>

    <!-- ───────────── use = "flowbite" (legacy) ───────────── -->
    <fwb-dropdown
      v-else-if="engine === 'flowbite'"
      :placement="placement ?? 'right'"
      :close-inside="closeInside"
      class="popup-flowbite"
    >
      <template #trigger>
        <slot v-if="$slots.trigger" name="trigger" />
        <div v-else class="btn-leading" @click.stop><i class="ri-more-2-fill"></i></div>
      </template>
      <div class="rpopover" :class="panelClasses()" :style="panelStyle" @click.stop>
        <div class="rpopover__body" :class="bodyClasses()"><slot /></div>
      </div>
    </fwb-dropdown>

    <!-- ───────────── use = "headless" (legacy) ───────────── -->
    <Popover v-else-if="engine === 'headless'" class="relative popup-headless">
      <PopoverButton as="div" class="popover-trigger">
        <slot v-if="$slots.trigger" name="trigger" />
        <div v-else class="btn-leading"><i class="ri-more-2-fill"></i></div>
      </PopoverButton>
      <PopoverPanel
        v-slot="{ close }"
        class="absolute z-50 rpopover-content rpopover-solid"
        :class="headlessPos"
        data-state="open"
        :data-side="headlessSide"
      >
        <div class="dialog rpopover" :class="panelClasses()" :style="panelStyle">
          <div class="rpopover__body" :class="bodyClasses()"><slot :close="close" /></div>
        </div>
      </PopoverPanel>
    </Popover>
  </div>
</template>

<script setup>
/**
 * RPopover: one popover API on top of Nuxt UI 4 <UPopover> (default), Flowbite or Headless UI.
 *
 * Props
 *  use          'nuxtui' | 'flowbite' | 'headless'       engine, default 'nuxtui'
 *  v-model      boolean                                  open state (nuxtui only)
 *  mode         'click' | 'hover'                        default 'click'
 *  placement    'bottom' | 'top-end' | 'left-start' ...  shorthand for content.side/align
 *  content      { side, align, sideOffset, alignOffset, collisionPadding, ... }   Reka content props
'content' // content:{ side: string 'top|bottom|left|right|top-start|top-end|bottom-start|bottom-end|left-start|left-end|right-start|right-end',remak
 * 
 *  arrow        boolean | { width, height, rounded }
 *  noClose      boolean                                  not dismissible (no outside click / Esc)
 *  openDelay / closeDelay   number (ms)                  hover mode
 *  reference    Element | VirtualElement                 position against another element / point
 *  variant      'solid' | 'glass'                        surface style, default 'solid'
 *  padding      'none' | 'sm' | 'md' | 'lg'              body padding (default 'md', 'lg' in panel mode)
 *  width        number (px) | css length                 panel width (overrides `size`)
 *  label        string                                   aria-label of the default (kebab) trigger
 *  disabled     boolean                                  the popover cannot be opened
 *  modal        boolean                                  block outside interaction (click mode)
 *
 *  Panel mode (use="nuxtui"): any of `title`, `showClose`, #header or #footer switches it on
 *  title        string                                   header title
 *  showClose    boolean                                  × button in the header
 *  closeLabel   string                                   aria-label of the × button, default 'Close'
 *  size         'xs'|'sm'|'md'|'lg'|'xl'|'auto'          width preset (default 'md' in panel mode, else 'auto')
 *  scrollable   boolean                                  cap the body at min(60vh, 420px) and scroll it
 *  ui           { content, arrow }                       extra classes, appended to ours (not replacing)
 *  class        any                                      class on the inner panel
 *  closeInside  boolean                                  flowbite only
 *
 * Slots   trigger({ open }) · default({ close }) · anchor({ open })
 *         panel mode: header({ close }) · body({ close }) (alias: content) · footer({ close })
 * Events  open · close
 * Expose  isOpen · open() · close() · toggle()   (template ref)
 *
 * Theming (all optional CSS custom properties, set anywhere: :root, a class, or ui.content):
 *  --rpopover-bg  --rpopover-border  --rpopover-radius  --rpopover-shadow  --rpopover-blur  --rpopover-pad  --rpopover-z
 *  --rpopover-duration  --rpopover-ease
 */
import { computed, useSlots, watch } from 'vue'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'

const props = defineProps({
  use: { type: String, default: 'nuxtui', validator: (v) => ['nuxtui', 'flowbite', 'headless'].includes(v) },
  mode: { type: String, default: 'click', validator: (v) => ['click', 'hover'].includes(v) },
  placement: { type: String, default: undefined },
  content: { type: Object, default: undefined },
  arrow: { type: [Boolean, Object], default: false },
  noClose: { type: Boolean, default: false },
  openDelay: { type: [Number, String], default: undefined },
  closeDelay: { type: [Number, String], default: undefined },
  reference: { type: null, default: undefined },
  variant: { type: String, default: 'solid', validator: (v) => ['solid', 'glass'].includes(v) },
  padding: { type: String, default: undefined, validator: (v) => ['none', 'sm', 'md', 'lg'].includes(v) },
  width: { type: [Number, String], default: undefined },
  label: { type: String, default: 'More options' },
  disabled: { type: Boolean, default: false },
  modal: { type: Boolean, default: false },
  // panel mode
  title: { type: String, default: undefined },
  showClose: { type: Boolean, default: false },
  closeLabel: { type: String, default: 'Close' },
  size: { type: String, default: undefined, validator: (v) => ['xs', 'sm', 'md', 'lg', 'xl', 'auto'].includes(v) },
  scrollable: { type: Boolean, default: false },
  ui: { type: Object, default: undefined },
  class: { type: null, default: undefined },
  closeInside: { type: Boolean, default: true },
})

// const model = defineModel()
// `click` stays declared (as before) so a parent's @click is not forwarded to the wrapper element.
const emit = defineEmits(['click', 'open', 'close'])
const slots = useSlots()

const engine = computed(() => props.use)
const nClass = computed(() => props.class)

const hasTrigger = () => !!slots.trigger || !slots.anchor

// ── Open state ──────────────────────────────────────────────────────────────
// Always a boolean, so UPopover is fully controlled: that is what lets `disabled` veto an
// open request, and lets close() work in hover mode too.
// const openModel = computed({
//   get: () => !!model.value,
//   set: (v) => {
//     if (v && props.disabled) return
//     model.value = v
//   },
// })
const openModel = defineModel()
const open = () => { openModel.value = true }
const closePanel = () => { openModel.value = false }
const toggle = () => { openModel.value = !openModel.value }

watch(openModel, (isOpen) => emit(isOpen ? 'open' : 'close'))
defineExpose({ isOpen: openModel, open, close: closePanel, toggle })

// ── Nuxt UI engine ──────────────────────────────────────────────────────────
function splitPlacement(value) {
  if (!value) return {}
  const [side, align] = value.split('-')
  return align ? { side, align } : { side }
}

// Accepts `placement="bottom-start"` or `content: { side: 'bottom-start' }`.
const contentCus = computed(() => {
  const merged = { side: 'right', sideOffset: 8, collisionPadding: 8, ...splitPlacement(props.placement), ...props.content }
  if (typeof merged.side === 'string' && merged.side.includes('-')) {
    const [side, align] = merged.side.split('-')
    merged.side = side
    merged.align = props.content?.align ?? align
  }
  return merged
})

// Hook classes per UPopover slot; the caller's `ui` is appended per slot, never replacing ours.
const upopoverUI = computed(() => {
  const base = { content: `rpopover-content rpopover-${props.variant}`, arrow: 'rpopover-arrow' }
  const user = props.ui || {}
  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(user)])].map((k) => [
      k,
      [base[k], user[k]].flat().filter(Boolean).join(' '),
    ]),
  )
})

// ── Panel mode ──────────────────────────────────────────────────────────────
// Plain functions, not computeds: they read `slots`, which is not reactive.
const isStructured = () => !!(props.title || props.showClose || slots.header || slots.footer)
const panelClasses = () => {
  const size = props.width != null ? 'auto' : (props.size ?? (isStructured() ? 'sm' : 'auto'))
  return [`rpopover--${size}`, nClass.value]
}
const bodyClasses = () => [
  `rpopover-pad-${props.padding ?? (isStructured() ? 'md' : 'sm')}`,
  { 'rpopover__body--scroll': props.scrollable },
]

const toCss = (v) => (/^\d+(\.\d+)?$/.test(String(v)) ? `${v}px` : v)
const panelStyle = computed(() =>
  props.width == null ? undefined : { width: toCss(props.width), maxWidth: 'calc(100vw - 16px)' },
)

// ── Headless engine: `placement` → panel position (default: bottom-end) ─────
const headlessSide = computed(() => (props.placement?.startsWith('top') ? 'top' : 'bottom'))
const headlessPos = computed(() => {
  const [side = 'bottom', align = 'end'] = (props.placement ?? 'bottom-end').split('-')
  return [side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2', align === 'start' ? 'left-0' : 'right-0']
})
</script>

<style lang="scss" scoped>
// Fill the parent so the default trigger (width/height: 100%) takes the parent's size.
// .r-wrapper-popover { width: 100%; height: 100%; } // This can make popover panel is wrong position

.r-wrapper-popover { display: contents; }

// Default "kebab" trigger (works for <button> and the legacy <div> fallback)
.btn-leading {
  display: grid;
  place-items: center;
  width: 100% !important;
  height: 100% !important;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.1s ease;

  &:hover {
    background: color-mix(in oklab, currentColor 9%, transparent);
  }
  &:active {
    transform: scale(0.94);
  }
  &:focus-visible {
    outline: 2px solid var(--c-accent, var(--ui-primary, currentColor));
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    pointer-events: none;
  }
}

.popup-headless {
  position: relative;
}

.popup-flowbite {
  width: 100%;
}
</style>

<!--
  Unscoped on purpose: the Nuxt UI panel is teleported to <body>, outside this component's scope.
  Nuxt UI 4 ships its popover look as Tailwind utilities (@layer utilities: bg-default, rounded-md,
  ring, shadow-lg, animate-[scale-in…]). Unlayered CSS always beats layered CSS, so these rules win
  without !important and without fighting tailwind-merge.

  Theme source, highest priority first:  --rpopover-*  →  your design tokens (--bg-surface, --r-xl,
  --glass-shadow, --glass-blur-sm, --c-border, --c-text, --sp-*)  →  Nuxt UI (--ui-bg, --ui-border)
  → a literal. Nothing is declared on the element itself, so any --rpopover-* set on :root, a class or
  ui.content applies.

  NOTE: this component owns .rpopover-content / .rpopover / .rpopover-arrow. RPopoverPanel.vue declares the
  same global class names, so do not ship both: RPopover now covers everything RPopoverPanel did.
-->
<style lang="scss">
:root{
  --rpopover-radius: 10px;
}
/* ── Surface (shell: carries border, radius, shadow so the arrow can sit on it) ── */
.rpopover-content,
.popup-flowbite .absolute {
  padding: 0;
  // border: 1px solid var(--rpopover-border, color-mix(in oklab, var(--c-border, var(--ui-border, #e4e4e7)) 75%, transparent));
  border: 0 !important;
  border-radius: var(--rpopover-radius, var(--r-xl, 14px));
  background: var(--bg-content, var(--bg-surface, var(--bg-wrapper, var(--ui-bg, #fff))));
  // box-shadow: var(
  //   --rpopover-shadow,
  //   var(
  //     --glass-shadow,
  //     0 1px 2px rgb(0 0 0 / 0.04),
  //     0 8px 20px -4px rgb(0 0 0 / 0.1),
  //     0 24px 48px -12px rgb(0 0 0 / 0.14)
  //   )
  // );
  box-shadow:
  0 0 4px rgb(0 0 0 / 0.06),
  0 0 10px rgb(0 0 0 / 0.05),
  0 2px 8px rgb(0 0 0 / 0.06);
  // -webkit-backdrop-filter: var(--glass-blur-sm, none);
  backdrop-filter: var(--glass-blur-sm, none);
  overflow: visible; /* the arrow sits outside the box; .rpopover does the clipping */
  outline: none;
}

// :root.dark .rpopover-content,
// :root.dark .popup-flowbite .absolute {
//   box-shadow: var(
//     --rpopover-shadow,
//     var(
//       --glass-shadow,
//       0 0 0 1px rgb(255 255 255 / 0.05),
//       0 8px 24px -4px rgb(0 0 0 / 0.55),
//       0 28px 56px -14px rgb(0 0 0 / 0.65)
//     )
//   );
// }

.rpopover-content {
  z-index: var(--rpopover-z, 5555555) !important;
  transform-origin: var(--reka-popover-content-transform-origin, var(--reka-hover-card-content-transform-origin, center));
}

/* Glass: translucent + blurred backdrop, falls back to solid when unsupported */
.rpopover-content.rpopover-glass {
  background: var(--bg-content, color-mix(in oklab, var(--bg-surface, var(--bg-wrapper, var(--ui-bg, #fff))) 72%, transparent));
  -webkit-backdrop-filter: blur(var(--rpopover-blur, 18px)) saturate(1.6);
  backdrop-filter: blur(var(--rpopover-blur, 18px)) saturate(1.6);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .rpopover-content.rpopover-glass {
    background: var(--bg-content, var(--bg-surface, var(--bg-wrapper, var(--ui-bg, #fff))));
  }
}

/* ── Panel: header / body / footer ───────────────────────────────────────── */
.rpopover {
  display: flex;
  flex-direction: column;
  border-radius: calc(var(--rpopover-radius, var(--r-xl, 14px)) - 1px);
  max-height: min(var(--reka-popover-content-available-height, var(--reka-hover-card-content-available-height, 85vh)), 85vh);
  overflow: hidden;
  color: var(--c-text, inherit);
  font-family: var(--font-400, var(--font-fallback, inherit));
  background: var(--bg-wrapper);
}

/* width presets (ignored when `width` is set) */
.rpopover--xs { min-width: 120px; max-width: 180px; }
.rpopover--sm { min-width: 160px; max-width: 240px; }
.rpopover--md { min-width: 200px; max-width: 320px; }
.rpopover--lg { min-width: 280px; max-width: 420px; }
.rpopover--xl { min-width: 320px; max-width: 560px; }

.rpopover__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3, 12px);
  flex-shrink: 0;
  padding: var(--sp-3, 12px) var(--sp-4, 16px);
  border-bottom: 1px solid var(--c-border, var(--ui-border, #e4e4e7));
}
.rpopover__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -0.01em;
  color: var(--c-text, inherit);
}
.rpopover__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  margin-left: auto;
  padding: 0;
  border: 0;
  border-radius: var(--r-full, 9999px);
  background: transparent;
  color: var(--c-muted, var(--ui-text-muted, currentColor));
  font-size: 1rem;
  cursor: pointer;
  transition: background var(--t-fast, 0.15s) var(--ease-out, ease-out), color var(--t-fast, 0.15s) var(--ease-out, ease-out);
}
.rpopover__close:hover,
.rpopover__close:focus-visible {
  background: color-mix(in srgb, var(--c-accent, var(--ui-primary, currentColor)) 10%, transparent);
  color: var(--c-accent, var(--ui-primary, currentColor));
  outline: none;
}
.rpopover__close i { display: flex; line-height: 1; }

/* The body is the only part that scrolls, so header and footer stay put. */
.rpopover__body {
  box-sizing: border-box;
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--color-w-b-3, color-mix(in oklab, currentColor 28%, transparent)) transparent;
  background: var(--bg-wrapper);
}
.rpopover__body--scroll { max-height: min(60vh, 420px); }

.rpopover__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--sp-2, 8px);
  flex-shrink: 0;
  padding: var(--sp-3, 12px) var(--sp-4, 16px);
  border-top: 1px solid var(--c-border, var(--ui-border, #e4e4e7));
}

.rpopover-pad-none { padding: 0; }
.rpopover-pad-sm { padding: var(--rpopover-pad, 6px); }
.rpopover-pad-md { padding: var(--rpopover-pad, 10px); }
.rpopover-pad-lg { padding: var(--rpopover-pad, var(--sp-4, 16px)); }

/* ── Arrow: same surface + hairline as the panel ─────────────────────────── */
.rpopover-arrow {
  fill: var(--bg-wrapper, var(--ui-bg, #fff)) !important;
  stroke: var(--c-border, var(--ui-border, #e4e4e7)) !important;
  // stroke: var(--c-border, var(--ui-border, #e4e4e7)) !important;
  stroke: none !important;
  polygon { stroke: none; }
  // fill: var(--rpopover-bg, var(--bg-surface, var(--bg-wrapper, var(--ui-bg, #fff))));
  // stroke: var(--rpopover-border, color-mix(in oklab, var(--c-border, var(--ui-border, #e4e4e7)) 75%, transparent));
}

/* ── Motion: slides in from the trigger's side ───────────────────────────── */
.rpopover-content[data-side='bottom'] { --_y: -6px; }
.rpopover-content[data-side='top'] { --_y: 6px; }
.rpopover-content[data-side='left'] { --_x: 6px; }
.rpopover-content[data-side='right'] { --_x: -6px; }

.rpopover-content[data-state='open'],
.popup-flowbite .absolute {
  animation: rpopover-in var(--rpopover-duration, 170ms) var(--rpopover-ease, cubic-bezier(0.16, 1, 0.3, 1)) both;
}
.rpopover-content[data-state='closed'] {
  animation: rpopover-out 110ms ease-in both;
}

@keyframes rpopover-in {
  from { opacity: 0; transform: translate(var(--_x, 0), var(--_y, 0)) scale(0.96); }
  to { opacity: 1; transform: none; }
}
@keyframes rpopover-out {
  from { opacity: 1; transform: none; }
  to { opacity: 0; transform: scale(0.97); }
}

@media (prefers-reduced-motion: reduce) {
  .rpopover-content[data-state],
  .popup-flowbite .absolute {
    animation-duration: 1ms !important;
  }
}

/* ── Flowbite engine: beat flowbite's own bg-* utilities ─────────────────── */
.popup-flowbite .absolute {
  width: fit-content;
  background: var(--bg-content, var(--bg-surface, var(--bg-wrapper, var(--ui-bg, #fff)))) !important;
  overflow: hidden;
}
</style>