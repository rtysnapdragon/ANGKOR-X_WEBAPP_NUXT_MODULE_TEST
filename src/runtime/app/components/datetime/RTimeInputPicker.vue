<script setup>
/**
 * RTimeInputPicker: single time (default) or time range (`range`).
 * Nuxt UI 4 <UInputTime> (type it) + RPopover(use="nuxtui") drum picker (scroll it).
 * Same structure, tokens and look as RDateInputPicker. Text/language via tBy, display via formatDateDiff.
 *
 * v-model        single: Time | 'HH:mm' | Date | null
 *                range : { start, end } of the same types (always emitted as { start, end }, nulls when empty)
 *                emitted type = `valueType` ('time' | 'string' = 'HH:mm')
 * v-model:open   popover state
 * Events         change(value) · clear · validate({ valid, message }) · focus · blur
 * Expose         open() close() clear() validate() focus() valid
 *
 * Typed input commits on blur / Enter. The drum popover edits a DRAFT: "Done" commits it,
 * Cancel / Escape / outside click discard it. Segment order and digits follow <UApp :locale>.
 */
import { computed, nextTick, onBeforeUnmount, shallowRef, toRaw, useId, useTemplateRef, watch } from 'vue'
import { Time } from '@internationalized/date'

defineOptions({ name: 'RTimeInputPicker' })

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
  autoOpen: { type: Boolean, default: false }, // open the drum popover when a segment gets focus
  // form
  name: { type: String, default: undefined }, // hidden input(s): `name` | `name_start` + `name_end` ('HH:mm')
  // appearance
  size: { type: String, default: 'md', validator: v => ['xs', 'sm', 'md', 'lg', 'xl'].includes(v) },
  hourCycle: { type: Number, default: 12, validator: v => v === 12 || v === 24 },
  granularity: { type: String, default: 'minute', validator: v => v === 'hour' || v === 'minute' },
  minuteStep: { type: Number, default: 1, validator: v => [1, 2, 5, 10, 15, 20, 30].includes(v) }, // drum only; typing stays free
  separatorIcon: { type: String, default: 'i-lucide-arrow-right' },
  ui: { type: Object, default: () => ({}) }, // extra Nuxt UI InputTime slot overrides
  // constraints
  minValue: { type: [Object, Date, String], default: undefined },
  maxValue: { type: [Object, Date, String], default: undefined },
  minDuration: { type: Number, default: undefined }, // range, minutes
  maxDuration: { type: Number, default: undefined }, // range, minutes
  allowOvernight: { type: Boolean, default: false }, // range: end earlier than start = next day
  isTimeDisabled: { type: Function, default: undefined }, // (Time) => boolean
  // shortcuts
  shortcuts: { type: [Boolean, Array], default: true }, // true = built-ins (single: Now) | [{ key?, label, value | () => value }]
  valueType: { type: String, default: 'time', validator: v => v === 'time' || v === 'string' },
})

const emit = defineEmits(['change', 'clear', 'validate', 'focus', 'blur'])
const model = defineModel({ default: null })
const isOpen = defineModel('open', { default: false })

// ── i18n (tBy) ────────────────────────────────────────────────────────────
const lang = computed(() => tBy({ en: 'en', km: 'km', zh: 'zh' }))
const num = n => (lang.value === 'km' ? toKhmerNumber(n) : lang.value === 'zh' ? toChineseNumber(n) : String(n))

