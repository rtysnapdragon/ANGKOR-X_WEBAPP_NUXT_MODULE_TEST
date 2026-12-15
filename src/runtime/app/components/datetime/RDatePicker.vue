<script setup>
/**
 * RDatePicker: single date (default) or date range (`range`), plus time modes like RDatePicker_v1.
 * Nuxt UI 4 · RPopover(use="nuxtui") · RCalendar · RTimeDrums · formatDateDiff / rdate / formatNumber · tBy
 * A field-style button that opens the popover (no typing). Need typing? Use RDateInputPicker.
 *
 * mode          'date' (default) | 'dateTime' | 'time'
 *                 dateTime  calendar + hour/minute drums; the model carries the time too
 *                           (CalendarDateTime | Date | 'yyyy-MM-ddTHH:mm'). Every change commits live, "Done" closes.
 *                 time      drums only; model = Time | 'HH:mm' | Date
 *               `range` only applies to mode="date" (like v1, where is-range was date-only).
 * is24hr        24-hour clock for dateTime / time (default 12-hour with AM/PM)
 * minuteStep    drum minute step for dateTime / time
 *
 * v-model        single: CalendarDate | Date | 'yyyy-MM-dd' | ms | null
 *                range : { start, end } of the same types (always emitted as { start, end }, nulls when empty)
 *                emitted type = `valueType` ('calendar' | 'iso' | 'date')
 * v-model:open   popover state
 * Events         change(value) · clear · validate({ valid, message })
 * Expose         open() close() clear() validate() focus() valid
 */
import { computed, onBeforeUnmount, onMounted, shallowRef, toRaw, useId, useTemplateRef, watch } from 'vue'
import { CalendarDate, CalendarDateTime, Time, endOfMonth, getLocalTimeZone, parseDate, today } from '@internationalized/date'

defineOptions({ name: 'RDatePicker' })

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
  // time (RDatePicker_v1 parity)
  mode: { type: String, default: 'date', validator: v => ['date', 'dateTime', 'time'].includes(v) },
  is24hr: { type: Boolean, default: false },
  minuteStep: { type: Number, default: 1, validator: v => [1, 2, 5, 10, 15, 20, 30].includes(v) },
})

const emit = defineEmits(['change', 'clear', 'validate'])
const model = defineModel({ default: null })
const isOpen = defineModel('open', { default: false })

// ── mode ──────────────────────────────────────────────────────────────────
const isTimeMode = computed(() => props.mode === 'time') // drums only
const isDT = computed(() => props.mode === 'dateTime') // calendar + drums
const isRange = computed(() => props.range && props.mode === 'date')
if (import.meta.dev && props.range && props.mode !== 'date') {
  console.warn(`[RDatePicker] \`range\` only applies to mode="date"; ignored for mode="${props.mode}"`)
}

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
  noDate: { en: 'No date selected', km: 'មិនទាន់ជ្រើស', zh: '未选择日期' },
  noTime: { en: 'No time selected', km: 'មិនទាន់ជ្រើសម៉ោង', zh: '未选择时间' },
  placeholderTime: { en: 'Select a time', km: 'ជ្រើសរើសម៉ោង', zh: '选择时间' },
  placeholderDT: { en: 'Select date and time', km: 'ជ្រើសរើសកាលបរិច្ឆេទ និងម៉ោង', zh: '选择日期和时间' },
  now: { en: 'Now', km: 'ឥឡូវនេះ', zh: '现在' },
  time: { en: 'Time', km: 'ម៉ោង', zh: '时间' },
  done: { en: 'Done', km: 'យល់ព្រម', zh: '完成' },
  requiredTime: { en: 'This field is required', km: 'សូមជ្រើសរើសម៉ោង', zh: '此项为必填' },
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
const placeholderText = computed(() => pick(props.placeholder)
  || msg(isRange.value ? 'placeholderRange' : isTimeMode.value ? 'placeholderTime' : isDT.value ? 'placeholderDT' : 'placeholder'))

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

