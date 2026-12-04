<script setup>
/**
 * RTimePicker: simple single-time picker (no typing): a field-style button that opens a drum popover.
 * RPopover(use="nuxtui") · tBy · formatDateDiff. Same tokens and look as RDateInputPicker / RTimeInputPicker.
 * Need typing or a range? Use RTimeInputPicker.
 *
 * v-model        Time | 'HH:mm' | Date | null   (emitted type = `valueType`: 'time' | 'string')
 * v-model:open   popover state
 * Events         change(value) · clear · validate({ valid, message })
 * Expose         open() close() clear() focus() validate() valid
 *
 * The popover edits a DRAFT: "Done" commits it; Cancel / Escape / outside click discard it.
 */
import { computed, nextTick, onBeforeUnmount, shallowRef, toRaw, useId, useTemplateRef, watch } from 'vue'
import { Time } from '@internationalized/date'

defineOptions({ name: 'RTimePicker' })

const props = defineProps({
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
  // form
  id: { type: String, default: undefined },
  name: { type: String, default: undefined }, // hidden input ('HH:mm')
  // appearance
  size: { type: String, default: 'md', validator: v => ['xs', 'sm', 'md', 'lg', 'xl'].includes(v) },
  hourCycle: { type: Number, default: 12, validator: v => v === 12 || v === 24 },
  granularity: { type: String, default: 'minute', validator: v => v === 'hour' || v === 'minute' },
  minuteStep: { type: Number, default: 1, validator: v => [1, 2, 5, 10, 15, 20, 30].includes(v) },
  // constraints
  minValue: { type: [Object, Date, String], default: undefined },
  maxValue: { type: [Object, Date, String], default: undefined },
  isTimeDisabled: { type: Function, default: undefined }, // (Time) => boolean
  shortcuts: { type: [Boolean, Array], default: true }, // true = "Now" | [{ key?, label, value | () => value }]
  valueType: { type: String, default: 'time', validator: v => v === 'time' || v === 'string' },
})

const emit = defineEmits(['change', 'clear', 'validate'])
const model = defineModel({ default: null })
const isOpen = defineModel('open', { default: false })

// ── i18n (tBy) ────────────────────────────────────────────────────────────
const lang = computed(() => tBy({ en: 'en', km: 'km', zh: 'zh' }))
const num = n => (lang.value === 'km' ? toKhmerNumber(n) : lang.value === 'zh' ? toChineseNumber(n) : String(n))