const M = {
  placeholder: { en: 'Select a time', km: 'ជ្រើសរើសម៉ោង', zh: '选择时间' },
  placeholderRange: { en: 'Select a time range', km: 'ជ្រើសរើសចន្លោះម៉ោង', zh: '选择时间范围' },
  now: { en: 'Now', km: 'ឥឡូវនេះ', zh: '现在' },
  clear: { en: 'Clear', km: 'លុបចោល', zh: '清除' },
  openPicker: { en: 'Open time picker', km: 'បើកកម្មវិធីជ្រើសម៉ោង', zh: '打开时间选择器' },
  hour: { en: 'Hour', km: 'ម៉ោង', zh: '时' },
  minute: { en: 'Min', km: 'នាទី', zh: '分' },
  start: { en: 'Start', km: 'ចាប់ផ្ដើម', zh: '开始' },
  end: { en: 'End', km: 'បញ្ចប់', zh: '结束' },
  next: { en: 'Next', km: 'បន្ទាប់', zh: '下一步' },
  done: { en: 'Done', km: 'យល់ព្រម', zh: '完成' },
  cancel: { en: 'Cancel', km: 'បោះបង់', zh: '取消' },
  durHM: { en: '{h}h {m}m', km: '{h} ម៉ោង {m} នាទី', zh: '{h}小时{m}分钟' },
  durH: { en: '{h}h', km: '{h} ម៉ោង', zh: '{h}小时' },
  durM: { en: '{m}m', km: '{m} នាទី', zh: '{m}分钟' },
  required: { en: 'This field is required', km: 'សូមជ្រើសរើសម៉ោង', zh: '此项为必填' },
  incomplete: { en: 'Select both start and end times', km: 'សូមជ្រើសរើសម៉ោងចាប់ផ្ដើម និងបញ្ចប់', zh: '请选择开始和结束时间' },
  beforeMin: { en: 'Time must be {t} or later', km: 'ម៉ោងត្រូវចាប់ពី {t} ឡើងទៅ', zh: '时间不得早于 {t}' },
  afterMax: { en: 'Time must be {t} or earlier', km: 'ម៉ោងមិនត្រូវលើសពី {t}', zh: '时间不得晚于 {t}' },
  blocked: { en: 'This time is not available', km: 'ម៉ោងនេះមិនអាចជ្រើសរើសបានទេ', zh: '该时间不可选' },
  invalidRange: { en: 'End time must be after the start time', km: 'ម៉ោងបញ្ចប់ត្រូវនៅក្រោយម៉ោងចាប់ផ្ដើម', zh: '结束时间必须晚于开始时间' },
  minDuration: { en: 'Must be at least {d}', km: 'ត្រូវយ៉ាងតិច {d}', zh: '至少 {d}' },
  maxDuration: { en: 'Must be at most {d}', km: 'ត្រូវមិនលើស {d}', zh: '最多 {d}' },
}
const msg = (key, vars = {}) => tBy(M[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
const pick = v => (v && typeof v === 'object' ? (tBy(v) || v.en || '') : (v ?? ''))

const labelText = computed(() => pick(props.label))
const hintText = computed(() => pick(props.hint))
const placeholderText = computed(() => pick(props.placeholder) || msg(props.range ? 'placeholderRange' : 'placeholder'))

// ── time helpers ──────────────────────────────────────────────────────────
const pad = n => String(n).padStart(2, '0')
const mins = t => t.hour * 60 + t.minute
const hhmm = t => (t ? `${pad(t.hour)}:${pad(t.minute)}` : '')
const asDate = t => new Date(2000, 0, 1, t.hour, t.minute)
const is12 = computed(() => props.hourCycle === 12)
const step = computed(() => (props.granularity === 'hour' ? 60 : props.minuteStep))

// Parents often hold values in ref() → deep proxy: toRaw() first. Anything unparseable becomes null.
function toTime(value) {
  if (value == null || value === '') return null
  const raw = toRaw(value)
  if (raw instanceof Time) return raw
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : new Time(raw.getHours(), raw.getMinutes())
  if (typeof raw === 'object' && typeof raw.hour === 'number' && typeof raw.minute === 'number') return new Time(raw.hour, raw.minute)
  if (typeof raw === 'string') {
    const m = /^(\d{1,2}):(\d{2})/.exec(raw.trim())
    return m && +m[1] <= 23 && +m[2] <= 59 ? new Time(+m[1], +m[2]) : null
  }
  return null
}
const toRange = v => ({ start: toTime(v?.start), end: toTime(v?.end) })
const same = (a, b) => (a && b ? mins(a) === mins(b) : !a && !b)

function serialize(t) {
  if (!t) return null
  return props.valueType === 'string' ? hhmm(t) : t
}

function nowRounded() {
  const d = new Date()
  return new Time(d.getHours(), props.granularity === 'hour' ? 0 : Math.floor(d.getMinutes() / step.value) * step.value)
}

// ── display (formatDateDiff) ──────────────────────────────────────────────
const pattern = computed(() => {
  const hour = props.granularity === 'hour'
  return is12.value ? (hour ? 'hh a' : 'hh:mm a') : (hour ? 'HH:00' : 'HH:mm')
})
const fmtTime = t => (t ? formatDateDiff(asDate(t), pattern.value, { lang: lang.value, period: 'ampm' }).value : '')
const fmtClock = t => formatDateDiff(asDate(t), is12.value ? 'hh:mm' : 'HH:mm', { lang: lang.value }).value
const periodOf = hour => formatDateDiff(new Date(2000, 0, 1, hour), 'a', { lang: lang.value, period: 'ampm' }).value

const durationText = (total) => {
  const h = Math.floor(total / 60)
  const m = total % 60
  return h && m ? msg('durHM', { h: num(h), m: num(m) }) : h ? msg('durH', { h: num(h) }) : msg('durM', { m: num(m) })
}
const rangeMinutes = (s, e) => {
  const d = mins(e) - mins(s)
  return d < 0 && props.allowOvernight ? d + 1440 : d
}

// ── derived value state ───────────────────────────────────────────────────
const uid = useId()
const single = computed(() => (props.range ? null : toTime(model.value)))
const committed = computed(() => (props.range ? toRange(model.value) : { start: null, end: null }))
const hasValue = computed(() => (props.range ? !!(committed.value.start || committed.value.end) : !!single.value))
const showClear = computed(() => props.clearable && hasValue.value && !props.disabled && !props.readonly)

// ── constraints ───────────────────────────────────────────────────────────
const bounds = computed(() => {
  let min = toTime(props.minValue) ?? undefined
  let max = toTime(props.maxValue) ?? undefined
  if (min && max && mins(min) > mins(max)) {
    if (import.meta.dev) console.warn('[RTimeInputPicker] min-value is after max-value; swapped')
    ;[min, max] = [max, min]
  }
  return { min, max }
})
const hasConstraints = computed(() => !!(bounds.value.min || bounds.value.max || props.isTimeDisabled))
const isBlocked = t => !!props.isTimeDisabled?.(t)
const isDisabled = t => isBlocked(t)
  || (!!bounds.value.min && mins(t) < mins(bounds.value.min))
  || (!!bounds.value.max && mins(t) > mins(bounds.value.max))

// '' when fine, otherwise the (localised) reason. Used for the committed value AND the popover draft.
function problem(value) {
  const times = props.range ? [value?.start, value?.end] : [value]
  for (const t of times) {
    if (!t) continue
    if (bounds.value.min && mins(t) < mins(bounds.value.min)) return msg('beforeMin', { t: fmtTime(bounds.value.min) })
    if (bounds.value.max && mins(t) > mins(bounds.value.max)) return msg('afterMax', { t: fmtTime(bounds.value.max) })
    if (isBlocked(t)) return msg('blocked')
  }
  if (props.range && value?.start && value?.end) {
    const d = rangeMinutes(value.start, value.end)
    if (d <= 0) return msg('invalidRange')
    if (props.minDuration && d < props.minDuration) return msg('minDuration', { d: durationText(props.minDuration) })
    if (props.maxDuration && d > props.maxDuration) return msg('maxDuration', { d: durationText(props.maxDuration) })
  }
  return ''
}

// ── validation ────────────────────────────────────────────────────────────
const touched = shallowRef(false)
const validation = computed(() => {
  const { start, end } = props.range ? committed.value : { start: single.value, end: null }
  if (!(props.range ? start && end : start)) {
    if (props.required) return msg('required')
    return props.range && (start || end) ? msg('incomplete') : ''
  }
  return problem(props.range ? committed.value : single.value)
})
const externalError = computed(() => !!props.error)
const errorText = computed(() => (typeof props.error === 'string' && props.error) || (touched.value ? validation.value : ''))
const hasError = computed(() => externalError.value || (touched.value && !!validation.value))
const messageId = computed(() => (errorText.value || hintText.value ? `${uid}-msg` : undefined))
watch(validation, message => emit('validate', { valid: !message, message }))

// ── typed input (UInputTime) ──────────────────────────────────────────────
// The field must always receive a REAL time (never null/undefined: reka-ui time fields misbehave).
// While empty it is fed 00:00, hidden behind the placeholder overlay and never committed unless
// the user actually edits a segment.
const EMPTY = () => new Time(0, 0)
const fieldEl = useTemplateRef('fieldEl')
const fieldValue = shallowRef(null)
const typed = shallowRef(false)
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
  const t = toTime(value)
  // incomplete (a segment was cleared): keep the prop untouched so reka keeps the partial segments
  if (t) { fieldValue.value = t; pending.value = t } else pending.value = null
}

const SEGMENTS = '[data-segment]:not([data-segment="literal"]), [data-type]:not([data-type="literal"])'
const filledSegments = () => (fieldEl.value
  ? [...fieldEl.value.querySelectorAll(SEGMENTS)].filter(el => !el.hasAttribute('data-placeholder')).length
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
    resetField() // partial time: discard
  }
}

