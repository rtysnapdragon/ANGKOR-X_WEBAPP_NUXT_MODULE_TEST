<script setup>
/**
 * RTimeDrums: embeddable hour / minute / AM-PM drum selector (no field, no popover).
 * Used inside RDateInputPicker (mode="dateTime"). Same tokens and look as RTimePicker.
 *
 * v-model   Time (@internationalized/date), emitted on every change (live)
 * Language  tBy for labels, formatDateDiff for AM/PM, formatNumber for digits
 */
import { computed, nextTick, onBeforeUnmount, watch } from 'vue'
import { Time } from '@internationalized/date'

defineOptions({ name: 'RTimeDrums' })

const props = defineProps({
  modelValue: { type: Object, default: undefined }, // Time; empty = 00:00
  hourCycle: { type: Number, default: 12, validator: v => v === 12 || v === 24 },
  granularity: { type: String, default: 'minute', validator: v => v === 'hour' || v === 'minute' },
  minuteStep: { type: Number, default: 1, validator: v => [1, 2, 5, 10, 15, 20, 30].includes(v) },
  showLabels: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const lang = computed(() => tBy({ en: 'en', km: 'km', zh: 'zh' }))
const num = n => (lang.value === 'km' ? toKhmerNumber(n) : lang.value === 'zh' ? toChineseNumber(n) : String(n))
const M = {
  hour: { en: 'Hour', km: 'ម៉ោង', zh: '时' },
  minute: { en: 'Min', km: 'នាទី', zh: '分' },
}
const periodOf = hour => formatDateDiff(new Date(2000, 0, 1, hour), 'a', { lang: lang.value, period: 'ampm' }).value

const pad = n => String(n).padStart(2, '0')
const is12 = computed(() => props.hourCycle === 12)
const step = computed(() => (props.granularity === 'hour' ? 60 : props.minuteStep))
const current = computed(() => props.modelValue ?? new Time(0, 0))
const apply = t => emit('update:modelValue', t)

// ── columns ───────────────────────────────────────────────────────────────
const ITEM_H = 40 // px: must equal --rtd-item in the SCSS
const to12 = h => (h === 0 ? 12 : h > 12 ? h - 12 : h)
const realHour = (h12, pm) => (h12 === 12 ? (pm ? 12 : 0) : (pm ? h12 + 12 : h12))
const minuteValues = computed(() => Array.from({ length: Math.ceil(60 / step.value) }, (_, i) => i * step.value))

const columns = computed(() => {
  const t = current.value
  const pm = t.hour >= 12
  const cols = [{
    key: 'h',
    label: tBy(M.hour),
    active: is12.value ? to12(t.hour) : t.hour,
    pick: v => apply(new Time(is12.value ? realHour(v, pm) : v, props.granularity === 'hour' ? 0 : t.minute)),
    items: (is12.value ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i))
      .map(v => ({ value: v, text: num(pad(v)) })),
  }]
  if (props.granularity !== 'hour') {
    cols.push({
      key: 'm',
      label: tBy(M.minute),
      active: t.minute,
      pick: v => apply(new Time(t.hour, v)),
      items: minuteValues.value.map(v => ({ value: v, text: num(pad(v)) })),
    })
  }
  if (is12.value) {
    cols.push({
      key: 'ap',
      label: '',
      active: pm ? 1 : 0,
      pick: v => apply(new Time((t.hour % 12) + (v === 1 ? 12 : 0), t.minute)),
      items: [0, 1].map(v => ({ value: v, text: periodOf(v ? 12 : 0) })),
    })
  }
  return cols
})

// ── scrolling ─────────────────────────────────────────────────────────────
const drums = {}
const setDrum = (key, el) => { if (el) drums[key] = el; else delete drums[key] }
const suppressUntil = {}
const timers = {}

function targetIndex(col) {
  const exact = col.items.findIndex(i => i.value === col.active)
  if (exact >= 0) return exact
  let best = 0 // active minute not on the step grid → nearest step
  let gap = Infinity
  col.items.forEach((i, ix) => { const d = Math.abs(i.value - col.active); if (d < gap) { gap = d; best = ix } })
  return best
}

function scrollDrums(instant = false) {
  for (const col of columns.value) {
    const el = drums[col.key]
    if (!el) continue
    suppressUntil[col.key] = Date.now() + (instant ? 200 : 500) // ignore the scroll events we cause
    el.scrollTo({ top: targetIndex(col) * ITEM_H, behavior: instant ? 'instant' : 'smooth' })
  }
}

function onScroll(e, key) {
  if (props.disabled || Date.now() < (suppressUntil[key] ?? 0)) return
  const el = e.currentTarget
  clearTimeout(timers[key])
  timers[key] = setTimeout(() => {
    const col = columns.value.find(c => c.key === key)
    const item = col?.items[Math.round(el.scrollTop / ITEM_H)]
    if (item && item.value !== col.active) col.pick(item.value)
  }, 120)
}

function onKey(e, col) {
  if (props.disabled || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
  e.preventDefault()
  const n = col.items.length
  const ix = (targetIndex(col) + (e.key === 'ArrowUp' ? -1 : 1) + n) % n
  col.pick(col.items[ix].value)
}

watch(() => [current.value.hour, current.value.minute], () => nextTick(() => scrollDrums(false)))
onBeforeUnmount(() => Object.values(timers).forEach(clearTimeout))
</script>

<template>
  <div class="rtd" :class="{ 'rtd--disabled': disabled }" :style="{ '--rtd-cols': columns.length }">
    <div v-if="showLabels" class="rtd__labels">
      <span v-for="col in columns" :key="col.key">{{ col.label }}</span>
    </div>

    <div class="rtd__drums" @vue:mounted="scrollDrums(true)">
      <div class="rtd__selector" aria-hidden="true" />
      <div
        v-for="col in columns"
        :key="col.key"
        :ref="el => setDrum(col.key, el)"
        class="rtd__drum"
        :tabindex="disabled ? -1 : 0"
        role="listbox"
        :aria-label="col.label || undefined"
        @keydown="onKey($event, col)"
        @scroll.passive="onScroll($event, col.key)"
      >
        <div class="rtd__pad" />
        <div
          v-for="item in col.items"
          :key="item.value"
          class="rtd__item"
          :class="{ 'rtd__item--active': item.value === col.active }"
          role="option"
          :aria-selected="item.value === col.active"
          @click="!disabled && col.pick(item.value)"
        >
          {{ item.text }}
        </div>
        <div class="rtd__pad" />
      </div>
    </div>
  </div>
</template>

<!-- Not scoped: namespaced `rtd*`. Tokens fall back to literals so a missing global never breaks it. -->
<style lang="scss">
.rtd {
  --rtd-accent: var(--c-accent, #ff8c42);
  --rtd-muted: var(--c-muted, #8a7f72);
  --rtd-text: var(--c-text, #1a1510);
  --rtd-hover: var(--bg-hover, #f2f2f3);
  --rtd-border: var(--border-input, #e4e4e7);
  --rtd-radius: 10px;
  --rtd-font: var(--font-400, system-ui, -apple-system, 'Segoe UI', sans-serif);
  --rtd-accent-soft: color-mix(in srgb, var(--rtd-accent) 14%, transparent);
  --rtd-accent-edge: color-mix(in srgb, var(--rtd-accent) 45%, var(--rtd-border));
  --rtd-item: 40px; // keep equal to ITEM_H in the script
  --rtd-visible: 3;

  width: 100%;
  font-family: var(--rtd-font);

  &--disabled { opacity: 0.5; pointer-events: none; }

  .rtd__labels {
    display: grid;
    grid-template-columns: repeat(var(--rtd-cols, 2), 1fr);
    min-height: 1.4em;
    font-size: 0.6875rem;
    font-weight: 500;
    letter-spacing: normal;
    text-align: center;
    color: var(--rtd-muted);
  }

  .rtd__drums {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--rtd-cols, 2), 1fr);
    height: calc(var(--rtd-item) * var(--rtd-visible));
  }

  .rtd__selector {
    position: absolute;
    inset-inline: 0;
    top: 50%;
    height: var(--rtd-item);
    background: var(--rtd-accent-soft);
    border: 1px solid var(--rtd-accent-edge);
    border-radius: var(--rtd-radius);
    transform: translateY(-50%);
    pointer-events: none;
  }

  .rtd__drum {
    position: relative;
    z-index: 1;
    height: calc(var(--rtd-item) * var(--rtd-visible));
    overflow-y: scroll;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
    outline: none;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 33%, #000 67%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 33%, #000 67%, transparent 100%);

    &::-webkit-scrollbar { display: none; }
    &:focus-visible .rtd__item--active { text-decoration: underline; text-underline-offset: 4px; }
  }

  .rtd__pad { height: var(--rtd-item); scroll-snap-align: start; }

  .rtd__item {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--rtd-item);
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;
    color: var(--rtd-muted);
    border-radius: var(--rtd-radius);
    cursor: pointer;
    user-select: none;
    scroll-snap-align: start;
    transition: color 0.15s, background-color 0.15s;

    &:hover:not(.rtd__item--active) { color: var(--rtd-text); background: var(--rtd-hover); }
    &--active { font-size: 1rem; font-weight: 700; color: var(--rtd-accent); }
  }
}
</style>
