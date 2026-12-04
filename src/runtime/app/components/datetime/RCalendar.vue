<script setup>
/**
 * RCalendar: thin, themed wrapper around Nuxt UI 4 <UCalendar>.
 * Owns ALL calendar styling (`rcal*` SCSS below); consumers only pass props.
 *
 * v-model : CalendarDate | null          (range: { start, end })
 * Events  : update:modelValue, select (both once per user pick), update:month ({ month, year })
 * Slots   : #day="{ day }"  #week-day="{ day }"  #heading="{ value, text }"
 * Lang    : tBy (app language: en | km | zh) → day numerals + month heading use formatDateDiff / formatNumber.
 *           Weekday names follow the Nuxt UI locale (<UApp :locale>).
 */
import { computed, shallowRef, toRaw } from 'vue'
import { getLocalTimeZone, today } from '@internationalized/date'

defineOptions({ name: 'RCalendar' })

const props = defineProps({
  modelValue: { default: undefined },
  range: { type: Boolean, default: false },
  numberOfMonths: { type: Number, default: 1 },
  minValue: { type: Object, default: undefined },
  maxValue: { type: Object, default: undefined },
  weekStartsOn: { type: Number, default: undefined, validator: v => v === undefined || (v >= 0 && v <= 6) },
  fixedWeeks: { type: Boolean, default: false },
  weekNumbers: { type: Boolean, default: false },
  monthControls: { type: Boolean, default: true },
  yearControls: { type: Boolean, default: true },
  maximumDays: { type: Number, default: undefined }, // range only
  preventDeselect: { type: Boolean, default: false },
  allowNonContiguousRanges: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  size: { type: String, default: 'md', validator: v => ['xs', 'sm', 'md', 'lg', 'xl'].includes(v) },
  color: { type: String, default: '' }, // Nuxt UI colour name (primary, success…); '' = --c-accent
  dayChip: { type: Function, default: undefined }, // (CalendarDate) => colour name | null → dot under the day
  isDateDisabled: { type: Function, default: undefined },
  isDateUnavailable: { type: Function, default: undefined },
  isMonthDisabled: { type: Function, default: undefined },
  isYearDisabled: { type: Function, default: undefined },
  isMonthUnavailable: { type: Function, default: undefined },
  isYearUnavailable: { type: Function, default: undefined },
  ui: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue', 'select', 'update:month'])

// language comes from tBy (app cookie), same source as the picker's text, numerals and dates
const lang = computed(() => tBy({ en: 'en', km: 'km', zh: 'zh' }))
const num = n => (lang.value === 'km' ? toKhmerNumber(n) : lang.value === 'zh' ? toChineseNumber(n) : String(n))

// ── events ────────────────────────────────────────────────────────────────
function onUpdate(value) {
  emit('update:modelValue', value)
  emit('select', value)
}

// ── visible month (drives the localised heading) ──────────────────────────
const toJs = d => new Date(d.year, d.month - 1, d.day)
const anchor = (v) => {
  const d = props.range ? v?.start : v
  return d && typeof d.year === 'number' ? toRaw(d) : null
}
const view = shallowRef(anchor(props.modelValue) ?? today(getLocalTimeZone()))

function onPlaceholder(p) {
  if (!p) return
  view.value = p
  emit('update:month', { month: p.month, year: String(p.year) })
}

const HEADING_FORMAT = { en: 'MMMM yyyy', km: 'MMMM yyyy', zh: 'yyyy年MMMM' }
const headingText = computed(() => {
  const at = d => formatDateDiff(toJs(d), HEADING_FORMAT[lang.value], { lang: lang.value }).value
  const count = Math.max(1, props.numberOfMonths)
  const first = at(view.value)
  return count === 1 ? first : `${first} – ${at(view.value.add({ months: count - 1 }))}`
})

// ── UCalendar wiring ──────────────────────────────────────────────────────
// Only forward optional props that were actually provided, so UCalendar keeps its own defaults.
const optional = computed(() => {
  const p = {
    weekStartsOn: props.weekStartsOn,
    maximumDays: props.range ? props.maximumDays : undefined,
    isDateDisabled: props.isDateDisabled,
    isDateUnavailable: props.isDateUnavailable,
    isMonthDisabled: props.isMonthDisabled,
    isYearDisabled: props.isYearDisabled,
    isMonthUnavailable: props.isMonthUnavailable,
    isYearUnavailable: props.isYearUnavailable,
  }
  return Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined))
})

