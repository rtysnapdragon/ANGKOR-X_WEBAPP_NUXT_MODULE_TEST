<script setup>
/**
 * RDatePicker: every usage case in one component (drop in pages/ to preview).
 * Language = app language (tBy cookie). The switcher writes that cookie and remounts.
 */
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date'
import { z } from 'zod'

// language switcher (use the same cookie as str.langCode)
const langCookie = useCookie('i18n_redirected')
const lang = computed({ get: () => langCookie.value || 'en', set: (v) => { langCookie.value = v } })

const now = today(getLocalTimeZone())

// 1 · date: basics + value types
const basic = shallowRef(null)
const prefilled = shallowRef(now)
const asIso = ref(null) // 'yyyy-MM-dd'
const asDate = ref(null) // JS Date (local midnight)
const fromString = ref('2026-12-25') // string in, string out

// 2 · date range
const range = shallowRef({ start: now.subtract({ days: 6 }), end: now })
const rangeIso = ref({ start: null, end: null })
const stay = shallowRef({ start: null, end: null }) // 2–7 days
const threeMonths = shallowRef({ start: null, end: null })
const stayOpen = shallowRef({ start: null, end: null })

// 3 · time modes (v1 parity)
const dt12 = shallowRef(null) // CalendarDateTime out
const dt24 = ref('2026-12-24T18:30') // ISO string in/out
const dtDate = shallowRef(null) // JS Date out
const dtStep = shallowRef(null)
const time12 = shallowRef(null) // Time out
const time24 = ref('14:45') // 'HH:mm' in/out
const timeDate = shallowRef(null) // JS Date (today at that time)
const timeStep = shallowRef(null)

// 4 · constraints
const bounded = shallowRef(null)
const holidays = [new CalendarDate(2026, 12, 25), { start: new CalendarDate(2026, 12, 29), end: new CalendarDate(2027, 1, 2) }]
const blocked = shallowRef(null)
const weekdaysOff = shallowRef(null) // no Sat / Sun
const custom = shallowRef(null)
const pastOff = [{ end: now.subtract({ days: 1 }) }] // open-ended rule: everything before today
const noPast = shallowRef(null)
const unavailable = shallowRef({ start: null, end: null })
const isBooked = d => d.day % 10 === 0 // cannot be selected, and ranges cannot span it

// 5 · shortcuts, chips, formats
const customShortcuts = [
  { key: 'next7', label: { en: 'Next 7 days', km: '៧ ថ្ងៃខាងមុខ', zh: '未来7天' }, value: n => ({ start: n, end: n.add({ days: 6 }) }) },
  { key: 'q4', label: { en: 'Q4 2026', km: 'ត្រីមាស ៤', zh: '第四季度' }, value: { start: new CalendarDate(2026, 10, 1), end: new CalendarDate(2026, 12, 31) } },
]
const withShortcuts = shallowRef({ start: null, end: null })
const noShortcuts = shallowRef(null)
const chips = shallowRef(null)
const chip = d => (d.day === 15 ? 'success' : d.day === 25 ? 'error' : null)
const fmtDate = shallowRef(now)
const formats = {
  iso: 'iso', // rdate key
  long: 'dateLong', // rdate key
  custom: { en: 'EEE, dd/MM/yyyy', km: 'dd/MM/yyyy', zh: 'yyyy年MM月dd日' }, // per language
}

// 6 · validation: Zod, built-in, exposed api
const form = ref({ birth: null, trip: { start: null, end: null } })
const errors = ref({})
const schema = z.object({
  birth: z.string({ message: 'Birth date is required' }).min(1, 'Birth date is required')
    .refine(v => v <= now.toString(), 'Birth date cannot be in the future'),
  trip: z.object({ start: z.string().min(1), end: z.string().min(1) }, { message: 'Trip dates are required' })
    .refine(r => r.end >= r.start, 'End must not be before start'),
})
function submit() {
  const r = schema.safeParse(form.value)
  errors.value = r.success ? {} : Object.fromEntries(r.error.issues.map(i => [i.path[0], i.message]))
}

const required = shallowRef(null)
const validity = ref({ valid: true, message: '' })
const picker = useTemplateRef('picker')