const M = {
  placeholder: { en: 'Select a time', km: 'ជ្រើសរើសម៉ោង', zh: '选择时间' },
  now: { en: 'Now', km: 'ឥឡូវនេះ', zh: '现在' },
  clear: { en: 'Clear', km: 'លុបចោល', zh: '清除' },
  hour: { en: 'Hour', km: 'ម៉ោង', zh: '时' },
  minute: { en: 'Min', km: 'នាទី', zh: '分' },
  done: { en: 'Done', km: 'យល់ព្រម', zh: '完成' },
  cancel: { en: 'Cancel', km: 'បោះបង់', zh: '取消' },
  required: { en: 'This field is required', km: 'សូមជ្រើសរើសម៉ោង', zh: '此项为必填' },
  beforeMin: { en: 'Time must be {t} or later', km: 'ម៉ោងត្រូវចាប់ពី {t} ឡើងទៅ', zh: '时间不得早于 {t}' },
  afterMax: { en: 'Time must be {t} or earlier', km: 'ម៉ោងមិនត្រូវលើសពី {t}', zh: '时间不得晚于 {t}' },
  blocked: { en: 'This time is not available', km: 'ម៉ោងនេះមិនអាចជ្រើសរើសបានទេ', zh: '该时间不可选' },
}
const msg = (key, vars = {}) => tBy(M[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
const pick = v => (v && typeof v === 'object' ? (tBy(v) || v.en || '') : (v ?? ''))

const labelText = computed(() => pick(props.label))
const hintText = computed(() => pick(props.hint))
const placeholderText = computed(() => pick(props.placeholder) || msg('placeholder'))

// ── time helpers ──────────────────────────────────────────────────────────
const pad = n => String(n).padStart(2, '0')
const mins = t => t.hour * 60 + t.minute
const hhmm = t => (t ? `${pad(t.hour)}:${pad(t.minute)}` : '')
const asDate = t => new Date(2000, 0, 1, t.hour, t.minute)
const is12 = computed(() => props.hourCycle === 12)
const step = computed(() => (props.granularity === 'hour' ? 60 : props.minuteStep))

// toRaw first: parents often hold values in ref() (deep proxy). Anything unparseable becomes null.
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

const serialize = t => (!t ? null : props.valueType === 'string' ? hhmm(t) : t)

function nowRounded() {
  const d = new Date()
  return new Time(d.getHours(), props.granularity === 'hour' ? 0 : Math.floor(d.getMinutes() / step.value) * step.value)
}

// ── display (formatDateDiff: km/zh day periods + digits) ──────────────────
const pattern = computed(() => {
  const hour = props.granularity === 'hour'
  return is12.value ? (hour ? 'hh a' : 'hh:mm a') : (hour ? 'HH:00' : 'HH:mm')
})
const fmtTime = t => (t ? formatDateDiff(asDate(t), pattern.value, { lang: lang.value, period: 'ampm' }).value : '')
const fmtClock = t => formatDateDiff(asDate(t), is12.value ? 'hh:mm' : 'HH:mm', { lang: lang.value }).value
const periodOf = hour => formatDateDiff(new Date(2000, 0, 1, hour), 'a', { lang: lang.value, period: 'ampm' }).value

// ── value + constraints ───────────────────────────────────────────────────
const uid = props.id || useId()
const current = computed(() => toTime(model.value))
const showClear = computed(() => props.clearable && !!current.value && !props.disabled && !props.readonly)

const bounds = computed(() => {
  let min = toTime(props.minValue) ?? undefined
  let max = toTime(props.maxValue) ?? undefined
  if (min && max && mins(min) > mins(max)) {
    if (import.meta.dev) console.warn('[RTimePicker] min-value is after max-value; swapped')
    ;[min, max] = [max, min]
  }
  return { min, max }
})
const hasConstraints = computed(() => !!(bounds.value.min || bounds.value.max || props.isTimeDisabled))
const isBlocked = t => !!props.isTimeDisabled?.(t)
const isDisabled = t => isBlocked(t)
  || (!!bounds.value.min && mins(t) < mins(bounds.value.min))
  || (!!bounds.value.max && mins(t) > mins(bounds.value.max))

function problem(t) {
  if (!t) return ''
  if (bounds.value.min && mins(t) < mins(bounds.value.min)) return msg('beforeMin', { t: fmtTime(bounds.value.min) })
  if (bounds.value.max && mins(t) > mins(bounds.value.max)) return msg('afterMax', { t: fmtTime(bounds.value.max) })
  return isBlocked(t) ? msg('blocked') : ''
}

// ── validation (shown after the popover has closed once) ──────────────────
const touched = shallowRef(false)
const validation = computed(() => (current.value ? problem(current.value) : (props.required ? msg('required') : '')))
const externalError = computed(() => !!props.error)
const errorText = computed(() => (typeof props.error === 'string' && props.error) || (touched.value ? validation.value : ''))
const hasError = computed(() => externalError.value || (touched.value && !!validation.value))
const messageId = computed(() => (errorText.value || hintText.value ? `${uid}-msg` : undefined))
watch(validation, message => emit('validate', { valid: !message, message }))

// ── commit / clear ────────────────────────────────────────────────────────
function commit(t) {
  const next = t ?? null
  const cur = current.value
  if (cur && next ? mins(cur) === mins(next) : cur === next) return
  const out = serialize(next)
  model.value = out
  emit('change', out)
}

function clearValue() {
  commit(null)
  touched.value = true
  isOpen.value = false
  emit('clear')
}

// ── popover + draft ───────────────────────────────────────────────────────
const open = computed({
  get: () => isOpen.value,
  set: (v) => { isOpen.value = v && !props.disabled && !props.readonly },
})
const draft = shallowRef(nowRounded())

watch(isOpen, (opened) => {
  if (opened) draft.value = current.value ?? nowRounded()
  else touched.value = true
})

const draftProblem = computed(() => problem(draft.value))

function done() {
  if (draftProblem.value) return
  commit(draft.value)
  isOpen.value = false
}

// ── drum columns ──────────────────────────────────────────────────────────
const ITEM_H = 44 // px: must equal --rtp-item in the SCSS
const to12 = h => (h === 0 ? 12 : h > 12 ? h - 12 : h)
const realHour = (h12, pm) => (h12 === 12 ? (pm ? 12 : 0) : (pm ? h12 + 12 : h12))
const minuteValues = computed(() => Array.from({ length: Math.ceil(60 / step.value) }, (_, i) => i * step.value))
const hourDisabled = h => hasConstraints.value && minuteValues.value.every(m => isDisabled(new Time(h, m)))

const pickHour = (v) => {
  const hour = is12.value ? realHour(v, draft.value.hour >= 12) : v
  draft.value = new Time(hour, props.granularity === 'hour' ? 0 : draft.value.minute)
}
const pickMinute = (v) => { draft.value = new Time(draft.value.hour, v) }
const pickPeriod = (v) => { draft.value = new Time((draft.value.hour % 12) + (v === 1 ? 12 : 0), draft.value.minute) }

const columns = computed(() => {
  const t = draft.value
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
      pick: pickPeriod,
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

watch(() => [draft.value.hour, draft.value.minute], () => {
  if (isOpen.value) nextTick(() => scrollDrums(false))
})
onBeforeUnmount(() => Object.values(timers).forEach(clearTimeout))

// ── shortcuts ─────────────────────────────────────────────────────────────
const quickActions = computed(() => {
  if (!props.shortcuts) return []
  const items = Array.isArray(props.shortcuts)
    ? props.shortcuts.map((s, i) => ({ key: s.key ?? `custom-${i}`, label: pick(s.label), value: typeof s.value === 'function' ? s.value() : s.value }))
    : [{ key: 'now', label: msg('now'), value: nowRounded() }]
  return items.flatMap((item) => {
    const value = toTime(item.value)
    return value ? [{ ...item, value, disabled: !!problem(value) }] : []
  })
})

function applyQuick(item) {
  commit(item.value)
  isOpen.value = false
}

// ── popover header / footer ───────────────────────────────────────────────
const live = computed(() => ({ clock: fmtClock(draft.value), period: is12.value ? periodOf(draft.value.hour) : '' }))
const footer = computed(() => (draftProblem.value
  ? { state: 'error', text: draftProblem.value }
  : { state: 'ok', text: fmtTime(draft.value) }))

// ── public api ────────────────────────────────────────────────────────────
const triggerEl = useTemplateRef('triggerEl')
const popoverUi = { content: 'rtp-pop' }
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
    class="rtp"
    :class="[
      `rtp--${size}`,
      {
        'rtp--error': hasError,
        'rtp--disabled': disabled,
        'rtp--readonly': readonly,
        'rtp--filled': !!current,
        'rtp--clearable': showClear,
      },
    ]"
  >
    <label v-if="labelText" class="rtp__label" :for="uid">
      {{ labelText }}
      <span v-if="required" class="rtp__required" aria-hidden="true">*</span>
    </label>

    <div class="rtp__field">
      <RPopover
        v-model="open"
        use="nuxtui"
        mode="click"
        placement="bottom-start"
        class="rtp__dialog"
        :ui="popoverUi"
        :content="{ sideOffset: 6, collisionPadding: 8 }"
      >
        <template #trigger>
          <button
            :id="uid"
            ref="triggerEl"
            type="button"
            class="rtp__trigger"
            :disabled="disabled"
            :aria-invalid="hasError || undefined"
            :aria-required="required || undefined"
            :aria-describedby="messageId"
          >
            <UIcon name="i-lucide-clock" class="rtp__icon" />
            <span v-if="current" class="rtp__value">{{ fmtTime(current) }}</span>
            <span v-else class="rtp__placeholder">{{ placeholderText }}</span>
            <UIcon name="i-lucide-chevron-down" class="rtp__chevron" />
          </button>
        </template>

        <div class="rtp__panel">
          <div class="rtp__head">
            <span class="rtp__live-time">{{ live.clock }}</span>
            <span v-if="live.period" class="rtp__live-period">{{ live.period }}</span>
          </div>

          <div v-if="quickActions.length" class="rtp__quick">
            <button
              v-for="item in quickActions"
              :key="item.key"
              type="button"
              class="rtp__chip"
              :disabled="item.disabled"
              @click="applyQuick(item)"
            >
              {{ item.label }}
            </button>
          </div>

          <div class="rtp__labels" :style="{ '--rtp-cols': columns.length }">
            <span v-for="col in columns" :key="col.key">{{ col.label }}</span>
          </div>

          <div class="rtp__drums" :style="{ '--rtp-cols': columns.length }" @vue:mounted="scrollDrums(true)">
            <div class="rtp__selector" aria-hidden="true" />
            <div
              v-for="col in columns"
              :key="col.key"
              :ref="el => setDrum(col.key, el)"
              class="rtp__drum"
              tabindex="0"
              role="listbox"
              :aria-label="col.label || undefined"
              @keydown="onDrumKey($event, col)"
              @scroll.passive="onDrumScroll($event, col.key)"
            >
              <div class="rtp__pad" />
              <div
                v-for="item in col.items"
                :key="item.value"
                class="rtp__item"
                :class="{ 'rtp__item--active': item.value === col.active, 'rtp__item--disabled': item.disabled }"
                role="option"
                :aria-selected="item.value === col.active"
                :aria-disabled="item.disabled || undefined"
                @click="!item.disabled && col.pick(item.value)"
              >
                {{ item.text }}
              </div>
              <div class="rtp__pad" />
            </div>
          </div>

          <div class="rtp__footer" :class="`rtp__footer--${footer.state}`">
            <UIcon :name="footer.state === 'error' ? 'i-lucide-circle-alert' : 'i-lucide-circle-check'" class="rtp__footer-icon" />
            <span class="rtp__footer-text">{{ footer.text }}</span>
          </div>

          <div class="rtp__actions">
            <button type="button" class="rtp__btn rtp__btn--ghost" @click="isOpen = false">{{ msg('cancel') }}</button>
            <button type="button" class="rtp__btn rtp__btn--solid" :disabled="!!draftProblem" @click="done">
              <UIcon name="i-lucide-check" />
              {{ msg('done') }}
            </button>
          </div>
        </div>
      </RPopover>

      <!-- sibling of the trigger (not nested): no interactive element inside a button -->
      <Transition name="rtp-fade">
        <button v-if="showClear" type="button" class="rtp__clear" :aria-label="msg('clear')" @click="clearValue">
          <UIcon name="i-lucide-x" />
        </button>
      </Transition>
    </div>

    <p v-if="errorText" :id="messageId" class="rtp__message rtp__message--error" role="alert">
      <UIcon name="i-lucide-circle-alert" />
      {{ errorText }}
    </p>
    <p v-else-if="hintText" :id="messageId" class="rtp__message">{{ hintText }}</p>

    <input v-if="name" type="hidden" :name="name" :value="hhmm(current)">
  </div>
</template>

<!--
  Not scoped on purpose: the popover is teleported. Namespaced `rtp*`.
  Every project token goes through `--rtp-*` with a hard-coded fallback, so a missing global never breaks it.
-->
<style lang="scss">
@mixin rtp-tokens {
  --rtp-accent: var(--c-accent, #ff8c42);
  --rtp-danger: var(--c-danger, #f87171);
  --rtp-success: var(--c-success, #22c55e);
  --rtp-text: var(--c-text, #1a1510);
  --rtp-muted: var(--c-muted, #8a7f72);
  --rtp-bg: var(--bg-content, #ffffff);
  --rtp-surface: var(--bg-wrapper, #ffffff);
  --rtp-subtle: var(--bg-tertiary, #f6f6f7);
  --rtp-hover: var(--bg-hover, #f2f2f3);
  --rtp-border: var(--border-input, #e4e4e7);
  --rtp-shadow: var(--glass-shadow, 0 12px 32px rgba(0, 0, 0, 0.14));
  --rtp-radius: 10px;
  --rtp-font: var(--font-400, system-ui, -apple-system, 'Segoe UI', sans-serif);

  --rtp-accent-soft: color-mix(in srgb, var(--rtp-accent) 14%, transparent);
  --rtp-accent-edge: color-mix(in srgb, var(--rtp-accent) 45%, var(--rtp-border));
  --rtp-danger-soft: color-mix(in srgb, var(--rtp-danger) 14%, transparent);
}

// ─────────────────────────────── field ───────────────────────────────
.rtp {
  @include rtp-tokens;

  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  font-family: var(--rtp-font);

  &--xs { --rtp-h: 32px; --rtp-fs: 0.75rem;   --rtp-px: 10px; }
  &--sm { --rtp-h: 36px; --rtp-fs: 0.8125rem; --rtp-px: 12px; }
  &--md { --rtp-h: 40px; --rtp-fs: 0.875rem;  --rtp-px: 12px; }
  &--lg { --rtp-h: 46px; --rtp-fs: 0.9375rem; --rtp-px: 14px; }
  &--xl { --rtp-h: 54px; --rtp-fs: 1rem;      --rtp-px: 16px; }

  &--disabled .rtp__label { opacity: 0.6; }
  &--readonly .rtp__trigger { cursor: default; }
  &--filled.rtp--clearable .rtp__value { padding-inline-end: 26px; }

  &--error .rtp__trigger {
    border-color: var(--rtp-danger);

    &:focus-visible,
    &[data-state='open'] { border-color: var(--rtp-danger); box-shadow: 0 0 0 3px var(--rtp-danger-soft); }
  }
}

.rtp__label {
  display: flex;
  gap: 3px;
  width: fit-content;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--rtp-text);
}

.rtp__required { color: var(--rtp-danger); }

.rtp__field { position: relative; width: 100%; }

.rtp__trigger {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: 100%;
  min-height: var(--rtp-h, 40px);
  margin: 0;
  padding: 0 var(--rtp-px, 12px);
  text-align: start;
  font-family: var(--rtp-font);
  font-size: var(--rtp-fs, 0.875rem);
  color: var(--rtp-text);
  background: var(--rtp-bg);
  border: 1px solid var(--rtp-border);
  border-radius: var(--rtp-radius);
  cursor: pointer;
  transition: border-color 0.18s, box-shadow 0.18s, background-color 0.18s;

  &:hover:not(:disabled) { border-color: var(--rtp-accent-edge); }

  &:focus-visible,
  &[data-state='open'] {
    outline: none;
    border-color: var(--rtp-accent);
    box-shadow: 0 0 0 3px var(--rtp-accent-soft);
  }

  &:disabled { opacity: 0.5; cursor: not-allowed; }

  // global `span {}` rules (global.scss) must not leak into the field
  span { font-family: inherit; font-weight: 500; letter-spacing: normal; }

  &[data-state='open'] .rtp__chevron { transform: rotate(180deg); }
}

.rtp__icon { flex: none; font-size: 1.1em; color: var(--rtp-muted); transition: color 0.18s; }

.rtp--filled .rtp__icon,
.rtp__trigger[data-state='open'] .rtp__icon { color: var(--rtp-accent); }

.rtp__value,
.rtp__placeholder {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}

.rtp__placeholder {
  color: var(--rtp-muted);

  &.rtp__placeholder { font-weight: 400; }
}

.rtp__chevron {
  flex: none;
  margin-inline-start: auto;
  font-size: 1rem;
  color: var(--rtp-muted);
  pointer-events: none;
  transition: transform 0.2s;
}

.rtp__clear {
  appearance: none;
  position: absolute;
  top: 50%;
  inset-inline-end: calc(var(--rtp-px, 12px) + 22px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  font-size: 0.75rem;
  color: var(--rtp-muted);
  background: var(--rtp-hover);
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  transform: translateY(-50%);
  transition: color 0.15s, background-color 0.15s;

  &:hover { color: var(--rtp-danger); background: var(--rtp-danger-soft); }
  &:focus-visible { outline: 2px solid var(--rtp-accent); outline-offset: 1px; }
}

.rtp__message {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--rtp-muted);

  &--error { color: var(--rtp-danger); }
}

.rtp-fade-enter-active,
.rtp-fade-leave-active { transition: opacity 0.15s; }
.rtp-fade-enter-from,
.rtp-fade-leave-to { opacity: 0; }

// ─────────── popover (teleported) · doubled class beats Nuxt UI utilities ───────────
.rtp-pop.rtp-pop {
  @include rtp-tokens;

  --rtp-item: 44px; // keep equal to ITEM_H in the script
  --rtp-visible: 3;

  width: max-content;
  min-width: 232px;
  max-width: calc(100vw - 16px);
  max-height: calc(100dvh - 16px);
  padding: 0;
  overflow: auto;
  font-family: var(--rtp-font);
  color: var(--rtp-text);
  background: var(--rtp-surface);
  border: 0;
  // border: 1px solid var(--rtp-border);
  border-radius: calc(var(--rtp-radius) + 4px);
  box-shadow: var(--rtp-shadow);

  .rtp__dialog { padding: 0; background: transparent; border-radius: 0; }

  .rtp__head { display: flex; align-items: baseline; gap: 8px; padding: 12px 14px 4px; }

  .rtp__live-time {
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;
    color: var(--rtp-accent);
  }

  .rtp__live-period { font-size: 0.8125rem; font-weight: 600; color: var(--rtp-muted); }

  .rtp__quick { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 14px 0; }

  .rtp__chip {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    font-family: var(--rtp-font);
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.4;
    color: var(--rtp-text);
    background: transparent;
    border: 1px solid var(--rtp-border);
    border-radius: 999px;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background-color 0.15s;

    &:hover:not(:disabled) { color: var(--rtp-accent); border-color: var(--rtp-accent); background: var(--rtp-accent-soft); }
    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rtp-accent-soft); }
    &:disabled { opacity: 0.4; cursor: not-allowed; }
  }

  .rtp__labels {
    display: grid;
    grid-template-columns: repeat(var(--rtp-cols, 2), 1fr);
    min-height: 1.4em;
    padding: 8px 14px 0;
    font-size: 0.6875rem;
    font-weight: 500;
    letter-spacing: normal;
    text-align: center;
    color: var(--rtp-muted);
  }

  .rtp__drums {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--rtp-cols, 2), 1fr);
    height: calc(var(--rtp-item) * var(--rtp-visible));
    padding: 0 14px;
  }

  .rtp__selector {
    position: absolute;
    inset-inline: 10px;
    top: 50%;
    height: var(--rtp-item);
    background: var(--rtp-accent-soft);
    border: 1px solid var(--rtp-accent-edge);
    border-radius: var(--rtp-radius);
    transform: translateY(-50%);
    pointer-events: none;
  }

  .rtp__drum {
    position: relative;
    z-index: 1;
    height: calc(var(--rtp-item) * var(--rtp-visible));
    overflow-y: scroll;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
    outline: none;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 33%, #000 67%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 33%, #000 67%, transparent 100%);

    &::-webkit-scrollbar { display: none; }
    &:focus-visible .rtp__item--active { text-decoration: underline; text-underline-offset: 4px; }
  }

  .rtp__pad { height: var(--rtp-item); scroll-snap-align: start; }

  .rtp__item {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--rtp-item);
    font-size: 0.9375rem;
    font-weight: 500;
    letter-spacing: normal;
    font-variant-numeric: tabular-nums;
    color: var(--rtp-muted);
    border-radius: var(--rtp-radius);
    cursor: pointer;
    user-select: none;
    scroll-snap-align: start;
    transition: color 0.15s, background-color 0.15s;

    &:hover:not(.rtp__item--active, .rtp__item--disabled) { color: var(--rtp-text); background: var(--rtp-hover); }
    &--active { font-size: 1.0625rem; font-weight: 700; color: var(--rtp-accent); }
    &--disabled { opacity: 0.3; cursor: not-allowed; }
  }

  .rtp__footer {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    box-sizing: border-box;
    padding: 8px 14px;
    font-size: 0.75rem;
    color: var(--rtp-muted);
    background: var(--rtp-subtle);
    border-top: 1px solid var(--rtp-border);

    &--ok .rtp__footer-icon { color: var(--rtp-success); }
    &--error { color: var(--rtp-danger); }
  }

  .rtp__footer-icon { flex: none; font-size: 1rem; }

  .rtp__footer-text {
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    letter-spacing: normal;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rtp__actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 10px 14px;
    background: var(--rtp-subtle);
    border-top: 1px solid var(--rtp-border);
  }

  .rtp__btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 14px;
    font-family: var(--rtp-font);
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: normal;
    border-radius: var(--rtp-radius);
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background-color 0.15s;

    &:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--rtp-accent-soft); }
    &:disabled { opacity: 0.5; cursor: not-allowed; }

    &--ghost {
      color: var(--rtp-muted);
      background: transparent;
      border: 1px solid var(--rtp-border);

      &:hover:not(:disabled) { color: var(--rtp-accent); border-color: var(--rtp-accent); }
    }

    &--solid {
      color: #fff;
      background: var(--rtp-accent);
      border: 1px solid var(--rtp-accent);

      &:hover:not(:disabled) { filter: brightness(1.06); }
    }
  }
}
</style>