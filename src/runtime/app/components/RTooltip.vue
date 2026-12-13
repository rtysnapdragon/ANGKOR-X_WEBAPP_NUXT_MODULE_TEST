<template>
  <div>
    <!-- isPopper: lightweight hover tooltip (own wrapper + Popper.js). Its arrow is the same SVG + styling as UPopover's. -->
    <div v-if="isPopper" ref="trigger" class="rt-popper-wrapper" @mouseenter="onMouseEnter" @mouseleave="onMouseLeave">
      <slot :open="open"> Hover </slot>
      <Teleport :to="teleportTo">
        <Transition appear :duration="ANIM_MS" v-bind="transitionClasses">
          <div v-if="open && hasBody && !prevent && !disabled && !isGlobal" ref="container" class="rt-popper">
            <div class="rt-tooltip-anim">
              <!-- Popper.js positions [data-popper-arrow] along the edge; the SVG inside is what gets rotated per side -->
              <div v-if="arrow" class="rt-popper-arrow" data-popper-arrow>
                <svg class="rt-tooltip-arrow" width="10" height="5" viewBox="0 0 30 10" preserveAspectRatio="none" aria-hidden="true">
                  <polygon points="0,0 30,0 15,10" />
                </svg>
              </div>
              <div class="rt-popper-body" role="tooltip">
                <slot name="content">
                  <span class="rt-tooltip-text">
                    <slot name="text">{{ text }}</slot>
                    <span v-if="kbds.length" class="rt-tooltip-kbds">
                      <UKbd v-for="k in kbds" :key="k" :value="k" size="sm" />
                    </span>
                  </span>
                </slot>
              </div>
            </div>
          </div>
        </Transition>
      </Teleport>
    </div>

    <!-- Nothing to show (or prevented / disabled): render the trigger only -->
    <slot v-else-if="muted || !hasBody" />

    <UPopover
      v-else
      :mode="mode"
      :arrow="arrow"
      :modal="modal"
      :dismissible="!noClose"
      :open-delay="resolvedOpenDelay"
      :close-delay="resolvedCloseDelay"
      :portal="to || true"
      :content="contentProps"
      :ui="ui"
    >
      <!--
        UPopover makes its default slot the trigger with `as-child`, which needs exactly ONE element.
        A single element / component (NuxtLink, button, RBtn…) is used as is, so layout is untouched;
        plain text or several nodes get wrapped in a span.
      -->
      <template #default>
        <slot v-if="isSingleTrigger()" />
        <span v-else class="rt-tooltip-trigger"><slot /></span>
      </template>

      <template #content>
        <div class="rt-tooltip-body" role="tooltip">
          <slot name="content">
            <span class="rt-tooltip-text">
              <slot name="text">{{ text }}</slot>
              <span v-if="kbds.length" class="rt-tooltip-kbds">
                <UKbd v-for="k in kbds" :key="k" :value="k" size="sm" />
              </span>
            </span>
          </slot>
        </div>
      </template>
    </UPopover>
  </div>
</template>

<script setup>
import { ref, computed, watch, useSlots, onBeforeUnmount, Comment, Fragment, Text } from 'vue'
import { usePopper } from '../composables/usePopper'

const props = defineProps({
  text:        { type: [String, Number], default: undefined },
  // placement: 'top' | 'right-start' | … (legacy v2 string). `side` / `align` win when given.
  placement:   { type: String, default: undefined },
  popper:      { type: Object, default: undefined },     // legacy v2 `{ placement }`
  side:        { type: String, default: undefined },     // top | right | bottom | left
  align:       { type: String, default: undefined },     // start | center | end
  sideOffset:  { type: Number, default: 8 },             // px gap trigger → tooltip
  mode:        { type: String, default: 'hover' },       // hover | click (UPopover branch)
  prevent:     { type: Boolean, default: false },        // render the trigger only
  disabled:    { type: Boolean, default: false },        // UPopover has no `disabled` prop → handled here
  openDelay:   { type: Number, default: undefined },
  closeDelay:  { type: Number, default: undefined },
  delayDuration: { type: Number, default: undefined },   // legacy alias of openDelay
  modal:       { type: Boolean, default: false },
  noClose:     { type: Boolean, default: false },        // true → outside click / Esc won't dismiss
  arrow:       { type: Boolean, default: false },        // arrow on BOTH branches, styled alike
  kbds:        { type: Array, default: () => [] },       // e.g. ['meta', 'G']
  to:          { type: [String, Object], default: undefined }, // portal / teleport target, e.g. '#modals'
  isPopper:    { type: Boolean, default: false },        // lightweight Popper.js tooltip instead of UPopover
  isGlobal:    { type: Boolean, default: false },        // isPopper only: never show
  locked:      { type: Boolean, default: false },        // legacy no-op
  content:     { type: [String, Object], default: undefined }, // legacy no-op
})

