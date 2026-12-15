<script setup>
/**
 * RDateInputPicker: single date (default) or date range (`range`).
 * Nuxt UI 4 · RPopover(use="nuxtui") · RCalendar · formatDateDiff / rdate / formatNumber · tBy
 * Full reference: README.md · live examples: RDateInputPickerExamples.vue
 *
 * v-model        single: CalendarDate | Date | 'yyyy-MM-dd' | ms | null
 *                range : { start, end } of the same types (always emitted as { start, end }, nulls when empty)
 *                emitted type = `valueType` ('calendar' | 'iso' | 'date')
 * v-model:open   popover state
 *
 * Field        UInputDate (type the date) + RCalendar popover (pick the date).
 *              Typed input commits on blur / Enter; calendar, shortcuts and clear commit immediately.
 *              Incomplete typing is discarded on blur (all segments cleared = clear the value).
 *              Segment order / digits follow the Nuxt UI locale (<UApp :locale>); messages follow tBy.
 * Events         change(value) · clear · validate({ valid, message })
 * Expose         open() close() clear() validate() focus() valid
 */
import { computed, onBeforeUnmount, onMounted, shallowRef, toRaw, useId, useTemplateRef, watch } from 'vue'
import { CalendarDate, endOfMonth, getLocalTimeZone, parseDate, today } from '@internationalized/date'

defineOptions({ name: 'RDateInputPicker' })