// time part of Time | CalendarDateTime | Date | ms | 'HH:mm' | 'yyyy-MM-ddTHH:mm'; null when there is none
function toTimePart(value) {
  if (value == null || value === '') return null
  const raw = toRaw(value)
  if (raw instanceof Date || typeof raw === 'number') {
    const d = new Date(raw)
    return Number.isNaN(d.getTime()) ? null : new Time(d.getHours(), d.getMinutes())
  }
  if (typeof raw === 'object' && typeof raw.hour === 'number') return new Time(raw.hour, raw.minute ?? 0)
  if (typeof raw === 'string') {
    const m = /(?:^|[T ])(\d{1,2}):(\d{2})/.exec(raw.trim())
    return m && +m[1] <= 23 && +m[2] <= 59 ? new Time(+m[1], +m[2]) : null
  }
  return null
}
const ZERO = () => new Time(0, 0)
const pad2 = n => String(n).padStart(2, '0')
const hhmm = t => (t ? `${pad2(t.hour)}:${pad2(t.minute)}` : '')
const sameTime = (a, b) => (a && b ? a.hour === b.hour && a.minute === b.minute : !a && !b)
const step = computed(() => props.minuteStep)

function nowRounded() {
  const d = new Date()
  return new Time(d.getHours(), Math.floor(d.getMinutes() / step.value) * step.value)
}

const toRange = v => ({ start: toCalendarDate(v?.start), end: toCalendarDate(v?.end) })
const toJs = d => new Date(d.year, d.month - 1, d.day)
const same = (a, b) => (a && b ? a.compare(b) === 0 : !a && !b)
const spanDays = (s, e) => rdate(toJs(e)).diff(toJs(s)).calendarDays + 1 // inclusive

// time-only value: Time (default) | 'HH:mm' (iso) | Date of today at that time (date, like v1)
function serializeTime(t) {
  if (!t) return null
  if (props.valueType === 'iso') return hhmm(t)
  if (props.valueType === 'date') { const d = new Date(); d.setHours(t.hour, t.minute, 0, 0); return d }
  return t
}

function serialize(d, t) {
  if (!d) return null
  if (isDT.value) {
    const time = t ?? ZERO()
    if (props.valueType === 'iso') return `${d.toString()}T${hhmm(time)}`
    if (props.valueType === 'date') return new Date(d.year, d.month - 1, d.day, time.hour, time.minute)
    return new CalendarDateTime(d.year, d.month, d.day, time.hour, time.minute)
  }
  if (props.valueType === 'iso') return d.toString()
  if (props.valueType === 'date') return toJs(d)
  return d
}

// ── derived value state ───────────────────────────────────────────────────
const uid = props.id || useId()
const single = computed(() => (isRange.value || isTimeMode.value ? null : toCalendarDate(model.value)))
const singleTime = computed(() => (isDT.value || isTimeMode.value ? toTimePart(model.value) : null))
const timeValue = computed(() => singleTime.value ?? ZERO()) // what the drums show
const hiddenSingle = computed(() => (isTimeMode.value
  ? hhmm(singleTime.value)
  : single.value ? (isDT.value ? `${single.value}T${hhmm(timeValue.value)}` : single.value.toString()) : ''))
const committed = computed(() => (isRange.value ? toRange(model.value) : { start: null, end: null }))
const hasValue = computed(() => (isRange.value ? !!(committed.value.start || committed.value.end) : isTimeMode.value ? !!singleTime.value : !!single.value))
const showClear = computed(() => props.clearable && hasValue.value && !props.disabled && !props.readonly)