const NAV = { color: 'neutral', variant: 'ghost', size: 'sm' }
const prevYear = { ...NAV, icon: 'i-lucide-chevrons-left' }
const prevMonth = { ...NAV, icon: 'i-lucide-chevron-left' }
const nextMonth = { ...NAV, icon: 'i-lucide-chevron-right' }
const nextYear = { ...NAV, icon: 'i-lucide-chevrons-right' }

const BASE_UI = {
  root: 'rcal__root',
  header: 'rcal__header',
  heading: 'rcal__heading',
  body: 'rcal__body',
  grid: 'rcal__grid',
  gridRow: 'rcal__row',
  gridWeekDaysRow: 'rcal__row rcal__row--weekdays',
  gridBody: 'rcal__gridbody',
  headCell: 'rcal__headcell',
  headCellWeek: 'rcal__headcell',
  cell: 'rcal__cell',
  cellWeek: 'rcal__cell',
  cellTrigger: 'rcal__day',
}
const mergedUi = computed(() => ({ ...BASE_UI, ...props.ui }))

const accentStyle = computed(() =>
  props.color && props.color !== 'default'
    ? { '--rcal-accent': `var(--ui-color-${props.color}-500, var(--c-accent, #ff8c42))` }
    : undefined)

const chipColor = day => props.dayChip?.(day) || null
</script>

<template>
  <div class="rcal" :class="[`rcal--${size}`, { 'rcal--range': range }]" :style="accentStyle">
    <UCalendar
      :model-value="modelValue"
      :default-placeholder="view"
      :range="range"
      :number-of-months="numberOfMonths"
      :min-value="minValue"
      :max-value="maxValue"
      :fixed-weeks="fixedWeeks"
      :week-numbers="weekNumbers"
      :month-controls="monthControls"
      :year-controls="yearControls"
      :prevent-deselect="preventDeselect"
      :allow-non-contiguous-ranges="allowNonContiguousRanges"
      :disabled="disabled"
      :readonly="readonly"
      :prev-year="prevYear"
      :prev-month="prevMonth"
      :next-month="nextMonth"
      :next-year="nextYear"
      :ui="mergedUi"
      v-bind="optional"
      @update:model-value="onUpdate"
      @update:placeholder="onPlaceholder"
    >
      <template #heading="{ value }">
        <slot name="heading" :value="value" :text="headingText">{{ headingText || value }}</slot>
      </template>

      <template #day="{ day }">
        <slot name="day" :day="day">
          <span class="rcal__num">{{ num(day.day) }}</span>
          <span
            v-if="chipColor(day)"
            class="rcal__dot"
            :style="{ background: `var(--ui-color-${chipColor(day)}-500, currentColor)` }"
          />
        </slot>
      </template>

      <template v-if="$slots['week-day']" #week-day="{ day }">
        <slot name="week-day" :day="day" />
      </template>
    </UCalendar>
  </div>
</template>