const props = defineProps({
  range: { type: Boolean, default: false },
  // text (string | { en, km, zh })
  label: { type: [String, Object], default: '' },
  hint: { type: [String, Object], default: '' },
  placeholder: { type: [String, Object], default: '' },
  // state
  error: { type: [String, Boolean], default: '' }, // string = message, true = red state only (wins over built-in validation)
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  clearable: { type: Boolean, default: true },
  closeOnSelect: { type: Boolean, default: true },
  // form
  id: { type: String, default: undefined },
  name: { type: String, default: undefined }, // hidden input(s): `name` | `name_start` + `name_end`
  // appearance
  size: { type: String, default: 'md', validator: v => ['xs', 'sm', 'md', 'lg', 'xl'].includes(v) },
  displayFormat: { type: [String, Object], default: undefined }, // rdate key | date-fns pattern | { en, km, zh }
  numberOfMonths: { type: Number, default: undefined }, // default 1 (single) | 2 (range); always 1 on phones
  weekStartsOn: { type: Number, default: undefined, validator: v => v === undefined || (v >= 0 && v <= 6) },
  // constraints
  minValue: { type: [Object, Date, String], default: undefined },
  maxValue: { type: [Object, Date, String], default: undefined },
  minDays: { type: Number, default: undefined }, // range: minimum inclusive length
  maxDays: { type: Number, default: undefined }, // range: maximum inclusive length
  disabledDates: { type: Array, default: () => [] }, // [date | { start?, end? }]
  disabledWeekdays: { type: Array, default: () => [] }, // 0 = Sunday … 6 = Saturday
  isDateDisabled: { type: Function, default: undefined }, // (CalendarDate) => boolean
  isDateUnavailable: { type: Function, default: undefined }, // like disabled, but ranges cannot span it
  // calendar / shortcuts
  shortcuts: { type: [Boolean, Array], default: true }, // true = built-ins | [{ key?, label, value | (today) => value }]
  dayChip: { type: Function, default: undefined }, // (CalendarDate) => colour | null
  valueType: { type: String, default: 'calendar', validator: v => ['calendar', 'iso', 'date'].includes(v) },
  calendarProps: { type: Object, default: () => ({}) }, // forwarded to RCalendar
  calendarUi: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['change', 'clear', 'validate'])
const model = defineModel({ default: null })
const isOpen = defineModel('open', { default: false })

// ── i18n (tBy) ────────────────────────────────────────────────────────────
// tBy({ en, km, zh }) → string for the app language (cookie). All text goes through it, including
// the language code used for digits and formatDateDiff, so text, numerals and dates can never disagree.
const lang = computed(() => tBy({ en: 'en', km: 'km', zh: 'zh' }))
const num = n => (lang.value === 'km' ? toKhmerNumber(n) : lang.value === 'zh' ? toChineseNumber(n) : String(n))

const M = {
  placeholder: { en: 'Select a date', km: 'ជ្រើសរើសកាលបរិច្ឆេទ', zh: '选择日期' },
  placeholderRange: { en: 'Select a date range', km: 'ជ្រើសរើសចន្លោះកាលបរិច្ឆេទ', zh: '选择日期范围' },
  today: { en: 'Today', km: 'ថ្ងៃនេះ', zh: '今天' },
  thisMonth: { en: 'This month', km: 'ខែនេះ', zh: '本月' },
  clear: { en: 'Clear', km: 'លុបចោល', zh: '清除' },
  openCalendar: { en: 'Open calendar', km: 'បើកប្រតិទិន', zh: '打开日历' },
  noDate: { en: 'No date selected', km: 'មិនទាន់ជ្រើស', zh: '未选择日期' },
  pickStart: { en: 'Select a start date', km: 'ជ្រើសរើសថ្ងៃចាប់ផ្តើម', zh: '选择开始日期' },
  pickEnd: { en: 'Select an end date', km: 'ជ្រើសរើសថ្ងៃបញ្ចប់', zh: '选择结束日期' },
  lastDays: { en: 'Last {n} days', km: '{n} ថ្ងៃចុងក្រោយ', zh: '最近{n}天' },
  day: { en: '{n} day', km: '{n} ថ្ងៃ', zh: '{n}天' },
  days: { en: '{n} days', km: '{n} ថ្ងៃ', zh: '{n}天' },
  required: { en: 'This field is required', km: 'សូមជ្រើសរើសកាលបរិច្ឆេទ', zh: '此项为必填' },
  beforeMin: { en: 'Date must be on or after {d}', km: 'ត្រូវជ្រើសរើសចាប់ពី {d} ឡើងទៅ', zh: '日期不得早于 {d}' },
  afterMax: { en: 'Date must be on or before {d}', km: 'ត្រូវជ្រើសរើសមិនលើសពី {d}', zh: '日期不得晚于 {d}' },
  blocked: { en: 'This date is not available', km: 'កាលបរិច្ឆេទនេះមិនអាចជ្រើសរើសបានទេ', zh: '该日期不可选' },
  invalidRange: { en: 'End date must not be before the start date', km: 'ថ្ងៃបញ្ចប់ត្រូវនៅក្រោយថ្ងៃចាប់ផ្តើម', zh: '结束日期不能早于开始日期' },
  minDays: { en: 'Select at least {n} days', km: 'ត្រូវជ្រើសរើសយ៉ាងតិច {n} ថ្ងៃ', zh: '至少选择 {n} 天' },
  maxDays: { en: 'Select at most {n} days', km: 'ត្រូវជ្រើសរើសមិនលើស {n} ថ្ងៃ', zh: '最多选择 {n} 天' },
}
const msg = (key, vars = {}) => tBy(M[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
const daysLabel = n => msg(n === 1 ? 'day' : 'days', { n: num(n) })
const pick = v => (v && typeof v === 'object' ? (tBy(v) || v.en || '') : (v ?? ''))

const labelText = computed(() => pick(props.label))
const hintText = computed(() => pick(props.hint))
const placeholderText = computed(() => pick(props.placeholder) || msg(props.range ? 'placeholderRange' : 'placeholder'))

// ── value coercion ────────────────────────────────────────────────────────
// Parents often hold values in ref() → deep reactive proxy. toRaw() first so reka-ui never calls
// CalendarDate methods on a proxy. Anything unparseable becomes null (never throws).
const isDateLike = v => !!v && typeof v === 'object'
  && typeof v.year === 'number' && typeof v.month === 'number' && typeof v.day === 'number'

function toCalendarDate(value) {
  if (value == null || value === '') return null
  const raw = toRaw(value)
  if (raw instanceof CalendarDate) return raw
  if (isDateLike(raw)) return new CalendarDate(raw.year, raw.month, raw.day)
  if (raw instanceof Date || typeof raw === 'number') {
    const d = new Date(raw)
    return Number.isNaN(d.getTime()) ? null : new CalendarDate(d.getFullYear(), d.getMonth() + 1, d.getDate())
  }
  if (typeof raw === 'string') {
    try { return parseDate(raw.trim().slice(0, 10)) } catch { return null } // date part of an ISO string
  }
  return null
}

const toRange = v => ({ start: toCalendarDate(v?.start), end: toCalendarDate(v?.end) })
const toJs = d => new Date(d.year, d.month - 1, d.day)
const same = (a, b) => (a && b ? a.compare(b) === 0 : !a && !b)
const spanDays = (s, e) => rdate(toJs(e)).diff(toJs(s)).calendarDays + 1 // inclusive

function serialize(d) {
  if (!d) return null
  if (props.valueType === 'iso') return d.toString()
  if (props.valueType === 'date') return toJs(d)
  return d
}

// ── derived value state ───────────────────────────────────────────────────
const uid = props.id || useId()
const single = computed(() => (props.range ? null : toCalendarDate(model.value)))
const committed = computed(() => (props.range ? toRange(model.value) : { start: null, end: null }))
const hasValue = computed(() => (props.range ? !!(committed.value.start || committed.value.end) : !!single.value))
const showClear = computed(() => props.clearable && hasValue.value && !props.disabled && !props.readonly)

// ── constraints ───────────────────────────────────────────────────────────
const bounds = computed(() => {
  let min = toCalendarDate(props.minValue) ?? undefined
  let max = toCalendarDate(props.maxValue) ?? undefined
  if (min && max && min.compare(max) > 0) {
    if (import.meta.dev) console.warn('[RDateInputPicker] min-value is after max-value; swapped')
    ;[min, max] = [max, min]
  }
  return { min, max }
})
const inBounds = d => !d || ((!bounds.value.min || d.compare(bounds.value.min) >= 0) && (!bounds.value.max || d.compare(bounds.value.max) <= 0))

const blockedRules = computed(() => props.disabledDates.map((entry) => {
  const raw = toRaw(entry)
  if (raw && typeof raw === 'object' && !isDateLike(raw) && !(raw instanceof Date)) {
    const start = toCalendarDate(raw.start)
    const end = toCalendarDate(raw.end)
    return start || end ? { start, end } : null // open-ended ranges allowed
  }
  const d = toCalendarDate(raw)
  return d ? { start: d, end: d } : null
}).filter(Boolean))

const hasBlockRules = computed(() => !!(props.disabledWeekdays.length || blockedRules.value.length || props.isDateDisabled))

function isBlocked(d) {
  if (props.disabledWeekdays.includes(toJs(d).getDay())) return true
  if (blockedRules.value.some(r => (!r.start || d.compare(r.start) >= 0) && (!r.end || d.compare(r.end) <= 0))) return true
  return !!props.isDateDisabled?.(d)
}
const isDisabled = d => isBlocked(d) || !inBounds(d)

// ── validation ────────────────────────────────────────────────────────────
const touched = shallowRef(false)
const selectionError = shallowRef('') // transient: rejected pick (min/max days)

const validation = computed(() => {
  const { start, end } = props.range ? committed.value : { start: single.value, end: null }
  const complete = props.range ? !!(start && end) : !!start

  if (!complete) {
    if (props.required) return msg('required')
    return props.range && start ? msg('pickEnd') : ''
  }
  for (const d of [start, end]) {
    if (!d) continue
    if (bounds.value.min && d.compare(bounds.value.min) < 0) return msg('beforeMin', { d: fmt(bounds.value.min) })
    if (bounds.value.max && d.compare(bounds.value.max) > 0) return msg('afterMax', { d: fmt(bounds.value.max) })
    if (isBlocked(d)) return msg('blocked')
  }
  if (props.range) {
    if (start.compare(end) > 0) return msg('invalidRange')
    const n = spanDays(start, end)
    if (props.minDays && n < props.minDays) return msg('minDays', { n: num(props.minDays) })
    if (props.maxDays && n > props.maxDays) return msg('maxDays', { n: num(props.maxDays) })
  }
  return ''
})

const externalError = computed(() => !!props.error)
const errorText = computed(() => (typeof props.error === 'string' && props.error) || (touched.value ? validation.value : ''))
const hasError = computed(() => externalError.value || (touched.value && !!validation.value))
const messageId = computed(() => (errorText.value || hintText.value ? `${uid}-msg` : undefined))


// ── popover state ─────────────────────────────────────────────────────────
const draft = shallowRef({ start: null, end: null }) // range selection in progress; parent only gets complete ranges
const open = computed({
  get: () => isOpen.value,
  set: (v) => { isOpen.value = v && !props.disabled && !props.readonly },
})
watch(isOpen, (opened) => {
  if (opened) {
    selectionError.value = ''
    if (props.range) draft.value = { ...committed.value }
  } else {
    touched.value = true
  }
})

// responsive: single month on phones, whatever the prop says
const compact = shallowRef(false)
let mql = null
const syncCompact = () => { compact.value = !!mql?.matches }
onMounted(() => {
  mql = window.matchMedia('(max-width: 639px)')
  syncCompact()
  mql.addEventListener('change', syncCompact)
})
onBeforeUnmount(() => mql?.removeEventListener('change', syncCompact))
const months = computed(() => (compact.value ? 1 : (props.numberOfMonths ?? (props.range ? 2 : 1))))

// ── typed input (UInputDate) ──────────────────────────────────────────────
// The field must always receive a REAL date (never null/undefined: reka-ui DateField crashes or goes
// passive). While empty it is fed today's date, which is hidden behind the placeholder overlay and is
// never committed unless the user actually edits a segment.
const EMPTY = () => today(getLocalTimeZone())
const fieldEl = useTemplateRef('fieldEl')
const fieldValue = shallowRef(null) // what UInputDate displays
const typed = shallowRef(false) // the user edited a segment since the last commit
const pending = shallowRef(null) // last COMPLETE typed value, committed on blur / Enter

function resetField() {
  // new instances on purpose: a new prop identity makes reka re-sync its segments (discards partial typing)
  fieldValue.value = props.range
    ? { start: (committed.value.start ?? EMPTY()).copy(), end: (committed.value.end ?? EMPTY()).copy() }
    : (single.value ?? EMPTY()).copy()
  typed.value = false
  pending.value = null
}

function onFieldUpdate(value) {
  typed.value = true
  if (props.range) {
    const { start, end } = toRange(value)
    if (start && end) { fieldValue.value = { start, end }; pending.value = { start, end } } else pending.value = null
    return
  }
  const d = toCalendarDate(value)
  // incomplete (a segment was cleared): keep the prop untouched so reka keeps the partial segments
  if (d) { fieldValue.value = d; pending.value = d } else pending.value = null
}

const filledSegments = () => (fieldEl.value
  ? [...fieldEl.value.querySelectorAll('[data-segment]:not([data-segment="literal"])')].filter(el => !el.hasAttribute('data-placeholder')).length
  : 0)

function settleTyped() {
  if (!typed.value) return
  if (pending.value) {
    commit(pending.value)
    resetField()
  } else if (filledSegments() === 0) {
    commit(props.range ? { start: null, end: null } : null) // every segment emptied = clear
    resetField()
  } else {
    resetField() // partial date: discard
  }
}

function onFieldFocusOut(e) {
  const to = e.relatedTarget
  if (to && (fieldEl.value?.contains(to) || to.closest?.('.rdip-pop'))) return // moving inside the field / calendar
  settleTyped()
  touched.value = true
}

// UInputDate marks these segments invalid (red) as the user types
const fieldUnavailable = computed(() => (hasBlockRules.value || props.isDateUnavailable
  ? d => isBlocked(d) || !!props.isDateUnavailable?.(d)
  : undefined))

watch(() => (props.range ? committed.value : single.value), resetField)
watch(() => props.range, resetField)
resetField()

// ── commit / select / clear ───────────────────────────────────────────────
function commit(value) {
  typed.value = false
  pending.value = null
  const next = props.range ? { start: value?.start ?? null, end: value?.end ?? null } : (value ?? null)
  const unchanged = props.range
    ? same(committed.value.start, next.start) && same(committed.value.end, next.end)
    : same(single.value, next)
  if (unchanged) return
  const out = props.range
    ? { start: serialize(next.start), end: serialize(next.end) }
    : serialize(next)
  model.value = out
  emit('change', out)
}

const finish = () => { if (props.closeOnSelect) isOpen.value = false }

function onSelect(value) {
  if (!props.range) {
    const d = toCalendarDate(value) // null = the selected day was clicked again
    if (d) commit(d)
    finish()
    return
  }

  let { start, end } = toRange(value)
  if (start && end && start.compare(end) > 0) [start, end] = [end, start]
  draft.value = { start, end }
  selectionError.value = ''
  if (!(start && end)) return

  const n = spanDays(start, end)
  const tooShort = props.minDays && n < props.minDays
  const tooLong = props.maxDays && n > props.maxDays
  if (tooShort || tooLong) {
    selectionError.value = tooShort ? msg('minDays', { n: num(props.minDays) }) : msg('maxDays', { n: num(props.maxDays) })
    draft.value = { start, end: null } // keep the start, ask for another end
    return
  }
  commit({ start, end })
  finish()
}

function clearValue() {
  commit(props.range ? { start: null, end: null } : null)
  resetField()
  draft.value = { start: null, end: null }
  selectionError.value = ''
  touched.value = true
  isOpen.value = false
  emit('clear')
}

// ── shortcuts ─────────────────────────────────────────────────────────────
// evaluated lazily: the popover content only renders on the client, after open
const quickActions = computed(() => {
  if (!props.shortcuts) return []
  const now = today(getLocalTimeZone())
  const lastDays = n => ({ start: now.subtract({ days: n - 1 }), end: now })

  const items = Array.isArray(props.shortcuts)
    ? props.shortcuts.map((s, i) => ({
        key: s.key ?? `custom-${i}`,
        label: pick(s.label),
        value: typeof s.value === 'function' ? s.value(now) : s.value,
      }))
    : props.range
      ? [
          { key: 'today', label: msg('today'), value: { start: now, end: now } },
          { key: 'd7', label: msg('lastDays', { n: num(7) }), value: lastDays(7) },
          { key: 'd30', label: msg('lastDays', { n: num(30) }), value: lastDays(30) },
          { key: 'month', label: msg('thisMonth'), value: { start: now.set({ day: 1 }), end: endOfMonth(now) } },
        ]
      : [{ key: 'today', label: msg('today'), value: now }]

  return items.flatMap((item) => {
    const value = props.range ? toRange(item.value) : toCalendarDate(item.value)
    const ends = props.range ? [value.start, value.end] : [value]
    if (!ends.some(Boolean)) return []
    return [{ ...item, value, disabled: ends.some(d => d && isDisabled(d)) }]
  })
})

function applyQuick(item) {
  commit(item.value)
  selectionError.value = ''
  finish()
}

// ── display (formatDateDiff · rdate · formatNumber) ───────────────────────
const DEFAULT_FORMAT = { en: 'dd MMM yyyy', km: 'dd MMM yyyy', zh: 'yyyy年MM月dd日' }
const FULL_FORMAT = { en: 'dateFull', km: 'dateFull', zh: 'yyyy年MM月dd日 EEEE' }
const resolveFormat = f => (typeof f === 'string' ? f : (tBy(f) || f?.en))

function fmt(d, f = props.displayFormat ?? DEFAULT_FORMAT) {
  return d ? formatDateDiff(toJs(d), resolveFormat(f), { lang: lang.value }).value : ''
}

// declared after fmt/DEFAULT_FORMAT: watch() evaluates the getter immediately
watch(validation, message => emit('validate', { valid: !message, message }))

const footer = computed(() => {
  if (selectionError.value) return { state: 'error', text: selectionError.value }
  if (!props.range) {
    return single.value
      ? { state: 'ok', text: fmt(single.value, FULL_FORMAT) }
      : { state: 'idle', text: msg('noDate') }
  }
  const { start, end } = draft.value
  if (start && end) {
    const n = spanDays(start, end)
    return { state: 'ok', text: `${fmt(start)} – ${fmt(end)}`, days: daysLabel(n) }
  }
  return { state: 'idle', text: start ? msg('pickEnd') : msg('pickStart') }
})

// ── calendar wiring ───────────────────────────────────────────────────────
const popoverUi = { content: 'rdip-pop' }
const calendarModel = computed(() => (props.range
  ? { start: draft.value.start ?? undefined, end: draft.value.end ?? undefined }
  : single.value))

// ── public api ────────────────────────────────────────────────────────────
defineExpose({
  open: () => { open.value = true },
  close: () => { isOpen.value = false },
  clear: clearValue,
  focus: () => fieldEl.value?.querySelector('[data-segment]:not([data-segment="literal"])')?.focus(),
  validate: () => { touched.value = true; return !validation.value && !externalError.value },
  valid: computed(() => !validation.value && !externalError.value),
})
</script>

<template>
  <div
    class="rdip"
    :class="[
      `rdip--${size}`,
      {
        'rdip--range': range,
        'rdip--error': hasError,
        'rdip--disabled': disabled,
        'rdip--readonly': readonly,
        'rdip--filled': hasValue,
        'rdip--empty': !hasValue,
        'rdip--clearable': showClear,
      },
    ]"
  >
    <label v-if="labelText" :id="`${uid}-label`" class="rdip__label" :for="uid">
      {{ labelText }}
      <span v-if="required" class="rdip__required" aria-hidden="true">*</span>
    </label>

    <div
      ref="fieldEl"
      class="rdip__field"
      role="group"
      :aria-labelledby="labelText ? `${uid}-label` : undefined"
      :aria-describedby="messageId"
      @focusout="onFieldFocusOut"
      @keydown.enter="settleTyped"
      @keydown.alt.down.prevent="open = true"
    >
      <UInputDate
        :id="uid"
        :model-value="fieldValue"
        :range="range"
        :size="size"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :min-value="bounds.min"
        :max-value="bounds.max"
        :is-date-unavailable="fieldUnavailable"
        separator-icon="i-lucide-arrow-right"
        :ui="{ base: 'rdip__base', segment: 'rdip__segment', separatorIcon: 'rdip__sep', trailing: 'rdip__trailing' }"
        @update:model-value="onFieldUpdate"
      >
        <template #trailing>
          <span class="rdip__tools">
            <Transition name="rdip-fade">
              <button v-if="showClear" type="button" class="rdip__clear" :aria-label="msg('clear')" @click="clearValue">
                <UIcon name="i-lucide-x" />
              </button>
            </Transition>

            <RPopover
              v-model="open"
              use="nuxtui"
              mode="click"
              placement="bottom-end"
              class="rdip__dialog"
              :ui="popoverUi"
              :content="{ sideOffset: 10, collisionPadding: 8 }"
            >
              <template #trigger>
                <button
                  type="button"
                  class="rdip__cal-btn"
                  :class="{ 'rdip__cal-btn--active': hasValue }"
                  :disabled="disabled || readonly"
                  :aria-label="msg('openCalendar')"
                >
                  <UIcon :name="range ? 'i-lucide-calendar-range' : 'i-lucide-calendar'" />
                </button>
              </template>

              <div class="rdip__panel">
                <div v-if="quickActions.length || showClear" class="rdip__quick">
                  <button
                    v-for="item in quickActions"
                    :key="item.key"
                    type="button"
                    class="rdip__chip"
                    :disabled="item.disabled"
                    @click="applyQuick(item)"
                  >
                    {{ item.label }}
                  </button>
                  <button v-if="showClear" type="button" class="rdip__chip rdip__chip--danger" @click="clearValue">
                    <UIcon name="i-lucide-trash-2" />
                    {{ msg('clear') }}
                  </button>
                </div>

                <RCalendar
                  :model-value="calendarModel"
                  :range="range"
                  :number-of-months="months"
                  :min-value="bounds.min"
                  :max-value="bounds.max"
                  :week-starts-on="weekStartsOn"
                  :maximum-days="maxDays"
                  :is-date-disabled="hasBlockRules ? isBlocked : undefined"
                  :is-date-unavailable="isDateUnavailable"
                  :day-chip="dayChip"
                  :fixed-weeks="true"
                  v-bind="calendarProps"
                  :ui="calendarUi"
                  @select="onSelect"
                >
                  <template v-if="$slots.day" #day="slotProps">
                    <slot name="day" v-bind="slotProps" />
                  </template>
                </RCalendar>

                <div class="rdip__footer" :class="`rdip__footer--${footer.state}`">
                  <UIcon
                    :name="footer.state === 'ok' ? 'i-lucide-circle-check' : footer.state === 'error' ? 'i-lucide-circle-alert' : 'i-lucide-calendar'"
                    class="rdip__footer-icon"
                  />
                  <span class="rdip__footer-text">{{ footer.text }}</span>
                  <span v-if="footer.days" class="rdip__badge">{{ footer.days }}</span>
                  <slot name="footer" :value="model" :close="() => (isOpen = false)" />
                </div>
              </div>
            </RPopover>
          </span>
        </template>
      </UInputDate>

      <!-- empty state: hides the today's date the field must hold; fades out while a segment is focused -->
      <span v-if="!hasValue && !typed" class="rdip__ph">{{ placeholderText }}</span>
    </div>

    <p v-if="errorText" :id="messageId" class="rdip__message rdip__message--error" role="alert">
      <UIcon name="i-lucide-circle-alert" />
      {{ errorText }}
    </p>
    <p v-else-if="hintText" :id="messageId" class="rdip__message">{{ hintText }}</p>

    <template v-if="name">
      <input v-if="!range" type="hidden" :name="name" :value="single?.toString() ?? ''">
      <template v-else>
        <input type="hidden" :name="`${name}_start`" :value="committed.start?.toString() ?? ''">
        <input type="hidden" :name="`${name}_end`" :value="committed.end?.toString() ?? ''">
      </template>
    </template>
  </div>
</template>

<!--
  Not scoped on purpose: the popover is teleported. Namespaced `rdip*`; calendar styling lives in RCalendar.
  Every project token goes through `--rdip-*` with a hard-coded fallback, so a missing global never breaks it.
-->
<style lang="scss">
@mixin rdip-tokens {
  --rdip-accent: var(--c-accent, #ff8c42);
  --rdip-danger: var(--c-danger, #f87171);
  --rdip-success: var(--c-success, #22c55e);
  --rdip-text: var(--c-text, #1a1510);
  --rdip-muted: var(--c-muted, #8a7f72);
  --rdip-bg: var(--bg-content, #ffffff);
  --rdip-surface: var(--bg-wrapper, #ffffff);
  --rdip-subtle: var(--bg-tertiary, #f6f6f7);
  --rdip-hover: var(--bg-hover, #f2f2f3);
  --rdip-border: var(--border-input, #e4e4e7);
  --rdip-shadow: var(--glass-shadow, 0 12px 32px rgba(0, 0, 0, 0.14));
  --rdip-radius: 10px;
  --rdip-font: var(--font-400, system-ui, -apple-system, 'Segoe UI', sans-serif);

  --rdip-accent-soft: color-mix(in srgb, var(--rdip-accent) 14%, transparent);
  --rdip-accent-edge: color-mix(in srgb, var(--rdip-accent) 45%, var(--rdip-border));
  --rdip-danger-soft: color-mix(in srgb, var(--rdip-danger) 14%, transparent);
}

// ─────────────────────────────── field (UInputDate) ───────────────────────────────
.rdip {
  @include rdip-tokens;

  --rdip-tools: 40px; // space reserved for the calendar button
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  font-family: var(--rdip-font);

  &--xs { --rdip-h: 32px; --rdip-fs: 0.75rem;   --rdip-px: 10px; }
  &--sm { --rdip-h: 36px; --rdip-fs: 0.8125rem; --rdip-px: 12px; }
  &--md { --rdip-h: 40px; --rdip-fs: 0.875rem;  --rdip-px: 12px; }
  &--lg { --rdip-h: 46px; --rdip-fs: 0.9375rem; --rdip-px: 14px; }
  &--xl { --rdip-h: 54px; --rdip-fs: 1rem;      --rdip-px: 16px; }

  &--clearable { --rdip-tools: 66px; } // + clear button
  &--disabled .rdip__label { opacity: 0.6; }
  &--disabled .rdip__field { opacity: 0.5; pointer-events: none; }

  // box: Nuxt UI `ui.base`
  .rdip__base {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 2px;
    box-sizing: border-box;
    width: 100%;
    min-height: var(--rdip-h, 40px);
    padding-block: 0;
    padding-inline: var(--rdip-px, 12px) var(--rdip-tools);
    font-family: var(--rdip-font);
    font-size: var(--rdip-fs, 0.875rem);
    color: var(--rdip-text);
    background: var(--rdip-bg);
    border: 1px solid var(--rdip-border);
    border-radius: var(--rdip-radius);
    box-shadow: none;
    overflow: hidden;
    transition: border-color 0.18s, box-shadow 0.18s;

    &:hover { border-color: var(--rdip-accent-edge); }

    &:focus-within {
      border-color: var(--rdip-accent);
      box-shadow: 0 0 0 3px var(--rdip-accent-soft);
    }
  }

  &--error .rdip__base {
    border-color: var(--rdip-danger);

    &:focus-within { border-color: var(--rdip-danger); box-shadow: 0 0 0 3px var(--rdip-danger-soft); }
  }

  // segments: dd / mm / yyyy
  .rdip__segment {
    width: auto;
    min-width: 0;
    padding: 2px 3px;
    font-family: inherit;
    font-size: inherit;
    font-weight: 500;
    letter-spacing: normal;
    color: var(--rdip-text);
    border-radius: 6px;
    outline: none;

    &:focus { color: var(--rdip-accent); background: var(--rdip-accent-soft); }
    &[data-placeholder] { color: var(--rdip-muted); }
    &[data-invalid] { color: var(--rdip-danger); }
    &[data-segment='literal'] { padding-inline: 0; color: var(--rdip-muted); background: transparent; }
  }

  // today's date is hidden until the user actually edits something
  &--empty .rdip__segment:not(:focus) { color: var(--rdip-muted); }

  .rdip__sep { flex: none; margin-inline: 6px; font-size: 0.95em; color: var(--rdip-muted); }

  .rdip__trailing {
    inset-inline-end: 6px;
    padding: 0;
  }
}

.rdip__label {
  display: flex;
  gap: 3px;
  width: fit-content;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--rdip-text);
}

.rdip__required { color: var(--rdip-danger); }

.rdip__field { position: relative; width: 100%; }

.rdip__tools {
  display: flex;
  align-items: center;
  gap: 4px;

  > div { display: flex; } // RPopover wrapper
}

.rdip__cal-btn,
.rdip__clear {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  color: var(--rdip-muted);
  border: 0;
  cursor: pointer;
  transition: color 0.15s, background-color 0.15s;

  &:focus-visible { outline: 2px solid var(--rdip-accent); outline-offset: 1px; }
}

.rdip__cal-btn {
  width: 28px;
  height: 28px;
  font-size: 1rem;
  background: transparent;
  border-radius: 8px;

  &:hover:not(:disabled),
  &[data-state='open'],
  &--active { color: var(--rdip-accent); }

  &:hover:not(:disabled),
  &[data-state='open'] { background: var(--rdip-accent-soft); }

  &:disabled { opacity: 0.5; cursor: not-allowed; }
}

.rdip__clear {
  width: 20px !important;
  height: 20px !important;
  font-size: 0.75rem;
  background: var(--rdip-hover);
  border-radius: 50%;

  &:hover { color: var(--rdip-danger); background: var(--rdip-danger-soft); }
}

// empty-state placeholder: sits over the segments, leaves the buttons clickable
.rdip__ph {
  position: absolute;
  inset-block: 1px;
  inset-inline: 1px var(--rdip-tools);
  display: flex;
  align-items: center;
  padding-inline: var(--rdip-px, 12px);
  overflow: hidden;
  font-size: var(--rdip-fs, 0.875rem);
  font-weight: 400;
  letter-spacing: normal;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--rdip-muted);
  background: var(--rdip-bg);
  border-radius: calc(var(--rdip-radius) - 1px);
  pointer-events: none;
  transition: opacity 0.12s;
}

.rdip__field:has([data-segment]:focus) .rdip__ph { opacity: 0; }

.rdip__message {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--rdip-muted);

  &--error { color: var(--rdip-danger); }
}

.rdip-fade-enter-active,
.rdip-fade-leave-active { transition: opacity 0.15s; }
.rdip-fade-enter-from,
.rdip-fade-leave-to { opacity: 0; }

// ─────────── popover (teleported) · doubled class beats Nuxt UI utilities ───────────
.rdip-pop.rdip-pop {
  @include rdip-tokens;

  width: max-content;
  max-width: calc(100vw - 16px);
  max-height: calc(100dvh - 16px); // short phones: scroll instead of clipping
  padding: 0;
  overflow: auto;
  font-family: var(--rdip-font);
  color: var(--rdip-text);
  background: var(--rdip-surface);
  border: 1px solid var(--rdip-border);
  border-radius: calc(var(--rdip-radius) + 4px);
  box-shadow: var(--rdip-shadow);

  .rdip__dialog { padding: 0; background: transparent; border-radius: 0; }

  .rdip__quick {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 12px 14px 0;
  }

  .rdip__chip {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    font-family: var(--rdip-font);
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.4;
    color: var(--rdip-text);
    background: transparent;
    border: 1px solid var(--rdip-border);
    border-radius: 999px;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background-color 0.15s;

    &:hover:not(:disabled) {
      color: var(--rdip-accent);
      border-color: var(--rdip-accent);
      background: var(--rdip-accent-soft);
    }

    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rdip-accent-soft); }
    &:disabled { opacity: 0.4; cursor: not-allowed; }

    &--danger:hover:not(:disabled) {
      color: var(--rdip-danger);
      border-color: var(--rdip-danger);
      background: var(--rdip-danger-soft);
    }
  }

  .rdip__footer {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    box-sizing: border-box;
    padding: 8px 14px;
    font-size: 0.75rem;
    color: var(--rdip-muted);
    background: var(--rdip-subtle);
    border-top: 1px solid var(--rdip-border);

    &--ok .rdip__footer-icon { color: var(--rdip-success); }
    &--error { color: var(--rdip-danger); }
  }

  .rdip__footer-icon { flex: none; font-size: 1rem; }

  .rdip__footer-text {
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    letter-spacing: normal;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rdip__badge {
    flex: none;
    margin-inline-start: auto;
    padding: 2px 9px;
    font-weight: 600;
    letter-spacing: normal;
    color: var(--rdip-accent);
    background: var(--rdip-accent-soft);
    border-radius: 999px;
  }
}
</style>