// ── constraints ───────────────────────────────────────────────────────────
const bounds = computed(() => {
  let min = toCalendarDate(props.minValue) ?? undefined
  let max = toCalendarDate(props.maxValue) ?? undefined
  if (min && max && min.compare(max) > 0) {
    if (import.meta.dev) console.warn('[RDatePicker] min-value is after max-value; swapped')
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
  if (isTimeMode.value) return !singleTime.value && props.required ? msg('requiredTime') : ''
  const { start, end } = isRange.value ? committed.value : { start: single.value, end: null }
  const complete = isRange.value ? !!(start && end) : !!start

  if (!complete) {
    if (props.required) return msg('required')
    return isRange.value && start ? msg('pickEnd') : ''
  }
  for (const d of [start, end]) {
    if (!d) continue
    if (bounds.value.min && d.compare(bounds.value.min) < 0) return msg('beforeMin', { d: fmt(bounds.value.min) })
    if (bounds.value.max && d.compare(bounds.value.max) > 0) return msg('afterMax', { d: fmt(bounds.value.max) })
    if (isBlocked(d)) return msg('blocked')
  }
  if (isRange.value) {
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
    if (isRange.value) draft.value = { ...committed.value }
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
const months = computed(() => (compact.value ? 1 : (props.numberOfMonths ?? (isRange.value ? 2 : 1))))

// ── commit / select / clear ───────────────────────────────────────────────
function commit(value, time = null) {
  if (isTimeMode.value) { // time only: the time is the value
    const t = time ?? null
    if (sameTime(singleTime.value, t)) return
    const out = serializeTime(t)
    model.value = out
    emit('change', out)
    return
  }
  const next = isRange.value ? { start: value?.start ?? null, end: value?.end ?? null } : (value ?? null)
  const nextTime = isDT.value && next ? (time ?? singleTime.value ?? ZERO()) : null
  const unchanged = isRange.value
    ? same(committed.value.start, next.start) && same(committed.value.end, next.end)
    : same(single.value, next) && (!isDT.value || sameTime(singleTime.value, nextTime))
  if (unchanged) return
  const out = isRange.value
    ? { start: serialize(next.start), end: serialize(next.end) }
    : serialize(next, nextTime)
  model.value = out
  emit('change', out)
}

const finish = () => { if (props.closeOnSelect) isOpen.value = false }

function onSelect(value) {
  if (!isRange.value) {
    const d = toCalendarDate(value) // null = the selected day was clicked again
    if (d) commit(d) // dateTime keeps the current time
    if (!isDT.value) finish() // dateTime stays open: the drums follow, "Done" closes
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

// drums commit live. dateTime edits the time of the selected day (today when none is selected yet)
const onTimePick = t => (isTimeMode.value ? commit(null, t) : commit(single.value ?? today(getLocalTimeZone()), t))

function clearValue() {
  commit(isRange.value ? { start: null, end: null } : null)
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
  if (isTimeMode.value) { // time only: "Now" (or custom times)
    const items = Array.isArray(props.shortcuts)
      ? props.shortcuts.map((s, i) => ({ key: s.key ?? `custom-${i}`, label: pick(s.label), value: toTimePart(typeof s.value === 'function' ? s.value() : s.value) }))
      : [{ key: 'now', label: msg('now'), value: nowRounded() }]
    return items.filter(i => i.value).map(i => ({ ...i, disabled: false }))
  }
  const now = today(getLocalTimeZone())
  const lastDays = n => ({ start: now.subtract({ days: n - 1 }), end: now })

  const items = Array.isArray(props.shortcuts)
    ? props.shortcuts.map((s, i) => ({
        key: s.key ?? `custom-${i}`,
        label: pick(s.label),
        value: typeof s.value === 'function' ? s.value(now) : s.value,
      }))
    : isRange.value
      ? [
          { key: 'today', label: msg('today'), value: { start: now, end: now } },
          { key: 'd7', label: msg('lastDays', { n: num(7) }), value: lastDays(7) },
          { key: 'd30', label: msg('lastDays', { n: num(30) }), value: lastDays(30) },
          { key: 'month', label: msg('thisMonth'), value: { start: now.set({ day: 1 }), end: endOfMonth(now) } },
        ]
      : [{ key: 'today', label: msg('today'), value: now }]

  return items.flatMap((item) => {
    const value = isRange.value ? toRange(item.value) : toCalendarDate(item.value)
    const ends = isRange.value ? [value.start, value.end] : [value]
    if (!ends.some(Boolean)) return []
    return [{ ...item, value, disabled: ends.some(d => d && isDisabled(d)) }]
  })
})

function applyQuick(item) {
  if (isTimeMode.value) commit(null, item.value)
  else commit(item.value)
  selectionError.value = ''
  if (!isDT.value) finish() // dateTime stays open for the drums
}

// ── display (formatDateDiff · rdate · formatNumber) ───────────────────────
const DEFAULT_FORMAT = { en: 'dd MMM yyyy', km: 'dd MMM yyyy', zh: 'yyyy年MM月dd日' }
const FULL_FORMAT = { en: 'dateFull', km: 'dateFull', zh: 'yyyy年MM月dd日 EEEE' }
const resolveFormat = f => (typeof f === 'string' ? f : (tBy(f) || f?.en))

const timePattern = computed(() => (props.is24hr ? 'HH:mm' : 'hh:mm a'))
const asDate = t => new Date(2000, 0, 1, t.hour, t.minute)
const fmtTime = t => (t ? formatDateDiff(asDate(t), timePattern.value, { lang: lang.value, period: 'ampm' }).value : '')
const fmtClock = t => formatDateDiff(asDate(t), props.is24hr ? 'HH:mm' : 'hh:mm', { lang: lang.value }).value
const periodOf = hour => formatDateDiff(new Date(2000, 0, 1, hour), 'a', { lang: lang.value, period: 'ampm' }).value

// with `t` (dateTime) the time is appended separately: rdate keys cannot be concatenated with a pattern
function fmt(d, f = props.displayFormat ?? DEFAULT_FORMAT, t = null) {
  if (!d) return ''
  const js = t ? new Date(d.year, d.month - 1, d.day, t.hour, t.minute) : toJs(d)
  const text = formatDateDiff(js, resolveFormat(f), { lang: lang.value }).value
  return t ? `${text} ${fmtTime(t)}` : text
}

const display = computed(() => {
  if (isRange.value) return { start: fmt(committed.value.start), end: fmt(committed.value.end) }
  if (isTimeMode.value) return { start: fmtTime(singleTime.value), end: '' }
  return { start: fmt(single.value, undefined, isDT.value ? timeValue.value : null), end: '' }
})

const triggerIcon = computed(() => (isRange.value ? 'i-lucide-calendar-range' : isTimeMode.value ? 'i-lucide-clock' : isDT.value ? 'i-lucide-calendar-clock' : 'i-lucide-calendar'))
const live = computed(() => ({ clock: fmtClock(timeValue.value), period: props.is24hr ? '' : periodOf(timeValue.value.hour) }))

// declared after fmt/DEFAULT_FORMAT: watch() evaluates the getter immediately
watch(validation, message => emit('validate', { valid: !message, message }))

const footer = computed(() => {
  if (selectionError.value) return { state: 'error', text: selectionError.value }
  if (isTimeMode.value) {
    return singleTime.value ? { state: 'ok', text: fmtTime(singleTime.value) } : { state: 'idle', text: msg('noTime') }
  }
  if (!isRange.value) {
    return single.value
      ? { state: 'ok', text: fmt(single.value, FULL_FORMAT, isDT.value ? timeValue.value : null) }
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
const popoverUi = { content: 'rdp-pop' }
const calendarModel = computed(() => (isRange.value
  ? { start: draft.value.start ?? undefined, end: draft.value.end ?? undefined }
  : single.value))

// ── public api ────────────────────────────────────────────────────────────
const triggerEl = useTemplateRef('triggerEl')
defineExpose({
  open: () => { open.value = true },
  close: () => { isOpen.value = false },
  clear: clearValue,
  focus: () => triggerEl.value?.focus(),
  validate: () => { touched.value = true; return !validation.value && !externalError.value },
  valid: computed(() => !validation.value && !externalError.value),
})
</script>

<template>
  <div
    class="rdp"
    :class="[
      `rdp--${size}`,
      {
        'rdp--range': isRange,
        'rdp--error': hasError,
        'rdp--disabled': disabled,
        'rdp--readonly': readonly,
        'rdp--filled': hasValue,
        'rdp--clearable': showClear,
      },
    ]"
  >
    <label v-if="labelText" class="rdp__label" :for="uid">
      {{ labelText }}
      <span v-if="required" class="rdp__required" aria-hidden="true">*</span>
    </label>

    <div class="rdp__field">
      <RPopover
        v-model="open"
        use="nuxtui"
        mode="click"
        placement="bottom-start"
        class="rdp__dialog"
        :ui="popoverUi"
        :content="{ sideOffset: 6, collisionPadding: 8 }"
      >
        <template #trigger>
          <button
            :id="uid"
            ref="triggerEl"
            type="button"
            class="rdp__trigger"
            :disabled="disabled"
            :aria-invalid="hasError || undefined"
            :aria-required="required || undefined"
            :aria-describedby="messageId"
          >
            <slot name="leading">
              <UIcon :name="triggerIcon" class="rdp__icon" />
            </slot>

            <span v-if="hasValue" class="rdp__value">
              <span class="rdp__text">{{ display.start }}</span>
              <template v-if="isRange">
                <UIcon name="i-lucide-arrow-right" class="rdp__arrow" />
                <span class="rdp__text">{{ display.end || '…' }}</span>
              </template>
            </span>
            <span v-else class="rdp__placeholder">{{ placeholderText }}</span>

            <UIcon name="i-lucide-chevron-down" class="rdp__chevron" />
          </button>
        </template>

        <div class="rdp__panel">
          <div v-if="quickActions.length || showClear" class="rdp__quick">
            <button
              v-for="item in quickActions"
              :key="item.key"
              type="button"
              class="rdp__chip"
              :disabled="item.disabled"
              @click="applyQuick(item)"
            >
              {{ item.label }}
            </button>
            <button v-if="showClear" type="button" class="rdp__chip rdp__chip--danger" @click="clearValue">
              <UIcon name="i-lucide-trash-2" />
              {{ msg('clear') }}
            </button>
          </div>

          <div v-if="isTimeMode" class="rdp__head">
            <span class="rdp__live-time">{{ live.clock }}</span>
            <span v-if="live.period" class="rdp__live-period">{{ live.period }}</span>
          </div>

          <RCalendar
            v-if="!isTimeMode"
            :model-value="calendarModel"
            :range="isRange"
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

          <div v-if="isDT || isTimeMode" class="rdp__time" :class="{ 'rdp__time--solo': isTimeMode }">
            <span v-if="isDT" class="rdp__time-label">
              <UIcon name="i-lucide-clock" />
              {{ msg('time') }}
            </span>
            <RTimeDrums
              :model-value="timeValue"
              :hour-cycle="is24hr ? 24 : 12"
              :minute-step="minuteStep"
              @update:model-value="onTimePick"
            />
          </div>

          <div class="rdp__footer" :class="`rdp__footer--${footer.state}`">
            <UIcon
              :name="footer.state === 'ok' ? 'i-lucide-circle-check' : footer.state === 'error' ? 'i-lucide-circle-alert' : isTimeMode ? 'i-lucide-clock' : 'i-lucide-calendar'"
              class="rdp__footer-icon"
            />
            <span class="rdp__footer-text">{{ footer.text }}</span>
            <span v-if="footer.days" class="rdp__badge">{{ footer.days }}</span>
            <slot name="footer" :value="model" :close="() => (isOpen = false)" />
          </div>

          <div v-if="isDT || isTimeMode" class="rdp__actions">
            <button type="button" class="rdp__btn" @click="isOpen = false">
              <UIcon name="i-lucide-check" />
              {{ msg('done') }}
            </button>
          </div>
        </div>
      </RPopover>

      <!-- sibling of the trigger (not nested): no interactive element inside a button -->
      <Transition name="rdp-fade">
        <button v-if="showClear" type="button" class="rdp__clear" :aria-label="msg('clear')" @click="clearValue">
          <UIcon name="i-lucide-x" />
        </button>
      </Transition>
    </div>

    <p v-if="errorText" :id="messageId" class="rdp__message rdp__message--error" role="alert">
      <UIcon name="i-lucide-circle-alert" />
      {{ errorText }}
    </p>
    <p v-else-if="hintText" :id="messageId" class="rdp__message">{{ hintText }}</p>

    <template v-if="name">
      <input v-if="!isRange" type="hidden" :name="name" :value="hiddenSingle">
      <template v-else>
        <input type="hidden" :name="`${name}_start`" :value="committed.start?.toString() ?? ''">
        <input type="hidden" :name="`${name}_end`" :value="committed.end?.toString() ?? ''">
      </template>
    </template>
  </div>
</template>

<!--
  Not scoped on purpose: the popover is teleported. Namespaced `rdp*` (distinct from RDateInputPicker's `rdip*`); calendar styling lives in RCalendar, drums in RTimeDrums.
  Every project token goes through `--rdp-*` with a hard-coded fallback, so a missing global never breaks it.
-->
<style lang="scss">
@mixin rdp-tokens {
  --rdp-accent: var(--c-accent, #ff8c42);
  --rdp-danger: var(--c-danger, #f87171);
  --rdp-success: var(--c-success, #22c55e);
  --rdp-text: var(--c-text, #1a1510);
  --rdp-muted: var(--c-muted, #8a7f72);
  --rdp-bg: var(--bg-content, #ffffff);
  --rdp-surface: var(--bg-wrapper, #ffffff);
  --rdp-subtle: var(--bg-tertiary, #f6f6f7);
  --rdp-hover: var(--bg-hover, #f2f2f3);
  --rdp-border: var(--border-input, #e4e4e7);
  --rdp-shadow: var(--glass-shadow, 0 12px 32px rgba(0, 0, 0, 0.14));
  --rdp-radius: 10px;
  --rdp-font: var(--font-400, system-ui, -apple-system, 'Segoe UI', sans-serif);

  --rdp-accent-soft: color-mix(in srgb, var(--rdp-accent) 14%, transparent);
  --rdp-accent-edge: color-mix(in srgb, var(--rdp-accent) 45%, var(--rdp-border));
  --rdp-danger-soft: color-mix(in srgb, var(--rdp-danger) 14%, transparent);
}

// ─────────────────────────────── field ───────────────────────────────
.rdp {
  @include rdp-tokens;

  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  font-family: var(--rdp-font);

  &--xs { --rdp-h: 32px; --rdp-fs: 0.75rem;   --rdp-px: 10px; }
  &--sm { --rdp-h: 36px; --rdp-fs: 0.8125rem; --rdp-px: 12px; }
  &--md { --rdp-h: 40px; --rdp-fs: 0.875rem;  --rdp-px: 12px; }
  &--lg { --rdp-h: 46px; --rdp-fs: 0.9375rem; --rdp-px: 14px; }
  &--xl { --rdp-h: 54px; --rdp-fs: 1rem;      --rdp-px: 16px; }

  &--disabled .rdp__label { opacity: 0.6; }
  &--readonly .rdp__trigger { cursor: default; }
  &--filled.rdp--clearable .rdp__value { padding-inline-end: 26px; }

  &--error .rdp__trigger {
    border-color: var(--rdp-danger);

    &:focus-visible,
    &[data-state='open'] {
      border-color: var(--rdp-danger);
      box-shadow: 0 0 0 3px var(--rdp-danger-soft);
    }
  }
}

.rdp__label {
  display: flex;
  gap: 3px;
  width: fit-content;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--rdp-text);
}

.rdp__required { color: var(--rdp-danger); }

.rdp__field { position: relative; width: 100%; }

.rdp__trigger {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: 100%;
  min-height: var(--rdp-h, 40px);
  margin: 0;
  padding: 0 var(--rdp-px, 12px);
  text-align: start;
  font-family: var(--rdp-font);
  font-size: var(--rdp-fs, 0.875rem);
  color: var(--rdp-text);
  background: var(--rdp-bg);
  border: 1px solid var(--rdp-border);
  border-radius: var(--rdp-radius);
  cursor: pointer;
  transition: border-color 0.18s, box-shadow 0.18s, background-color 0.18s;

  &:hover:not(:disabled) { border-color: var(--rdp-accent-edge); }

  &:focus-visible,
  &[data-state='open'] {
    outline: none;
    border-color: var(--rdp-accent);
    box-shadow: 0 0 0 3px var(--rdp-accent-soft);
  }

  &:disabled { opacity: 0.5; cursor: not-allowed; }

  // global `span {}` rules (global.scss) must not leak into the field
  span { font-family: inherit; font-weight: 500; letter-spacing: normal; }

  &[data-state='open'] .rdp__chevron { transform: rotate(180deg); }
}

.rdp__icon {
  flex: none;
  font-size: 1.1em;
  color: var(--rdp-muted);
  transition: color 0.18s;
}

.rdp--filled .rdp__icon,
.rdp__trigger[data-state='open'] .rdp__icon { color: var(--rdp-accent); }

.rdp__value {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.rdp__text,
.rdp__placeholder {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.rdp__placeholder {
  flex: 1;
  color: var(--rdp-muted);

  &.rdp__placeholder { font-weight: 400; }
}

.rdp__arrow { flex: none; font-size: 0.95em; color: var(--rdp-muted); }

.rdp__chevron {
  flex: none;
  margin-inline-start: auto;
  font-size: 1rem;
  color: var(--rdp-muted);
  pointer-events: none;
  transition: transform 0.2s;
}

.rdp__clear {
  appearance: none;
  position: absolute;
  top: 50%;
  inset-inline-end: calc(var(--rdp-px, 12px) + 22px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  font-size: 0.75rem;
  color: var(--rdp-muted);
  background: var(--rdp-hover);
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  transform: translateY(-50%);
  transition: color 0.15s, background-color 0.15s;

  &:hover { color: var(--rdp-danger); background: var(--rdp-danger-soft); }
  &:focus-visible { outline: 2px solid var(--rdp-accent); outline-offset: 1px; }
}

.rdp__message {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--rdp-muted);

  &--error { color: var(--rdp-danger); }
}

.rdp-fade-enter-active,
.rdp-fade-leave-active { transition: opacity 0.15s; }
.rdp-fade-enter-from,
.rdp-fade-leave-to { opacity: 0; }

// ─────────── popover (teleported) · doubled class beats Nuxt UI utilities ───────────
.rdp-pop.rdp-pop {
  @include rdp-tokens;

  width: max-content;
  max-width: calc(100vw - 16px);
  max-height: calc(100dvh - 16px); // short phones: scroll instead of clipping
  padding: 0;
  overflow: auto;
  font-family: var(--rdp-font);
  color: var(--rdp-text);
  background: var(--rdp-surface);
  border: 1px solid var(--rdp-border);
  border-radius: calc(var(--rdp-radius) + 4px);
  box-shadow: var(--rdp-shadow);

  .rdp__dialog { padding: 0; background: transparent; border-radius: 0; }

  .rdp__quick {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 12px 14px 0;
  }

  .rdp__chip {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    font-family: var(--rdp-font);
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.4;
    color: var(--rdp-text);
    background: transparent;
    border: 1px solid var(--rdp-border);
    border-radius: 999px;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background-color 0.15s;

    &:hover:not(:disabled) {
      color: var(--rdp-accent);
      border-color: var(--rdp-accent);
      background: var(--rdp-accent-soft);
    }

    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rdp-accent-soft); }
    &:disabled { opacity: 0.4; cursor: not-allowed; }

    &--danger:hover:not(:disabled) {
      color: var(--rdp-danger);
      border-color: var(--rdp-danger);
      background: var(--rdp-danger-soft);
    }
  }

  .rdp__footer {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    box-sizing: border-box;
    padding: 8px 14px;
    font-size: 0.75rem;
    color: var(--rdp-muted);
    background: var(--rdp-subtle);
    border-top: 1px solid var(--rdp-border);

    &--ok .rdp__footer-icon { color: var(--rdp-success); }
    &--error { color: var(--rdp-danger); }
  }

  // time modes: live clock (time only), drums under the calendar (dateTime), Done button
  .rdp__head { display: flex; align-items: baseline; gap: 8px; padding: 12px 14px 0; }

  .rdp__live-time {
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;
    color: var(--rdp-accent);
  }

  .rdp__live-period { font-size: 0.8125rem; font-weight: 600; color: var(--rdp-muted); }

  .rdp__time {
    min-width: 232px;
    padding: 8px 14px 12px;
    border-top: 1px solid var(--rdp-border);

    &--solo { border-top: 0; padding-top: 6px; }
  }

  .rdp__time-label {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: normal;
    color: var(--rdp-muted);
  }

  .rdp__actions {
    display: flex;
    justify-content: flex-end;
    padding: 10px 14px;
    background: var(--rdp-subtle);
    border-top: 1px solid var(--rdp-border);
  }

  .rdp__btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 16px;
    font-family: var(--rdp-font);
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: normal;
    color: #fff;
    background: var(--rdp-accent);
    border: 1px solid var(--rdp-accent);
    border-radius: var(--rdp-radius);
    cursor: pointer;
    transition: filter 0.15s;

    &:hover { filter: brightness(1.06); }
    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rdp-accent-soft); }
  }

  .rdp__footer-icon { flex: none; font-size: 1rem; }

  .rdp__footer-text {
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    letter-spacing: normal;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rdp__badge {
    flex: none;
    margin-inline-start: auto;
    padding: 2px 9px;
    font-weight: 600;
    letter-spacing: normal;
    color: var(--rdp-accent);
    background: var(--rdp-accent-soft);
    border-radius: 999px;
  }
}
</style>