const slots = useSlots()

const muted = computed(() => props.prevent || props.disabled)
const hasText = computed(() => props.text !== null && props.text !== undefined && String(props.text).trim() !== '')
const hasBody = computed(() => hasText.value || !!slots.text || !!slots.content)

// ── placement ──
const parsed = computed(() => {
  const raw = props.side ?? props.placement ?? props.popper?.placement ?? 'top'
  const [base, edge] = String(raw).split('-')
  return {
    side: base,
    align: props.align ?? (edge === 'start' || edge === 'end' ? edge : 'center'),
  }
})

// ═══════════ UPopover branch ═══════════
const contentProps = computed(() => ({
  side: parsed.value.side,
  align: parsed.value.align,
  sideOffset: props.sideOffset,
}))

const resolvedOpenDelay = computed(() => props.openDelay ?? props.delayDuration ?? 200)
const resolvedCloseDelay = computed(() => props.closeDelay ?? 300)

// A plain text tooltip must not catch the pointer (and is hidden on touch screens);
// a custom #content slot or click mode is a real popover and stays interactive.
const isStatic = computed(() => props.mode === 'hover' && !slots.content)

const ui = computed(() => ({
  content: ['rt-tooltip-content', 'rt-popover-content', isStatic.value && 'rt-tooltip-content--static']
    .filter(Boolean)
    .join(' '),
  arrow: 'rt-tooltip-arrow',
}))

// Trigger: one element → as-child directly, otherwise wrap.
function flatten(nodes) {
  return nodes.flatMap((n) => (n.type === Fragment ? flatten(Array.isArray(n.children) ? n.children : []) : [n]))
}

// Called from the template (render context), so reading the slot here is safe.
function isSingleTrigger() {
  const nodes = flatten(slots.default?.() ?? []).filter(
    (n) => n.type !== Comment && !(n.type === Text && !String(n.children).trim()),
  )
  return nodes.length === 1 && nodes[0].type !== Text
}

// ═══════════ isPopper branch ═══════════
const teleportTo = computed(() => props.to || 'body')
const popperPlacement = computed(() =>
  parsed.value.align === 'center' ? parsed.value.side : `${parsed.value.side}-${parsed.value.align}`,
)

// Enter / leave are CSS animations (see rt-tooltip-in / rt-tooltip-out). They run on .rt-tooltip-anim — a child of the
// element <Transition> controls — so Vue can't detect their length; keep these in sync with --rt-duration (170ms) / leave (110ms).
const ANIM_MS = { enter: 170, leave: 110 }

const transitionClasses = computed(() => ({
  enterActiveClass: `rt-popper-in rt-tooltip-from-${parsed.value.side}`,
  leaveActiveClass: `rt-popper-out rt-tooltip-from-${parsed.value.side}`,
}))

// `arrow: true` only enables Popper's arrow modifier; the element itself renders when the `arrow` prop is set.
const [trigger, container, popperInstance] = usePopper({
  placement: popperPlacement.value,
  arrow: true,
  offsetDistance: props.sideOffset,
  strategy: 'fixed',
})

watch([container, popperPlacement], ([el, value]) => {
  if (el) popperInstance.value?.setOptions({ placement: value })
}, { flush: 'post' })

const open = ref(false)
let openTimeout = null
let closeTimeout = null

function onMouseEnter() {
  clearTimeout(closeTimeout) // cancel a pending close
  closeTimeout = null
  if (open.value || openTimeout) return
  openTimeout = setTimeout(() => {
    open.value = true
    openTimeout = null
  }, props.openDelay ?? 0)
}