// 7 · events, controlled open, slots
const controlled = shallowRef(null)
const isOpen = ref(false)
const log = ref([])
const push = (name, value) => { log.value.unshift(`${name}: ${JSON.stringify(value)}`); log.value.splice(5) }

// 8 · states, sizes, native form
const locked = shallowRef(now)
const posted = shallowRef(null)
const postedRange = shallowRef({ start: null, end: null })
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']
</script>

<template>
  <div :key="lang" class="use">
    <header class="use__bar">
      <h1>RDatePicker</h1>
      <div class="use__lang">
        <button v-for="l in ['en', 'km', 'zh']" :key="l" type="button" :class="{ on: lang === l }" @click="lang = l">{{ l }}</button>
      </div>
    </header>

    <section>
      <h2>1 · Date: basics &amp; value types</h2>
      <div class="use__grid">
        <RDatePicker v-model="basic" label="Basic" hint="Click, pick a day" />
        <RDatePicker v-model="prefilled" label="Pre-filled (CalendarDate)" />
        <RDatePicker v-model="asIso" value-type="iso" label="ISO string" :hint="`model: ${asIso}`" />
        <RDatePicker v-model="asDate" value-type="date" label="JS Date" :hint="`model: ${asDate}`" />
        <RDatePicker v-model="fromString" value-type="iso" label="Bound to a string" />
      </div>
    </section>

    <section>
      <h2>2 · Date range</h2>
      <div class="use__grid">
        <RDatePicker v-model="range" range label="Range" />
        <RDatePicker v-model="rangeIso" range value-type="iso" label="ISO range" :hint="JSON.stringify(rangeIso)" />
        <RDatePicker v-model="stay" range :min-days="2" :max-days="7" :min-value="now" label="Stay: 2–7 days" hint="Too short / too long picks are rejected in the footer" />
        <RDatePicker v-model="threeMonths" range :number-of-months="3" label="3 months (1 on phones)" />
        <RDatePicker v-model="stayOpen" range :close-on-select="false" label="Stay open after selecting" />
      </div>
    </section>

    <section>
      <h2>3 · Time modes (like RDatePicker_v1)</h2>
      <div class="use__grid">
        <RDatePicker v-model="dt12" mode="dateTime" label="dateTime · 12-hour" hint="Pick a day, scroll the drums, press Done" />
        <RDatePicker v-model="dt24" mode="dateTime" is24hr value-type="iso" label="dateTime · 24-hour · ISO" :hint="`model: ${dt24}`" />
        <RDatePicker v-model="dtDate" mode="dateTime" value-type="date" label="dateTime · JS Date" />
        <RDatePicker v-model="dtStep" mode="dateTime" is24hr :minute-step="15" label="dateTime · 15-min step" />
        <RDatePicker v-model="time12" mode="time" label="time · 12-hour" />
        <RDatePicker v-model="time24" mode="time" is24hr value-type="iso" label="time · 24-hour · 'HH:mm'" :hint="`model: ${time24}`" />
        <RDatePicker v-model="timeDate" mode="time" value-type="date" label="time · JS Date (today)" />
        <RDatePicker v-model="timeStep" mode="time" :minute-step="30" label="time · 30-min step" />
      </div>
    </section>

    <section>
      <h2>4 · Constraints</h2>
      <div class="use__grid">
        <RDatePicker v-model="bounded" :min-value="now" :max-value="now.add({ months: 3 })" label="Next 3 months only" />
        <RDatePicker v-model="blocked" :disabled-dates="holidays" label="Holidays disabled" hint="25 Dec and 29 Dec – 2 Jan" />
        <RDatePicker v-model="weekdaysOff" :disabled-weekdays="[0, 6]" label="No weekends" />
        <RDatePicker v-model="custom" :is-date-disabled="d => d.day % 2 === 0" label="Custom rule: odd days only" />
        <RDatePicker v-model="noPast" :disabled-dates="pastOff" label="No past dates (open-ended rule)" />
        <RDatePicker v-model="unavailable" range :is-date-unavailable="isBooked" label="Booked days block ranges" />
        <RDatePicker v-model="bounded" :week-starts-on="1" label="Week starts Monday" />
      </div>
    </section>

    <section>
      <h2>5 · Shortcuts · day chips · slots · formats</h2>
      <div class="use__grid">
        <RDatePicker v-model="withShortcuts" range :shortcuts="customShortcuts" label="Custom shortcuts" />
        <RDatePicker v-model="noShortcuts" :shortcuts="false" label="No shortcuts" />
        <RDatePicker v-model="chips" :day-chip="chip" label="Day chips (15th green, 25th red)">
          <template #leading><UIcon name="i-lucide-party-popper" /></template>
          <template #footer="{ close }"><button type="button" class="use__btn" @click="close()">Close</button></template>
        </RDatePicker>
        <RDatePicker v-model="fmtDate" label="Default format" />
        <RDatePicker v-model="fmtDate" :display-format="formats.iso" label="rdate key: iso" />
        <RDatePicker v-model="fmtDate" :display-format="formats.long" label="rdate key: dateLong" />
        <RDatePicker v-model="fmtDate" :display-format="formats.custom" label="Per-language pattern" />
        <RDatePicker v-model="basic" :calendar-props="{ weekNumbers: true }" label="calendarProps (week numbers)" />
      </div>
    </section>

    <section>
      <h2>6 · Labels per language</h2>
      <div class="use__grid">
        <RDatePicker
          v-model="basic"
          :label="{ en: 'Birth date', km: 'ថ្ងៃកំណើត', zh: '出生日期' }"
          :hint="{ en: 'As on your ID', km: 'ដូចក្នុងអត្តសញ្ញាណប័ណ្ណ', zh: '与证件一致' }"
          :placeholder="{ en: 'Pick a date', km: 'ជ្រើសថ្ងៃ', zh: '选择日期' }"
        />
      </div>
    </section>

    <section>
      <h2>7 · Validation</h2>
      <div class="use__grid">
        <RDatePicker v-model="form.birth" value-type="iso" label="Zod: birth date" :error="errors.birth" required />
        <RDatePicker v-model="form.trip" range value-type="iso" label="Zod: trip" :error="errors.trip" required />
        <div class="use__stack"><button type="button" class="use__btn" @click="submit">Save</button></div>

        <RDatePicker ref="picker" v-model="required" label="Built-in (errors show after the popover closes)" required @validate="validity = $event" />
        <div class="use__stack">
          <code>valid: {{ validity.valid }} · {{ validity.message || '-' }}</code>
          <button type="button" class="use__btn" @click="picker?.validate()">validate()</button>
          <button type="button" class="use__btn" @click="picker?.open()">open()</button>
          <button type="button" class="use__btn" @click="picker?.clear()">clear()</button>
          <button type="button" class="use__btn" @click="picker?.focus()">focus()</button>
        </div>
      </div>
    </section>

    <section>
      <h2>8 · Events &amp; controlled open</h2>
      <div class="use__grid">
        <RDatePicker
          v-model="controlled"
          v-model:open="isOpen"
          label="Controlled"
          @change="push('change', $event)"
          @clear="push('clear', null)"
          @validate="push('validate', $event)"
        />
        <div class="use__stack">
          <code>open: {{ isOpen }}</code>
          <button type="button" class="use__btn" @click="isOpen = !isOpen">toggle</button>
          <code v-for="(entry, i) in log" :key="i">{{ entry }}</code>
        </div>
      </div>
    </section>

    <section>
      <h2>9 · States &amp; sizes</h2>
      <div class="use__grid">
        <RDatePicker v-model="locked" readonly label="Readonly" />
        <RDatePicker v-model="locked" disabled label="Disabled" />
        <RDatePicker v-model="basic" error="Something is wrong with this date" label="External error" />
        <RDatePicker v-model="basic" :clearable="false" label="Not clearable" />
        <RDatePicker v-for="s in sizes" :key="s" v-model="basic" :size="s" :label="`size ${s}`" />
      </div>
    </section>

    <section>
      <h2>10 · Native form</h2>
      <form class="use__stack" @submit.prevent="e => push('form', Object.fromEntries(new FormData(e.target)))">
        <RDatePicker v-model="posted" name="appointment" mode="dateTime" is24hr label="Posts appointment=yyyy-MM-ddTHH:mm" />
        <RDatePicker v-model="postedRange" range name="period" label="Posts period_start / period_end" />
        <button type="submit" class="use__btn">Submit</button>
        <code v-if="log[0]?.startsWith('form')">{{ log[0] }}</code>
      </form>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.use {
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