const insideWidget = (to) => !!to && (fieldEl.value?.contains(to) || to.closest?.('.rtip-pop'))

function onFieldFocusIn(e) {
  if (!insideWidget(e.relatedTarget)) emit('focus', e)
  if (props.autoOpen && !isOpen.value && e.target.closest?.(SEGMENTS)) open.value = true
}

function onFieldFocusOut(e) {
  if (insideWidget(e.relatedTarget)) return // moving inside the field / popover
  settleTyped()
  touched.value = true
  emit('blur', e)
}

watch(() => (props.range ? committed.value : single.value), resetField)
watch(() => props.range, resetField)
resetField()

// ── commit / clear ────────────────────────────────────────────────────────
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

function clearValue() {
  commit(props.range ? { start: null, end: null } : null)
  resetField()
  touched.value = true
  isOpen.value = false
  emit('clear')
}

// ── popover + draft ───────────────────────────────────────────────────────
const open = computed({
  get: () => isOpen.value,
  set: (v) => { isOpen.value = v && !props.disabled && !props.readonly },
})
const rangeStep = shallowRef('start')
const draft = shallowRef(null)

function initDraft() {
  const base = nowRounded()
  if (!props.range) {
    draft.value = single.value ?? base
    return
  }
  const start = committed.value.start ?? base
  const plusHour = new Time(Math.min(start.hour + 1, 23), start.minute)
  draft.value = { start, end: committed.value.end ?? (mins(plusHour) > mins(start) ? plusHour : start) }
}
initDraft()

watch(isOpen, (opened) => {
  if (opened) {
    initDraft()
    rangeStep.value = 'start'
  } else {
    touched.value = true
  }
})

const editing = computed(() => (props.range ? draft.value[rangeStep.value] : draft.value))
const draftProblem = computed(() => problem(draft.value))

