<script setup>
/**
 * RDateInputPicker: live examples (drop in pages/ to preview).
 * Every block is independent; copy what you need.
 */
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { CalendarDate, today, getLocalTimeZone } from '@internationalized/date'
import { z } from 'zod'

// The language is the app language that tBy reads (same cookie). The switcher writes it, and the
// :key remounts the examples, which is also what you should do if your app flips language at runtime.
const langCookie = useCookie('i18n_redirected') // use the same cookie as str.langCode
const lang = computed({ get: () => langCookie.value || 'en', set: (v) => { langCookie.value = v } })
const now = today(getLocalTimeZone())

// 1 · basics
const basic = shallowRef(null)
const withValue = shallowRef(now)
const basicRange = shallowRef({ start: now.subtract({ days: 6 }), end: now })

// 2 · value types (what the parent receives)
const asIso = ref(null) // '2026-12-04'
const asDate = ref(null) // JS Date (local midnight)
const asIsoRange = ref({ start: null, end: null }) // { start: '…', end: '…' }
const fromString = ref('2026-12-25') // input may be a string too; output stays an ISO string

// 3 · constraints
const min = now // today onwards
const max = now.add({ months: 3 })
const bounded = shallowRef(null)
const holidays = [new CalendarDate(2026, 12, 25), { start: new CalendarDate(2026, 12, 29), end: new CalendarDate(2027, 1, 2) }]
const blocked = shallowRef(null)
const weekdaysOff = shallowRef(null) // no Sat/Sun
const custom = shallowRef(null)
const noPast = { start: undefined, end: now.subtract({ days: 1 }) } // open-ended rule: everything before today
const unavailable = shallowRef({ start: null, end: null })
const isBooked = d => d.day % 10 === 0 // cannot be selected, and ranges cannot span it

// 4 · range rules
const stay = shallowRef({ start: null, end: null }) // 2–7 nights
const customShortcuts = [
  { key: 'next7', label: { en: 'Next 7 days', km: '៧ ថ្ងៃខាងមុខ', zh: '未来7天' }, value: n => ({ start: n, end: n.add({ days: 6 }) }) },
  { key: 'q', label: { en: 'Q4 2026', km: 'ត្រីមាស ៤', zh: '第四季度' }, value: { start: new CalendarDate(2026, 10, 1), end: new CalendarDate(2026, 12, 31) } },
]
const preset = shallowRef({ start: null, end: null })

// 5 · formats
const fmtA = shallowRef(now)
const fmtFormats = {
  iso: 'iso', // rdate key
  long: 'dateLong', // rdate key
  full: 'dateFull',
  custom: { en: 'EEE, dd/MM/yyyy', km: 'dd/MM/yyyy', zh: 'yyyy年MM月dd日' },
}

// 6 · validation (Zod, external error)
const schema = z.object({
  birth: z.string({ message: 'Birth date is required' }).min(1, 'Birth date is required')
    .refine(v => v <= now.toString(), 'Birth date cannot be in the future'),
  trip: z.object({ start: z.string().min(1), end: z.string().min(1) }, { message: 'Trip dates are required' })
    .refine(r => r.end >= r.start, 'End must not be before start'),
})
const form = ref({ birth: null, trip: { start: null, end: null } })
const errors = ref({})
function submit() {
  const result = schema.safeParse(form.value)
  errors.value = result.success
    ? {}
    : Object.fromEntries(result.error.issues.map(i => [i.path[0], i.message]))
  if (result.success) console.log('valid', result.data)
}

// 7 · built-in validation + exposed api
const reqRef = useTemplateRef('reqRef')
const required = shallowRef(null)
const validity = ref({ valid: true, message: '' })

// 8 · controlled popover, events, chips, slots
const controlled = shallowRef(null)
const isOpen = ref(false)
const eventLog = ref([])
const log = (name, v) => eventLog.value.unshift(`${name}: ${JSON.stringify(v)}`) && eventLog.value.splice(5)
const chip = d => (d.day === 15 ? 'success' : d.day === 25 ? 'error' : null)
const marked = shallowRef(null)

