<template>
  <div>
    <!-- isPopper: lightweight hover tooltip (own wrapper + Popper.js). Its arrow is the same SVG + styling as UPopover's. -->
    <div v-if="isPopper" ref="trigger" class="rt-popper-wrapper" @mouseenter="onMouseEnter" @mouseleave="onMouseLeave">
      <slot :open="open"> Hover </slot>
      <Teleport :to="teleportTo">
        <!-- :css="false" → Vue only waits for done(); the fade is driven by fade() below (Web Animations API) -->
        <Transition :css="false" appear @enter="onPopperEnter" @leave="onPopperLeave">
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
        <!-- function ref: fires when the popover content mounts → plays the fade-in on the surface (its closest .rt-tooltip-content) -->
        <div :ref="onContentMount" class="rt-tooltip-body" role="tooltip">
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
  arrow:       { type: Boolean, default: false },        // arrow on BOTH branches, styled alike (fill only, no border)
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

// ═══════════ FADE (Web Animations API) ═══════════
// Why JS and not CSS keyframes: Reka keeps the popover content off-screen with an inline `animation: none` until
// floating-ui has positioned it, Tailwind `animate-*` classes / reduced-motion rules can override a CSS animation, and a
// finished-before-visible animation is invisible. WAAPI runs on the element no matter what, and we start it only once
// the content is really on screen. Opacity does the work; the short drift always starts on the TRIGGER side.
const ENTER_MS = 200
const LEAVE_MS = 140
const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'
const DRIFT_PX = 6
const DRIFT = {
  top:    [0, DRIFT_PX],
  bottom: [0, -DRIFT_PX],
  left:   [DRIFT_PX, 0],
  right:  [-DRIFT_PX, 0],
}

/** dir: 'in' | 'out'. Returns the Animation (or null when WAAPI is unavailable). Reduced motion → fade only, no drift. */
function fade(el, dir, side) {
  if (!el?.animate) return null
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [x, y] = reduced ? [0, 0] : (DRIFT[side] ?? DRIFT.top)
  const hidden = { opacity: 0, transform: `translate(${x}px, ${y}px)` }
  const shown = { opacity: 1, transform: 'translate(0px, 0px)' }
  const enter = dir === 'in'
  return el.animate(enter ? [hidden, shown] : [shown, hidden], {
    duration: enter ? ENTER_MS : LEAVE_MS,
    easing: enter ? EASE_OUT : 'ease-in',
    fill: 'both',
  })
}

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

// Enter: hide the surface immediately (no flash), wait until Reka has positioned it, then fade in.
// Leave stays CSS (`data-state="closed"`): Reka's Presence only delays unmount while a CSS animation is running.
const played = new WeakSet() // the content element is re-created on every open; a function ref fires on every re-render

function onContentMount(body) {
  const surface = body?.closest?.('.rt-tooltip-content')
  if (!surface || !surface.animate || played?.has(surface)) return
  played.add(surface)
  surface.setAttribute('data-rt-enter', '') // CSS: opacity 0

  const release = () => surface.removeAttribute('data-rt-enter')
  const safety = setTimeout(release, 800) // never leave a tooltip invisible

  const start = (tries = 0) => {
    if (!surface.isConnected) return clearTimeout(safety)
    // Reka sets an inline `animation: none` while the content is still off-screen
    if (surface.style.animation === 'none' && tries < 24) return requestAnimationFrame(() => start(tries + 1))
    const anim = fade(surface, 'in', surface.dataset.side || parsed.value.side)
    release() // the running animation (fill: both) already holds opacity 0 → no flash
    clearTimeout(safety)
    anim?.finished.then(() => anim.cancel()).catch(() => {})
  }
  requestAnimationFrame(() => start())
}

// Trigger: one element → as-child directly, otherwise wrap.
function flatten(nodes) {
  return nodes.flatMap(n => (n.type === Fragment ? flatten(Array.isArray(n.children) ? n.children : []) : [n]))
}

// Called from the template (render context), so reading the slot here is safe.
function isSingleTrigger() {
  const nodes = flatten(slots.default?.() ?? []).filter(
    n => n.type !== Comment && !(n.type === Text && !String(n.children).trim()),
  )
  return nodes.length === 1 && nodes[0].type !== Text
}

// ═══════════ isPopper branch ═══════════
const teleportTo = computed(() => props.to || 'body')
const popperPlacement = computed(() =>
  parsed.value.align === 'center' ? parsed.value.side : `${parsed.value.side}-${parsed.value.align}`,
)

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