function applyTime(t) {
  draft.value = props.range ? { ...draft.value, [rangeStep.value]: t } : t
}

function done() {
  if (props.range && rangeStep.value === 'start') {
    rangeStep.value = 'end'
    return
  }
  if (draftProblem.value) return
  commit(draft.value)
  isOpen.value = false
}

// ── drum columns ──────────────────────────────────────────────────────────
const ITEM_H = 44 // px: must equal --rtip-item in the SCSS
const to12 = h => (h === 0 ? 12 : h > 12 ? h - 12 : h)
const realHour = (h12, pm) => (h12 === 12 ? (pm ? 12 : 0) : (pm ? h12 + 12 : h12))
const minuteValues = computed(() => Array.from({ length: Math.ceil(60 / step.value) }, (_, i) => i * step.value))

const hourDisabled = h => hasConstraints.value && minuteValues.value.every(m => isDisabled(new Time(h, m)))

function pickHour(v) {
  const hour = is12.value ? realHour(v, editing.value.hour >= 12) : v
  applyTime(new Time(hour, props.granularity === 'hour' ? 0 : editing.value.minute))
}
const pickMinute = v => applyTime(new Time(editing.value.hour, v))
function pickPeriod(pm) {
  applyTime(new Time((editing.value.hour % 12) + (pm ? 12 : 0), editing.value.minute))
}

const columns = computed(() => {
  const t = editing.value
  const pm = t.hour >= 12
  const cols = [{
    key: 'h',
    label: msg('hour'),
    active: is12.value ? to12(t.hour) : t.hour,
    pick: pickHour,
    items: (is12.value ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i))
      .map(v => ({ value: v, text: num(pad(v)), disabled: hourDisabled(is12.value ? realHour(v, pm) : v) })),
  }]
  if (props.granularity !== 'hour') {
    cols.push({
      key: 'm',
      label: msg('minute'),
      active: t.minute,
      pick: pickMinute,
      items: minuteValues.value.map(v => ({ value: v, text: num(pad(v)), disabled: hasConstraints.value && isDisabled(new Time(t.hour, v)) })),
    })
  }
  if (is12.value) {
    cols.push({
      key: 'ap',
      label: '',
      active: pm ? 1 : 0,
      pick: v => pickPeriod(v === 1),
      items: [0, 1].map(v => ({ value: v, text: periodOf(v ? 12 : 0), disabled: false })),
    })
  }
  return cols
})

// ── drum scrolling ────────────────────────────────────────────────────────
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

function onDrumScroll(e, key) {
  if (Date.now() < (suppressUntil[key] ?? 0)) return
  const el = e.currentTarget
  clearTimeout(timers[key])
  timers[key] = setTimeout(() => {
    const col = columns.value.find(c => c.key === key)
    const item = col?.items[Math.round(el.scrollTop / ITEM_H)]
    if (item && !item.disabled && item.value !== col.active) col.pick(item.value)
  }, 120)
}

function onDrumKey(e, col) {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
  e.preventDefault()
  const dir = e.key === 'ArrowUp' ? -1 : 1
  const n = col.items.length
  let ix = targetIndex(col)
  for (let i = 0; i < n; i++) { // next enabled item, wrapping
    ix = (ix + dir + n) % n
    if (!col.items[ix].disabled) { col.pick(col.items[ix].value); return }
  }
}

watch(() => [editing.value.hour, editing.value.minute, rangeStep.value], () => {
  if (isOpen.value) nextTick(() => scrollDrums(false))
})
onBeforeUnmount(() => Object.values(timers).forEach(clearTimeout))

// ── shortcuts ─────────────────────────────────────────────────────────────
const quickActions = computed(() => {
  if (!props.shortcuts) return []
  const items = Array.isArray(props.shortcuts)
    ? props.shortcuts.map((s, i) => ({ key: s.key ?? `custom-${i}`, label: pick(s.label), value: typeof s.value === 'function' ? s.value() : s.value }))
    : props.range ? [] : [{ key: 'now', label: msg('now'), value: nowRounded() }]

  return items.flatMap((item) => {
    const value = props.range ? toRange(item.value) : toTime(item.value)
    if (props.range ? !(value.start && value.end) : !value) return []
    return [{ ...item, value, disabled: !!problem(value) }]
  })
})

function applyQuick(item) {
  commit(item.value)
  isOpen.value = false
}

// ── popover footer ────────────────────────────────────────────────────────
const live = computed(() => ({ clock: fmtClock(editing.value), period: is12.value ? periodOf(editing.value.hour) : '' }))
const tabTime = key => fmtTime(draft.value[key])
const footer = computed(() => {
  if (draftProblem.value) return { state: 'error', text: draftProblem.value }
  if (!props.range) return { state: 'ok', text: fmtTime(draft.value) }
  const { start, end } = draft.value
  return { state: 'ok', text: `${fmtTime(start)} – ${fmtTime(end)}`, badge: durationText(rangeMinutes(start, end)) }
})

