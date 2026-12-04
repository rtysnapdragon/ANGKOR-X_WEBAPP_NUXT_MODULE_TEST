<template>
  <div class="r-wrapper-popover">
    <!-- ───────────── use = "nuxtui" (default) · Nuxt UI 4 <UPopover> ───────────── -->
    <UPopover
      v-if="engine === 'nuxtui'"
      v-model:open="model"
      :mode="mode"
      :reference="reference"
      :dismissible="!noClose"
      :open-delay="openDelay"
      :close-delay="closeDelay"
      :arrow="arrow"
      :content="contentCus"
      :ui="upopoverUI"
    >
      <!-- trigger: omitted only when the popover is positioned by the #anchor slot -->
      <template v-if="hasTrigger()" #default="{ open }">
        <slot name="trigger" :open="open">
          <button type="button" class="btn-leading" :aria-label="label" @click.stop>
            <i class="ri-more-2-fill" aria-hidden="true"></i>
          </button>
        </slot>
      </template>

      <!-- anchor: position against another element (click mode only) -->
      <template v-if="$slots.anchor" #anchor>
        <slot name="anchor" />
      </template>

      <template #content="{ close }">
        <div
          class="dialog rpp-panel"
          :class="[`rpp-pad-${padding}`, nClass]"
          :style="panelStyle"
          @pointerdown.stop
          @mousedown.stop
          @click.stop
        >
          <slot :close="close" />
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
      <div class="rpp-panel" :class="[`rpp-pad-${padding}`, nClass]" :style="panelStyle" @click.stop>
        <slot />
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
        class="absolute z-50 rpp-content rpp-solid"
        :class="headlessPos"
        data-state="open"
        :data-side="headlessSide"
      >
        <div class="dialog rpp-panel" :class="[`rpp-pad-${padding}`, nClass]" :style="panelStyle">
          <slot :close="close" />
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
 *  arrow        boolean | { width, height, rounded }
 *  noClose      boolean                                  not dismissible (no outside click / Esc)
 *  openDelay / closeDelay   number (ms)                  hover mode
 *  reference    Element | VirtualElement                 position against another element / point
 *  variant      'solid' | 'glass'                        surface style, default 'solid'
 *  padding      'none' | 'sm' | 'md' | 'lg'              inner padding, default 'md'
 *  width        number (px) | css length                 panel width
 *  label        string                                   aria-label of the default (kebab) trigger
 *  ui           { content, arrow }                       extra classes, appended to ours (not replacing)
 *  class        any                                      class on the inner panel
 *  closeInside  boolean                                  flowbite only
 *
 * Slots   trigger({ open }) · default({ close }) · anchor
 * Events  open · close
 *
 * Theming (all optional CSS custom properties, set anywhere: :root, a class, or ui.content):
 *  --rpp-bg  --rpp-border  --rpp-radius  --rpp-shadow  --rpp-blur  --rpp-pad  --rpp-z
 *  --rpp-duration  --rpp-ease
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
  padding: { type: String, default: 'md', validator: (v) => ['none', 'sm', 'md', 'lg'].includes(v) },
  width: { type: [Number, String], default: undefined },
  label: { type: String, default: 'More options' },
  ui: { type: Object, default: undefined },
  class: { type: null, default: undefined },
  closeInside: { type: Boolean, default: true },
})

const model = defineModel()
// `click` stays declared (as before) so a parent's @click is not forwarded to the wrapper element.
const emit = defineEmits(['click', 'open', 'close'])
const slots = useSlots()

const engine = computed(() => props.use)
const nClass = computed(() => props.class)

const hasTrigger = () => !!slots.trigger || !slots.anchor

watch(model, (isOpen, wasOpen) => {
  if (!!isOpen === !!wasOpen) return
  emit(isOpen ? 'open' : 'close')
})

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
  const base = { content: `rpp-content rpp-${props.variant}`, arrow: 'rpp-arrow' }
  const user = props.ui || {}
  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(user)])].map((k) => [
      k,
      [base[k], user[k]].flat().filter(Boolean).join(' '),
    ]),
  )
})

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
.r-wrapper-popover {
  width: 100%;
  height: 100%;
}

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
    outline: 2px solid var(--ui-primary, currentColor);
    outline-offset: 2px;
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
  without !important and without fighting tailwind-merge. Every value is a var() with a fallback:
  nothing is declared on the element, so any --rpp-* you set (on :root, a class or ui.content) applies.