// The animation runs on .rt-tooltip-anim (child of .rt-popper) so it never fights the inline `transform: translate()`
// Popper.js uses to position .rt-popper. The drift follows the REAL placement (Popper flips near screen edges).
function runPopper(el, dir, done) {
  const anim = fade(el.firstElementChild, dir, (el.dataset.popperPlacement || popperPlacement.value).split('-')[0])
  if (!anim) return done()
  anim.finished.then(done, done)
}
const onPopperEnter = (el, done) => runPopper(el, 'in', done)
const onPopperLeave = (el, done) => runPopper(el, 'out', done)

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
  teleports too), so scoped CSS / ::v-deep can't reach either. No !important except where UPopover's own
  arrow classes must be beaten — Tailwind 4 utilities live in @layer and unlayered CSS wins.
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
// ENTER is driven by fade() in the script (it adds data-rt-enter while waiting for Reka to position the content).
// LEAVE is CSS because Reka's Presence keeps the element mounted only while a CSS animation runs:
//   --_x / --_y = how far it drifts back toward the trigger (half of the enter drift).
.rt-tooltip-content {
  @include rt-surface;
  z-index: 5555555;
  padding: 0;
  overflow: visible;
  will-change: opacity, transform;

  --_x: 0px;
  --_y: 3px;
  &[data-side='top']    { --_x: 0px;  --_y: 3px; }
  &[data-side='bottom'] { --_x: 0px;  --_y: -3px; }
  &[data-side='left']   { --_x: 3px;  --_y: 0px; }
  &[data-side='right']  { --_x: -3px; --_y: 0px; }

  &[data-rt-enter] { opacity: 0; }

  &[data-state='closed'] { animation: rt-tooltip-out 140ms ease-in both; }

  // plain text tooltip: never intercept the pointer, hide on touch screens
  &--static {
    pointer-events: none;

    @media (pointer: coarse) {
      display: none;
    }
  }

  // reduced motion: keep a plain fade (no drift)
  @media (prefers-reduced-motion: reduce) {
    &[data-state='closed'] { animation-name: rt-tooltip-fade-out; }
  }
}

@keyframes rt-tooltip-out {
  from { opacity: 1; transform: none; }
  to   { opacity: 0; transform: translate(var(--_x, 0px), var(--_y, 0px)); }
}

@keyframes rt-tooltip-fade-out {
  from { opacity: 1; }
  to   { opacity: 0; }
}

// Arrow — the SAME element/class on both branches: UPopover renders it through `ui.arrow`,
// the isPopper branch renders the identical <svg>. Fill only, NO border: the triangle is painted over the
// panel's 1px border where they meet (it starts at the padding edge), so the arrow flows out of the surface seamlessly.
.rt-tooltip-arrow {
  fill: var(--bg-content, var(--ui-bg, #fff)) !important;
  stroke: none !important;

  polygon { stroke: none; }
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

// animated box (fade() targets it); positioned so the arrow's containing block is stable while it animates
.rt-tooltip-anim {
  position: relative;
  will-change: opacity, transform;
}

.rt-popper-body {
  @include rt-surface;
  position: relative;
  width: max-content;
  max-width: min(20rem, calc(100vw - 1rem));
  overflow: visible;
}

// Popper.js writes `left:0` + `transform: translate(x, 0)` (cross axis) on [data-popper-arrow] and sets
// data-popper-placement on .rt-popper, so: CSS owns the main-axis offset + rotation, Popper owns the sliding.
// The arrow sits 1px INSIDE the body edge (-4px, not -5px) and above it, covering the border where they meet.
.rt-popper-arrow {
  position: absolute;
  z-index: 1;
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
  bottom: -4px;
}

// tooltip below → arrow on the top edge, pointing up
.rt-popper[data-popper-placement^='bottom'] .rt-popper-arrow {
  top: -4px;

  .rt-tooltip-arrow { transform: translate(-50%, -50%) rotate(180deg); }
}

// tooltip to the left → arrow on the right edge, pointing right (box is 5×10 so Popper centers it correctly)
.rt-popper[data-popper-placement^='left'] .rt-popper-arrow {
  right: -4px;
  width: 5px;
  height: 10px;

  .rt-tooltip-arrow { transform: translate(-50%, -50%) rotate(-90deg); }
}

// tooltip to the right → arrow on the left edge, pointing left
.rt-popper[data-popper-placement^='right'] .rt-popper-arrow {
  left: -4px;
  width: 5px;
  height: 10px;

  .rt-tooltip-arrow { transform: translate(-50%, -50%) rotate(90deg); }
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
</style>