// 9 · states
const readonlyVal = shallowRef(now)
const withHidden = shallowRef(null)

const tr = computed(() => ({ title: tBy({ en: 'Trip dates', km: 'កាលបរិច្ឆេទធ្វើដំណើរ', zh: '行程日期' }) }))
</script>

<template>
  <div :key="lang" class="ex">
    <header class="ex__bar">
      <h1>RDateInputPicker</h1>
      <div class="ex__lang">
        <button v-for="l in ['en', 'km', 'zh']" :key="l" type="button" :class="{ on: lang === l }" @click="lang = l">{{ l }}</button>
      </div>
    </header>

    <section>
      <h2>1 · Basics</h2>
      <div class="ex__grid">
        <RDateInputPicker v-model="basic" label="Single date (default)" hint="Click the field" />
        <RDateInputPicker v-model="withValue" label="Pre-filled" />
        <RDateInputPicker v-model="basicRange" range label="Range" />
      </div>
    </section>

    <section>
      <h2>2 · Value types</h2>
      <div class="ex__grid">
        <RDateInputPicker v-model="asIso" value-type="iso" label="ISO string" :hint="String(asIso)" />
        <RDateInputPicker v-model="asDate" value-type="date" label="JS Date" :hint="String(asDate)" />
        <RDateInputPicker v-model="asIsoRange" range value-type="iso" label="ISO range" :hint="JSON.stringify(asIsoRange)" />
        <RDateInputPicker v-model="fromString" value-type="iso" label="Bound to a string" />
      </div>
    </section>

    <section>
      <h2>3 · Min / max · disabled dates</h2>
      <div class="ex__grid">
        <RDateInputPicker v-model="bounded" :min-value="min" :max-value="max" label="Next 3 months only" required />
        <RDateInputPicker v-model="blocked" :disabled-dates="holidays" label="Holidays disabled" hint="25 Dec and 29 Dec – 2 Jan" />
        <RDateInputPicker v-model="weekdaysOff" :disabled-weekdays="[0, 6]" label="No weekends" />
        <RDateInputPicker v-model="custom" :is-date-disabled="d => d.day % 2 === 0" label="Custom rule: odd days only" />
        <RDateInputPicker v-model="bounded" :disabled-dates="[noPast]" label="No past dates (open-ended rule)" />
        <RDateInputPicker v-model="unavailable" range :is-date-unavailable="isBooked" label="Booked days block ranges" />
      </div>
    </section>

    <section>
      <h2>4 · Range rules &amp; shortcuts</h2>
      <div class="ex__grid">
        <RDateInputPicker v-model="stay" range :min-days="2" :max-days="7" :min-value="now" label="Stay: 2–7 days" hint="Too short / too long picks are rejected in the footer" />
        <RDateInputPicker v-model="preset" range :shortcuts="customShortcuts" label="Custom shortcuts" />
        <RDateInputPicker v-model="preset" range :shortcuts="false" :number-of-months="3" label="No shortcuts · 3 months" />
        <RDateInputPicker v-model="preset" range :close-on-select="false" label="Stay open after selecting" />
      </div>
    </section>

    <section>
      <h2>5 · Footer / message formats (the typed field follows UApp locale)</h2>
      <div class="ex__grid">
        <RDateInputPicker v-model="fmtA" label="Default" />
        <RDateInputPicker v-model="fmtA" :display-format="fmtFormats.iso" label="rdate key: iso" />
        <RDateInputPicker v-model="fmtA" :display-format="fmtFormats.long" label="rdate key: dateLong" />
        <RDateInputPicker v-model="fmtA" :display-format="fmtFormats.full" label="rdate key: dateFull" />
        <RDateInputPicker v-model="fmtA" :display-format="fmtFormats.custom" label="Per-language pattern" />
        <RDateInputPicker v-model="fmtA" :week-starts-on="1" label="Week starts Monday" />
      </div>
    </section>

    <section>
      <h2>6 · Validation with Zod</h2>
      <div class="ex__grid">
        <RDateInputPicker v-model="form.birth" value-type="iso" :label="{ en: 'Birth date', km: 'ថ្ងៃកំណើត', zh: '出生日期' }" :error="errors.birth" required />
        <RDateInputPicker v-model="form.trip" range value-type="iso" :label="tr.title" :error="errors.trip" required />
      </div>
      <button type="button" class="ex__btn" @click="submit">Validate</button>
    </section>

    <section>
      <h2>7 · Built-in validation &amp; exposed API</h2>
      <div class="ex__grid">
        <RDateInputPicker
          ref="reqRef"
          v-model="required"
         
          label="Required (errors show after the popover closes)"
          required
          @validate="validity = $event"
        />
        <div class="ex__stack">
          <code>valid: {{ validity.valid }} · {{ validity.message || '-' }}</code>
          <button type="button" class="ex__btn" @click="reqRef?.validate()">validate()</button>
          <button type="button" class="ex__btn" @click="reqRef?.open()">open()</button>
          <button type="button" class="ex__btn" @click="reqRef?.clear()">clear()</button>
          <button type="button" class="ex__btn" @click="reqRef?.focus()">focus()</button>
        </div>
      </div>
    </section>

    <section>
      <h2>8 · Events · v-model:open · day chips · slots</h2>
      <div class="ex__grid">
        <RDateInputPicker
          v-model="controlled"
          v-model:open="isOpen"
         
          label="Controlled"
          @change="log('change', $event)"
          @clear="log('clear', null)"
        />
        <div class="ex__stack">
          <code>open: {{ isOpen }}</code>
          <button type="button" class="ex__btn" @click="isOpen = !isOpen">toggle</button>
          <code v-for="(e, i) in eventLog" :key="i">{{ e }}</code>
        </div>
        <RDateInputPicker v-model="marked" :day-chip="chip" label="Day chips (15th = green, 25th = red)">
          <template #leading><UIcon name="i-lucide-party-popper" /></template>
          <template #footer="{ close }"><button type="button" class="ex__btn" @click="close()">Done</button></template>
        </RDateInputPicker>
      </div>
    </section>

    <section>
      <h2>9 · States · sizes · forms</h2>
      <div class="ex__grid">
        <RDateInputPicker v-model="readonlyVal" readonly label="Readonly" />
        <RDateInputPicker v-model="readonlyVal" disabled label="Disabled" />
        <RDateInputPicker v-model="basic" error="Something is wrong with this date" label="External error" />
        <RDateInputPicker v-model="basic" :clearable="false" label="Not clearable" />
        <RDateInputPicker v-for="s in ['xs', 'sm', 'md', 'lg', 'xl']" :key="s" v-model="basic" :size="s" :label="`size ${s}`" />
        <form class="ex__stack" @submit.prevent="e => log('form', Object.fromEntries(new FormData(e.target)))">
          <RDateInputPicker v-model="withHidden" name="appointment" label="Posts as hidden input" />
          <RDateInputPicker v-model="preset" range name="period" label="Posts period_start / period_end" />
          <button class="ex__btn" type="submit">Submit</button>
        </form>
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.ex {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px 16px 80px;
  font-family: var(--font-400, system-ui, sans-serif);
  color: var(--c-text, #1a1510);

  &__bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  h1 { margin: 0; font-size: 1.5rem; }
  h2 { margin: 28px 0 12px; font-size: 1rem; }

  &__lang {
    display: flex;
    gap: 4px;

    button {
      padding: 4px 12px;
      font: inherit;
      color: inherit;
      background: transparent;
      border: 1px solid var(--border-input, #e4e4e7);
      border-radius: 999px;
      cursor: pointer;

      &.on { color: #fff; background: var(--c-accent, #ff8c42); border-color: transparent; }
    }
  }

  &__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; align-items: start; }
  &__stack { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }

  &__btn {
    padding: 6px 14px;
    font: inherit;
    font-size: 0.8125rem;
    color: inherit;
    background: transparent;
    border: 1px solid var(--border-input, #e4e4e7);
    border-radius: 8px;
    cursor: pointer;

    &:hover { border-color: var(--c-accent, #ff8c42); }
  }

  code { font-size: 0.75rem; word-break: break-all; }
}
</style>