// ── ui wiring ─────────────────────────────────────────────────────────────
const popoverUi = { content: 'rtip-pop' }
const fieldUi = computed(() => ({
  base: 'rtip__base',
  segment: 'rtip__segment',
  separatorIcon: 'rtip__sep',
  trailing: 'rtip__trailing',
  ...props.ui,
}))

// ── public api ────────────────────────────────────────────────────────────
defineExpose({
  open: () => { open.value = true },
  close: () => { isOpen.value = false },
  clear: clearValue,
  focus: () => fieldEl.value?.querySelector(SEGMENTS)?.focus(),
  validate: () => { touched.value = true; return !validation.value && !externalError.value },
  valid: computed(() => !validation.value && !externalError.value),
})
</script>

<template>
  <div
    class="rtip"
    :class="[
      `rtip--${size}`,
      {
        'rtip--range': range,
        'rtip--error': hasError,
        'rtip--disabled': disabled,
        'rtip--readonly': readonly,
        'rtip--filled': hasValue,
        'rtip--empty': !hasValue,
        'rtip--clearable': showClear,
      },
    ]"
  >
    <label v-if="labelText" :id="`${uid}-label`" class="rtip__label">
      {{ labelText }}
      <span v-if="required" class="rtip__required" aria-hidden="true">*</span>
    </label>

    <div
      ref="fieldEl"
      class="rtip__field"
      role="group"
      :aria-labelledby="labelText ? `${uid}-label` : undefined"
      :aria-describedby="messageId"
      @focusin="onFieldFocusIn"
      @focusout="onFieldFocusOut"
      @keydown.enter="settleTyped"
      @keydown.alt.down.prevent="open = true"
    >
      <UInputTime
        :model-value="fieldValue"
        :range="range"
        :hour-cycle="hourCycle"
        :granularity="granularity"
        :size="size"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :min-value="bounds.min"
        :max-value="bounds.max"
        :separator-icon="separatorIcon"
        :ui="fieldUi"
        @update:model-value="onFieldUpdate"
      >
        <template v-if="$slots.leading" #leading>
          <slot name="leading" />
        </template>

        <template #trailing>
          <span class="rtip__tools">
            <Transition name="rtip-fade">
              <button v-if="showClear" type="button" class="rtip__clear" :aria-label="msg('clear')" @click="clearValue">
                <UIcon name="i-lucide-x" />
              </button>
            </Transition>

            <RPopover
              v-model="open"
              use="nuxtui"
              mode="click"
              placement="bottom-end"
              class="rtip__dialog"
              :ui="popoverUi"
              :content="{ sideOffset: 10, collisionPadding: 8 }"
            >
              <template #trigger>
                <button
                  type="button"
                  class="rtip__trigger"
                  :class="{ 'rtip__trigger--active': hasValue }"
                  :disabled="disabled || readonly"
                  :aria-label="msg('openPicker')"
                >
                  <UIcon name="i-lucide-clock" />
                </button>
              </template>

              <div class="rtip__panel">
                <div class="rtip__head">
                  <div v-if="range" class="rtip__tabs" role="tablist">
                    <button
                      v-for="key in ['start', 'end']"
                      :key="key"
                      type="button"
                      role="tab"
                      class="rtip__tab"
                      :class="{ 'rtip__tab--active': rangeStep === key }"
                      :aria-selected="rangeStep === key"
                      @click="rangeStep = key"
                    >
                      <span>{{ msg(key) }}</span>
                      <strong>{{ tabTime(key) }}</strong>
                    </button>
                  </div>
                  <div v-else class="rtip__live">
                    <span class="rtip__live-time">{{ live.clock }}</span>
                    <span v-if="live.period" class="rtip__live-period">{{ live.period }}</span>
                  </div>
                </div>

                <div v-if="quickActions.length" class="rtip__quick">
                  <button
                    v-for="item in quickActions"
                    :key="item.key"
                    type="button"
                    class="rtip__chip"
                    :disabled="item.disabled"
                    @click="applyQuick(item)"
                  >
                    {{ item.label }}
                  </button>
                </div>

                <div class="rtip__labels" :style="{ '--rtip-cols': columns.length }">
                  <span v-for="col in columns" :key="col.key">{{ col.label }}</span>
                </div>

                <div class="rtip__drums" :style="{ '--rtip-cols': columns.length }" @vue:mounted="scrollDrums(true)">
                  <div class="rtip__selector" aria-hidden="true" />
                  <div
                    v-for="col in columns"
                    :key="col.key"
                    :ref="el => setDrum(col.key, el)"
                    class="rtip__drum"
                    tabindex="0"
                    role="listbox"
                    :aria-label="col.label || undefined"
                    @keydown="onDrumKey($event, col)"
                    @scroll.passive="onDrumScroll($event, col.key)"
                  >
                    <div class="rtip__pad" />
                    <div
                      v-for="item in col.items"
                      :key="item.value"
                      class="rtip__item"
                      :class="{ 'rtip__item--active': item.value === col.active, 'rtip__item--disabled': item.disabled }"
                      role="option"
                      :aria-selected="item.value === col.active"
                      :aria-disabled="item.disabled || undefined"
                      @click="!item.disabled && col.pick(item.value)"
                    >
                      {{ item.text }}
                    </div>
                    <div class="rtip__pad" />
                  </div>
                </div>

                <div class="rtip__footer" :class="`rtip__footer--${footer.state}`">
                  <UIcon :name="footer.state === 'error' ? 'i-lucide-circle-alert' : 'i-lucide-circle-check'" class="rtip__footer-icon" />
                  <span class="rtip__footer-text">{{ footer.text }}</span>
                  <span v-if="footer.badge" class="rtip__badge">{{ footer.badge }}</span>
                </div>

                <div class="rtip__actions">
                  <slot name="footer" :value="model" :close="() => (isOpen = false)" />
                  <button type="button" class="rtip__btn rtip__btn--ghost" @click="isOpen = false">{{ msg('cancel') }}</button>
                  <button
                    type="button"
                    class="rtip__btn rtip__btn--solid"
                    :disabled="!(range && rangeStep === 'start') && !!draftProblem"
                    @click="done"
                  >
                    <UIcon :name="range && rangeStep === 'start' ? 'i-lucide-arrow-right' : 'i-lucide-check'" />
                    {{ msg(range && rangeStep === 'start' ? 'next' : 'done') }}
                  </button>
                </div>
              </div>
            </RPopover>
          </span>
        </template>
      </UInputTime>

      <!-- empty state: hides the 00:00 the field must hold; fades out while a segment is focused -->
      <span v-if="!hasValue && !typed" class="rtip__ph">{{ placeholderText }}</span>
    </div>

    <p v-if="errorText" :id="messageId" class="rtip__message rtip__message--error" role="alert">
      <UIcon name="i-lucide-circle-alert" />
      {{ errorText }}
    </p>
    <p v-else-if="hintText" :id="messageId" class="rtip__message">{{ hintText }}</p>

    <template v-if="name">
      <input v-if="!range" type="hidden" :name="name" :value="hhmm(single)">
      <template v-else>
        <input type="hidden" :name="`${name}_start`" :value="hhmm(committed.start)">
        <input type="hidden" :name="`${name}_end`" :value="hhmm(committed.end)">
      </template>
    </template>
  </div>