function onMouseLeave() {
  clearTimeout(openTimeout) // cancel a pending open
  openTimeout = null
  if (!open.value || closeTimeout) return
  closeTimeout = setTimeout(() => {
    open.value = false
    closeTimeout = null
  }, props.closeDelay ?? 0)
}

onBeforeUnmount(() => {
  clearTimeout(openTimeout)
  clearTimeout(closeTimeout)
})
</script>

<!--
  GLOBAL (non-scoped), namespaced .rt-*: UPopover portals its content to <body> (and the isPopper branch
  teleports too), so scoped CSS / ::v-deep can't reach either. No !important — Tailwind 4 utilities live in
  @layer and unlayered CSS wins.
-->
<style lang="scss">
// One surface for both branches (UPopover content + isPopper body)
@mixin rt-surface {
  color: var(--c-text);
  background: var(--bg-content) !important;
  border: 1px solid var(--c-border);
  border-radius: var(--r-sm);
  box-shadow:
    0 0 4px rgb(0 0 0 / 0.06),
    0 0 10px rgb(0 0 0 / 0.05),
    0 2px 8px rgb(0 0 0 / 0.06);
  font-family: var(--font-400, var(--font-fallback));
}

// Only used when the trigger slot is plain text / several nodes
.rt-tooltip-trigger {
  display: inline-flex;
  max-width: 100%;
}