<!-- Unscoped + namespaced (`rcal*`): UCalendar internals are not ours. Tokens fall back to literals. -->
<style lang="scss">
@mixin rcal-tokens {
  --rcal-accent: var(--c-accent, #ff8c42);
  --rcal-text: var(--c-text, #1a1510);
  --rcal-muted: var(--c-muted, #8a7f72);
  --rcal-hover: var(--bg-hover, #f2f2f3);
  --rcal-font: var(--font-400, system-ui, -apple-system, 'Segoe UI', sans-serif);
  --rcal-accent-soft: color-mix(in srgb, var(--rcal-accent) 14%, transparent);
  --rcal-accent-edge: color-mix(in srgb, var(--rcal-accent) 45%, transparent);
}

.rcal.rcal {
  @include rcal-tokens;

  --rcal-cell: 2.1rem;
  --rcal-fs: 0.8125rem;
  --rcal-radius: 100%;
  // --rcal-radius: 9px;

  width: fit-content;
  max-width: 100%;
  padding: 10px 14px 12px;
  font-family: var(--rcal-font);
  color: var(--rcal-text);

  &.rcal--xs { --rcal-cell: 1.875rem; --rcal-fs: 0.75rem;   --rcal-radius: 7px; }
  &.rcal--sm { --rcal-cell: 2rem;     --rcal-fs: 0.75rem;   --rcal-radius: 8px; }
  &.rcal--lg { --rcal-cell: 2.5rem;   --rcal-fs: 0.875rem; }
  &.rcal--xl { --rcal-cell: 2.75rem;  --rcal-fs: 0.9375rem; --rcal-radius: 11px; }

  .rcal__root { margin: 0; padding: 0; background: transparent; border: 0; }

  .rcal__header {
    display: flex;
    align-items: center;
    gap: 2px;
    margin: 0;
    padding: 0 0 4px;

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      min-width: 0;
      height: 28px;
      margin: 0;
      padding: 0;
      color: var(--rcal-muted);
      background: transparent;
      border: 0;
      border-radius: 8px;
      cursor: pointer;
      transition: color 0.15s, background-color 0.15s;

      &:hover:not(:disabled) { color: var(--rcal-text); background: var(--rcal-hover); }
      &:focus-visible { outline: 2px solid var(--rcal-accent); outline-offset: 1px; }
      &:disabled { opacity: 0.35; cursor: not-allowed; }
    }
  }

  .rcal__heading {
    flex: 1;
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
    letter-spacing: normal;
    text-align: center;
    color: var(--rcal-text);
  }

  .rcal__body {
    gap: 20px;
    padding-top: 4px;

    > * { margin: 0; } // drop Tailwind space-x/y; gap handles it
  }

  .rcal__grid { width: auto; margin: 0; border-collapse: collapse; }

  .rcal__row {
    display: grid;
    grid-template-columns: repeat(7, var(--rcal-cell));
    margin: 0;

    &--weekdays { margin-bottom: 4px; }
  }

  .rcal__headcell {
    padding: 4px 0;
    font-size: 0.75rem;
    font-weight: 500;
    letter-spacing: normal;
    text-align: center;
    color: var(--rcal-muted);
  }

  .rcal__cell { position: relative; padding: 0; text-align: center; }

  .rcal__day {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 100%;
    height: var(--rcal-cell) !important;
    width: var(--rcal-cell) !important;
    margin: 0;
    font-size: var(--rcal-fs);
    font-weight: 500;
    color: var(--rcal-text);
    background: transparent;
    border-radius: var(--rcal-radius);
    cursor: pointer;
    transition: background-color 0.12s, color 0.12s;

    &:hover:not([data-disabled], [data-selected]) { background: var(--rcal-hover); }
    &:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--rcal-accent); }

    &[data-today]:not([data-selected]) {
      font-weight: 700;
      color: var(--rcal-accent);
      box-shadow: inset 0 0 0 1px var(--rcal-accent-edge);
    }

    &[data-outside-view],
    &[data-outside-visible-view] { color: var(--rcal-muted); opacity: 0.55; }

    &[data-disabled] { opacity: 0.35; cursor: not-allowed; }
    &[data-unavailable] { opacity: 0.4; text-decoration: line-through; cursor: not-allowed; }

    &[data-selected] { font-weight: 600; color: #fff; background: var(--rcal-accent); }
  }

  .rcal__num { letter-spacing: normal; }

  .rcal__dot {
    position: absolute;
    bottom: 4px;
    inset-inline-start: 50%;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    transform: translateX(-50%);
  }

  // range: soft band between two solid ends
  &.rcal--range .rcal__day {
    &[data-selected],
    &[data-highlighted] {
      color: var(--rcal-text);
      background: var(--rcal-accent-soft);
      border-radius: 0;
    }

    &[data-selection-start],
    &[data-selection-end] { color: #fff; background: var(--rcal-accent); }

    &[data-selection-start] {
      border-start-start-radius: var(--rcal-radius);
      border-end-start-radius: var(--rcal-radius);
    }

    &[data-selection-end] {
      border-start-end-radius: var(--rcal-radius);
      border-end-end-radius: var(--rcal-radius);
    }

    &[data-selection-start][data-selection-end] { border-radius: var(--rcal-radius); }
  }
}
</style>