</template>

<!--
  Not scoped on purpose: the popover is teleported. Namespaced `rtip*`.
  Every project token goes through `--rtip-*` with a hard-coded fallback, so a missing global never breaks it.
  Same tokens and look as RDateInputPicker.
-->
<style lang="scss">
@mixin rtip-tokens {
  --rtip-accent: var(--c-accent, #ff8c42);
  --rtip-danger: var(--c-danger, #f87171);
  --rtip-success: var(--c-success, #22c55e);
  --rtip-text: var(--c-text, #1a1510);
  --rtip-muted: var(--c-muted, #8a7f72);
  --rtip-bg: var(--bg-content, #ffffff);
  --rtip-surface: var(--bg-wrapper, #ffffff);
  --rtip-subtle: var(--bg-tertiary, #f6f6f7);
  --rtip-hover: var(--bg-hover, #f2f2f3);
  --rtip-border: var(--border-input, #e4e4e7);
  --rtip-shadow: var(--glass-shadow, 0 12px 32px rgba(0, 0, 0, 0.14));
  --rtip-radius: 10px;
  --rtip-font: var(--font-400, system-ui, -apple-system, 'Segoe UI', sans-serif);

  --rtip-accent-soft: color-mix(in srgb, var(--rtip-accent) 14%, transparent);
  --rtip-accent-edge: color-mix(in srgb, var(--rtip-accent) 45%, var(--rtip-border));
  --rtip-danger-soft: color-mix(in srgb, var(--rtip-danger) 14%, transparent);
}

// ─────────────────────────────── field (UInputTime) ───────────────────────────────
.rtip {
  @include rtip-tokens;

  --rtip-tools: 40px; // space reserved for the clock button
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  font-family: var(--rtip-font);

  &--xs { --rtip-h: 32px; --rtip-fs: 0.75rem;   --rtip-px: 10px; }
  &--sm { --rtip-h: 36px; --rtip-fs: 0.8125rem; --rtip-px: 12px; }
  &--md { --rtip-h: 40px; --rtip-fs: 0.875rem;  --rtip-px: 12px; }
  &--lg { --rtip-h: 46px; --rtip-fs: 0.9375rem; --rtip-px: 14px; }
  &--xl { --rtip-h: 54px; --rtip-fs: 1rem;      --rtip-px: 16px; }

  &--clearable { --rtip-tools: 66px; } // + clear button
  &--disabled .rtip__label { opacity: 0.6; }
  &--disabled .rtip__field { opacity: 0.5; pointer-events: none; }

  // box: Nuxt UI `ui.base`
  .rtip__base {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 2px;
    box-sizing: border-box;
    width: 100%;
    min-height: var(--rtip-h, 40px);
    padding-block: 0;
    padding-inline: var(--rtip-px, 12px) var(--rtip-tools);
    font-family: var(--rtip-font);
    font-size: var(--rtip-fs, 0.875rem);
    color: var(--rtip-text);
    background: var(--rtip-bg);
    border: 1px solid var(--rtip-border);
    border-radius: var(--rtip-radius);
    box-shadow: none;
    overflow: hidden;
    transition: border-color 0.18s, box-shadow 0.18s;

    &:hover { border-color: var(--rtip-accent-edge); }

    &:focus-within {
      border-color: var(--rtip-accent);
      box-shadow: 0 0 0 3px var(--rtip-accent-soft);
    }
  }

  &--error .rtip__base {
    border-color: var(--rtip-danger);

    &:focus-within { border-color: var(--rtip-danger); box-shadow: 0 0 0 3px var(--rtip-danger-soft); }
  }

  // segments: hh / mm / AM-PM
  .rtip__segment {
    width: auto;
    min-width: 0;
    padding: 2px 3px;
    font-family: inherit;
    font-size: inherit;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    letter-spacing: normal;
    color: var(--rtip-text);
    border-radius: 6px;
    outline: none;

    &:focus { color: var(--rtip-accent); background: var(--rtip-accent-soft); }
    &[data-placeholder] { color: var(--rtip-muted); }
    &[data-invalid] { color: var(--rtip-danger); }
    &[data-segment='literal'],
    &[data-type='literal'] { padding-inline: 0; color: var(--rtip-muted); background: transparent; }
  }

  // 00:00 is hidden until the user actually edits something
  &--empty .rtip__segment:not(:focus) { color: var(--rtip-muted); }

  .rtip__sep { flex: none; margin-inline: 6px; font-size: 0.95em; color: var(--rtip-muted); }

  .rtip__trailing { inset-inline-end: 6px; padding: 0; }
}

.rtip__label {
  display: flex;
  gap: 3px;
  width: fit-content;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--rtip-text);
}

.rtip__required { color: var(--rtip-danger); }

.rtip__field { position: relative; width: 100%; }

.rtip__tools {
  display: flex;
  align-items: center;
  gap: 4px;

  > div { display: flex; } // RPopover wrapper
}

.rtip__trigger,
.rtip__clear {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  color: var(--rtip-muted);
  border: 0;
  cursor: pointer;
  transition: color 0.15s, background-color 0.15s;

  &:focus-visible { outline: 2px solid var(--rtip-accent); outline-offset: 1px; }
}

.rtip__trigger {
  width: 28px;
  height: 28px;
  font-size: 1rem;
  background: transparent;
  border-radius: 8px;

  &:hover:not(:disabled),
  &[data-state='open'],
  &--active { color: var(--rtip-accent); }

  &:hover:not(:disabled),
  &[data-state='open'] { background: var(--rtip-accent-soft); }

  &:disabled { opacity: 0.5; cursor: not-allowed; }
}

.rtip__clear {
  width: 20px;
  height: 20px;
  font-size: 0.75rem;
  background: var(--rtip-hover);
  border-radius: 50%;

  &:hover { color: var(--rtip-danger); background: var(--rtip-danger-soft); }
}

// empty-state placeholder: sits over the segments, leaves the buttons clickable
.rtip__ph {
  position: absolute;
  inset-block: 1px;
  inset-inline: 1px var(--rtip-tools);
  display: flex;
  align-items: center;
  padding-inline: var(--rtip-px, 12px);
  overflow: hidden;
  font-size: var(--rtip-fs, 0.875rem);
  font-weight: 400;
  letter-spacing: normal;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--rtip-muted);
  background: var(--rtip-bg);
  border-radius: calc(var(--rtip-radius) - 1px);
  pointer-events: none;
  transition: opacity 0.12s;
}

.rtip__field:has([data-segment]:focus, [data-type]:focus) .rtip__ph { opacity: 0; }

.rtip__message {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--rtip-muted);

  &--error { color: var(--rtip-danger); }
}

.rtip-fade-enter-active,
.rtip-fade-leave-active { transition: opacity 0.15s; }
.rtip-fade-enter-from,
.rtip-fade-leave-to { opacity: 0; }

// ─────────── popover (teleported) · doubled class beats Nuxt UI utilities ───────────
.rtip-pop.rtip-pop {
  @include rtip-tokens;

  --rtip-item: 44px; // keep equal to ITEM_H in the script
  --rtip-visible: 3;

  width: max-content;
  min-width: 232px;
  max-width: calc(100vw - 16px);
  max-height: calc(100dvh - 16px);
  padding: 0;
  overflow: auto;
  font-family: var(--rtip-font);
  color: var(--rtip-text);
  background: var(--rtip-surface);
  border: 1px solid var(--rtip-border);
  border-radius: calc(var(--rtip-radius) + 4px);
  box-shadow: var(--rtip-shadow);

  .rtip__dialog { padding: 0; background: transparent; border-radius: 0; }

  // header: live time (single) | start/end tabs (range)
  .rtip__head { padding: 12px 14px 4px; }

  .rtip__live { display: flex; align-items: baseline; gap: 8px; }

  .rtip__live-time {
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;
    color: var(--rtip-accent);
  }

  .rtip__live-period { font-size: 0.8125rem; font-weight: 600; color: var(--rtip-muted); }

  .rtip__tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

  .rtip__tab {
    appearance: none;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 6px 10px;
    font-family: var(--rtip-font);
    color: var(--rtip-muted);
    background: transparent;
    border: 1px solid var(--rtip-border);
    border-radius: var(--rtip-radius);
    cursor: pointer;
    transition: border-color 0.15s, background-color 0.15s, color 0.15s;

    span { font-size: 0.6875rem; font-weight: 500; letter-spacing: normal; }
    strong { font-size: 0.875rem; font-weight: 600; letter-spacing: normal; font-variant-numeric: tabular-nums; color: var(--rtip-text); }

    &:hover { border-color: var(--rtip-accent-edge); }
    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rtip-accent-soft); }

    &--active {
      border-color: var(--rtip-accent);
      background: var(--rtip-accent-soft);

      span { color: var(--rtip-accent); }
    }
  }

  // quick actions
  .rtip__quick { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 14px 0; }

  .rtip__chip {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    font-family: var(--rtip-font);
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.4;
    color: var(--rtip-text);
    background: transparent;
    border: 1px solid var(--rtip-border);
    border-radius: 999px;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background-color 0.15s;

    &:hover:not(:disabled) { color: var(--rtip-accent); border-color: var(--rtip-accent); background: var(--rtip-accent-soft); }
    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rtip-accent-soft); }
    &:disabled { opacity: 0.4; cursor: not-allowed; }
  }

  // drums
  .rtip__labels {
    display: grid;
    grid-template-columns: repeat(var(--rtip-cols, 2), 1fr);
    padding: 8px 14px 0;
    font-size: 0.6875rem;
    font-weight: 500;
    letter-spacing: normal;
    text-align: center;
    color: var(--rtip-muted);
    min-height: 1.4em;
  }

  .rtip__drums {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--rtip-cols, 2), 1fr);
    padding: 0 14px;
    height: calc(var(--rtip-item) * var(--rtip-visible));
  }

  .rtip__selector {
    position: absolute;
    inset-inline: 10px;
    top: 50%;
    height: var(--rtip-item);
    background: var(--rtip-accent-soft);
    border: 1px solid var(--rtip-accent-edge);
    border-radius: var(--rtip-radius);
    transform: translateY(-50%);
    pointer-events: none;
  }

  .rtip__drum {
    position: relative;
    z-index: 1;
    height: calc(var(--rtip-item) * var(--rtip-visible));
    overflow-y: scroll;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
    outline: none;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 33%, #000 67%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 33%, #000 67%, transparent 100%);

    &::-webkit-scrollbar { display: none; }
    &:focus-visible .rtip__item--active { text-decoration: underline; text-underline-offset: 4px; }
  }

  .rtip__pad { height: var(--rtip-item); scroll-snap-align: start; }

  .rtip__item {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--rtip-item);
    font-size: 0.9375rem;
    font-weight: 500;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;
    color: var(--rtip-muted);
    border-radius: var(--rtip-radius);
    cursor: pointer;
    user-select: none;
    scroll-snap-align: start;
    transition: color 0.15s, background-color 0.15s;

    &:hover:not(.rtip__item--active, .rtip__item--disabled) { color: var(--rtip-text); background: var(--rtip-hover); }
    &--active { font-size: 1.0625rem; font-weight: 700; color: var(--rtip-accent); }
    &--disabled { opacity: 0.3; cursor: not-allowed; }
  }

  // footer (same bar as RDateInputPicker) + actions
  .rtip__footer {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    box-sizing: border-box;
    padding: 8px 14px;
    font-size: 0.75rem;
    color: var(--rtip-muted);
    background: var(--rtip-subtle);
    border-top: 1px solid var(--rtip-border);

    &--ok .rtip__footer-icon { color: var(--rtip-success); }
    &--error { color: var(--rtip-danger); }
  }

  .rtip__footer-icon { flex: none; font-size: 1rem; }

  .rtip__footer-text {
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    letter-spacing: normal;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rtip__badge {
    flex: none;
    margin-inline-start: auto;
    padding: 2px 9px;
    font-weight: 600;
    letter-spacing: normal;
    color: var(--rtip-accent);
    background: var(--rtip-accent-soft);
    border-radius: 999px;
  }

  .rtip__actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 10px 14px;
    background: var(--rtip-subtle);
    border-top: 1px solid var(--rtip-border);
  }

  .rtip__btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 14px;
    font-family: var(--rtip-font);
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: normal;
    border-radius: var(--rtip-radius);
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background-color 0.15s;

    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rtip-accent-soft); }
    &:disabled { opacity: 0.5; cursor: not-allowed; }

    &--ghost {
      color: var(--rtip-muted);
      background: transparent;
      border: 1px solid var(--rtip-border);

      &:hover:not(:disabled) { color: var(--rtip-accent); border-color: var(--rtip-accent); }
    }

    &--solid {
      color: #fff;
      background: var(--rtip-accent);
      border: 1px solid var(--rtip-accent);

      &:hover:not(:disabled) { filter: brightness(1.06); }
    }
  }
}
</style>