// ═══════════ UPopover branch ═══════════
.rt-tooltip-content {
  @include rt-surface;
  z-index: 5555555;
  padding: 0;
  overflow: visible;
  transform-origin: var(--reka-hover-card-content-transform-origin, var(--reka-popover-content-transform-origin));

  // fade-in offset per side: the tooltip drifts in from the trigger (--_x / --_y feed the keyframes)
  --_x: 0px;
  --_y: 6px;

  &[data-side='top']    { --_x: 0px;  --_y: 6px; }
  &[data-side='bottom'] { --_x: 0px;  --_y: -6px; }
  &[data-side='left']   { --_x: 6px;  --_y: 0px; }
  &[data-side='right']  { --_x: -6px; --_y: 0px; }

  &[data-state='open']   { animation: rt-tooltip-in var(--rt-duration, 170ms) var(--rt-ease, cubic-bezier(0.16, 1, 0.3, 1)) both; }
  &[data-state='closed'] { animation: rt-tooltip-out 110ms ease-in both; }

  // plain text tooltip: never intercept the pointer, hide on touch screens
  &--static {
    pointer-events: none;

    @media (pointer: coarse) {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &[data-state] { animation-duration: 1ms; }
  }
}

// Arrow — the SAME element/class on both branches: UPopover renders it through `ui.arrow`,
// the isPopper branch renders the identical <svg> (Reka's 10×5 triangle polygon).
.rt-tooltip-arrow {
  // overflow: visible; // let the 1px stroke render fully
  fill: var(--bg-content, var(--ui-bg, #fff)) !important;
  stroke: var(--c-border, var(--ui-border, #e4e4e7)) !important;

  // polygon {
  //   stroke-width: 1px;
  //   vector-effect: non-scaling-stroke; // crisp 1px that matches the panel border, not scaled with the 30×10 viewBox
  // }
}

// ═══════════ shared content ═══════════
.rt-tooltip-body {
  width: max-content; // short text stays on one line…
  max-width: min(20rem, calc(100vw - 1rem)); // …long text wraps instead of overflowing the screen
}

.rt-tooltip-text {
  display: block;
  padding: 6px 12px;
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 0.01em;
  white-space: normal;
  overflow-wrap: anywhere;
}

.rt-tooltip-kbds {
  display: inline-flex;
  gap: 4px;
  margin-left: 8px;
  vertical-align: middle;
}

// ═══════════ isPopper branch ═══════════
.rt-popper-wrapper {
  position: relative;
  display: inline-flex;
  width: 100%;
}

.rt-popper {
  z-index: 5555555;
  pointer-events: none;
  max-width: 20rem;

  @media (pointer: coarse) {
    display: none; // hover tooltips make no sense on touch screens (hides the arrow too)
  }
}

.rt-popper-body {
  @include rt-surface;
  width: max-content;
  max-width: min(20rem, calc(100vw - 1rem));
  overflow: visible;
}

// Popper.js writes `left:0` + `transform: translate(x, 0)` (cross axis) on [data-popper-arrow] and sets
// data-popper-placement on .rt-popper, so: CSS owns the main-axis offset + rotation, Popper owns the sliding.
.rt-popper-arrow {
  position: absolute;
  width: 10px;
  height: 5px;
  pointer-events: none;

  .rt-tooltip-arrow {
    position: absolute;
    top: 50%;
    left: 50%;
    display: block;
    width: 10px;
    height: 5px;
    transform: translate(-50%, -50%); // polygon points DOWN by default (tooltip above the trigger)
  }
}

// tooltip above the trigger → arrow on the bottom edge, pointing down
.rt-popper[data-popper-placement^='top'] .rt-popper-arrow {
  bottom: -5px;
}

// tooltip below → arrow on the top edge, pointing up
.rt-popper[data-popper-placement^='bottom'] .rt-popper-arrow {
  top: -5px;

  .rt-tooltip-arrow { transform: translate(-50%, -50%) rotate(180deg); }
}

// tooltip to the left → arrow on the right edge, pointing right (box is 5×10 so Popper centers it correctly)
.rt-popper[data-popper-placement^='left'] .rt-popper-arrow {
  right: -5px;
  width: 5px;
  height: 10px;

  .rt-tooltip-arrow { transform: translate(-50%, -50%) rotate(-90deg); }
}

// tooltip to the right → arrow on the left edge, pointing left
.rt-popper[data-popper-placement^='right'] .rt-popper-arrow {
  left: -5px;
  width: 5px;
  height: 10px;

  .rt-tooltip-arrow { transform: translate(-50%, -50%) rotate(90deg); }
}

// isPopper enter / leave — same fade + drift as the UPopover branch. <Transition> adds .rt-popper-in / .rt-popper-out
// (+ .rt-tooltip-from-<side>) to .rt-popper; the animation runs on .rt-tooltip-anim so it never fights the inline
// `transform: translate()` Popper.js uses to position .rt-popper.
.rt-popper-in .rt-tooltip-anim  { animation: rt-tooltip-in var(--rt-duration, 170ms) var(--rt-ease, cubic-bezier(0.16, 1, 0.3, 1)) both; }
.rt-popper-out .rt-tooltip-anim { animation: rt-tooltip-out 110ms ease-in both; }

.rt-tooltip-from-top    { --_x: 0px;  --_y: 6px;  .rt-tooltip-anim { transform-origin: bottom center; } }
.rt-tooltip-from-bottom { --_x: 0px;  --_y: -6px; .rt-tooltip-anim { transform-origin: top center; } }
.rt-tooltip-from-left   { --_x: 6px;  --_y: 0px;  .rt-tooltip-anim { transform-origin: right center; } }
.rt-tooltip-from-right  { --_x: -6px; --_y: 0px;  .rt-tooltip-anim { transform-origin: left center; } }

@media (prefers-reduced-motion: reduce) {
  .rt-popper-in .rt-tooltip-anim,
  .rt-popper-out .rt-tooltip-anim { animation-duration: 1ms; }
}

// Kept for RVisualEditor (it reuses this class on its own tooltip markup)
.rtoopip-bg {
  padding: 5px 11px;
  color: var(--c-text);
  background: var(--bg-content);
  border: 1px solid var(--c-border);
  box-shadow:
    0 0 4px rgb(0 0 0 / 0.06),
    0 0 10px rgb(0 0 0 / 0.05),
    0 2px 8px rgb(0 0 0 / 0.06);
}

@keyframes rt-tooltip-in {
  from { opacity: 0; transform: translate(var(--_x, 0), var(--_y, 0)) scale(0.96); }
  to   { opacity: 1; transform: none; }
}

@keyframes rt-tooltip-out {
  from { opacity: 1; transform: none; }
  to   { opacity: 0; transform: scale(0.97); }
}
</style>