-->
<style lang="scss">
/* ── Surface ─────────────────────────────────────────────────────────────── */
.rpp-content,
.popup-flowbite .absolute {
  padding: 0;
  border: 1px solid var(--rpp-border, color-mix(in oklab, var(--ui-border, #e4e4e7) 75%, transparent));
  border-radius: var(--rpp-radius, 14px);
  background: var(--rpp-bg, var(--bg-wrapper, var(--ui-bg, #fff)));
  box-shadow: var(
    --rpp-shadow,
    0 1px 2px rgb(0 0 0 / 0.04),
    0 8px 20px -4px rgb(0 0 0 / 0.1),
    0 24px 48px -12px rgb(0 0 0 / 0.14)
  );
  overflow: visible; /* the arrow sits outside the box; .rpp-panel does the clipping */
  outline: none;
}

:root.dark .rpp-content,
:root.dark .popup-flowbite .absolute {
  box-shadow: var(
    --rpp-shadow,
    0 0 0 1px rgb(255 255 255 / 0.05),
    0 8px 24px -4px rgb(0 0 0 / 0.55),
    0 28px 56px -14px rgb(0 0 0 / 0.65)
  );
}

.rpp-content {
  z-index: var(--rpp-z, 5555555) !important;
  transform-origin: var(--reka-popover-content-transform-origin, var(--reka-hover-card-content-transform-origin, center));
}

/* Glass: translucent + blurred backdrop, falls back to solid when unsupported */
.rpp-content.rpp-glass {
  background: var(--rpp-bg, color-mix(in oklab, var(--bg-wrapper, var(--ui-bg, #fff)) 72%, transparent));
  -webkit-backdrop-filter: blur(var(--rpp-blur, 18px)) saturate(1.6);
  backdrop-filter: blur(var(--rpp-blur, 18px)) saturate(1.6);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .rpp-content.rpp-glass {
    background: var(--rpp-bg, var(--bg-wrapper, var(--ui-bg, #fff)));
  }
}

/* ── Inner panel: padding, scroll, clipping ──────────────────────────────── */
.rpp-panel {
  border-radius: calc(var(--rpp-radius, 14px) - 1px);
  max-height: min(var(--reka-popover-content-available-height, var(--reka-hover-card-content-available-height, 85vh)), 85vh);
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in oklab, currentColor 28%, transparent) transparent;
}
.rpp-pad-none { padding: 0; }
.rpp-pad-sm { padding: var(--rpp-pad, 6px); }
.rpp-pad-md { padding: var(--rpp-pad, 10px); }
.rpp-pad-lg { padding: var(--rpp-pad, 16px); }

/* ── Arrow: same surface + hairline as the panel ─────────────────────────── */
.rpp-arrow {
  fill: var(--rpp-bg, var(--bg-wrapper, var(--ui-bg, #fff)));
  stroke: var(--rpp-border, color-mix(in oklab, var(--ui-border, #e4e4e7) 75%, transparent));
}

/* ── Motion: slides in from the trigger's side ───────────────────────────── */
.rpp-content[data-side='bottom'] { --_y: -6px; }
.rpp-content[data-side='top'] { --_y: 6px; }
.rpp-content[data-side='left'] { --_x: 6px; }
.rpp-content[data-side='right'] { --_x: -6px; }

.rpp-content[data-state='open'],
.popup-flowbite .absolute {
  animation: rpp-in var(--rpp-duration, 170ms) var(--rpp-ease, cubic-bezier(0.16, 1, 0.3, 1)) both;
}
.rpp-content[data-state='closed'] {
  animation: rpp-out 110ms ease-in both;
}

@keyframes rpp-in {
  from { opacity: 0; transform: translate(var(--_x, 0), var(--_y, 0)) scale(0.96); }
  to { opacity: 1; transform: none; }
}
@keyframes rpp-out {
  from { opacity: 1; transform: none; }
  to { opacity: 0; transform: scale(0.97); }
}

@media (prefers-reduced-motion: reduce) {
  .rpp-content[data-state],
  .popup-flowbite .absolute {
    animation-duration: 1ms !important;
  }
}

/* ── Flowbite engine: beat flowbite's own bg-* utilities ─────────────────── */
.popup-flowbite .absolute {
  width: fit-content;
  background: var(--rpp-bg, var(--bg-wrapper, var(--ui-bg, #fff))) !important;
  overflow: hidden;
}
</style>