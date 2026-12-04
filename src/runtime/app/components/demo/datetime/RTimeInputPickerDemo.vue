<script setup>
/**
 * RTimeInputPicker: live examples (drop in pages/ to preview). Language = app language (tBy cookie).
 */
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { Time } from '@internationalized/date'
import { z } from 'zod'

const langCookie = useCookie('i18n_redirected') // use the same cookie as str.langCode
const lang = computed({ get: () => langCookie.value || 'en', set: (v) => { langCookie.value = v } })

// 1 · basics
const basic = shallowRef(null)
const prefilled = shallowRef(new Time(9, 30))
const range = shallowRef({ start: new Time(9, 0), end: new Time(17, 30) })

// 2 · formats
const h24 = shallowRef(null)
const hourOnly = shallowRef(null)
const step15 = shallowRef(null)
const asString = ref('14:45') // string in, string out
const asStringRange = ref({ start: null, end: null })

// 3 · constraints
const office = shallowRef(null)
const lunchOff = shallowRef(null)
const isLunch = t => t.hour === 12 // 12:00 – 12:59 blocked
const shift = shallowRef({ start: null, end: null })
const overnight = shallowRef({ start: new Time(22, 0), end: new Time(6, 0) })

// 4 · shortcuts
const presets = [
  { key: 'am', label: { en: 'Morning', km: 'ពេលព្រឹក', zh: '上午' }, value: { start: new Time(8, 0), end: new Time(12, 0) } },
  { key: 'pm', label: { en: 'Afternoon', km: 'ពេលរសៀល', zh: '下午' }, value: { start: new Time(13, 0), end: new Time(17, 0) } },
  { key: 'office', label: { en: 'Office hours', km: 'ម៉ោងការិយាល័យ', zh: '办公时间' }, value: { start: new Time(8, 0), end: new Time(17, 0) } },
]
const withPresets = shallowRef({ start: null, end: null })
const noShortcuts = shallowRef(null)

// 5 · validation
const schema = z.object({
  open: z.string({ message: 'Opening time is required' }).min(1, 'Opening time is required'),
  hours: z.object({ start: z.string().min(1), end: z.string().min(1) }, { message: 'Hours are required' })
    .refine(r => r.end > r.start, 'Closing must be after opening'),
})
const form = ref({ open: null, hours: { start: null, end: null } })
const errors = ref({})
function submit() {
  const r = schema.safeParse(form.value)
  errors.value = r.success ? {} : Object.fromEntries(r.error.issues.map(i => [i.path[0], i.message]))
}

const reqRef = useTemplateRef('reqRef')
const required = shallowRef(null)
const validity = ref({ valid: true, message: '' })

// 6 · events, open, states
const controlled = shallowRef(null)
const isOpen = ref(false)
const log = ref([])
const push = (n, v) => { log.value.unshift(`${n}: ${JSON.stringify(v)}`); log.value.splice(5) }
const ro = shallowRef(new Time(8, 0))
const hidden = shallowRef(null)
</script>

<template>
  <div :key="lang" class="ex">
    <header class="ex__bar">
      <h1>RTimeInputPicker</h1>
      <div class="ex__lang">
        <button v-for="l in ['en', 'km', 'zh']" :key="l" type="button" :class="{ on: lang === l }" @click="lang = l">{{ l }}</button>
      </div>
    </header>

    <section>
      <h2>1 · Basics</h2>
      <div class="ex__grid">
        <RTimeInputPicker v-model="basic" label="Single time" hint="Type it, or click the clock" />
        <RTimeInputPicker v-model="prefilled" label="Pre-filled" />
        <RTimeInputPicker v-model="range" range label="Range" />
      </div>
    </section>

    <section>
      <h2>2 · Formats &amp; value types</h2>
      <div class="ex__grid">
        <RTimeInputPicker v-model="h24" :hour-cycle="24" label="24-hour" />
        <RTimeInputPicker v-model="hourOnly" granularity="hour" label="Hour only" />
        <RTimeInputPicker v-model="step15" :minute-step="15" label="15-minute drum" hint="Typing stays free" />
        <RTimeInputPicker v-model="asString" value-type="string" label="'HH:mm' string" :hint="String(asString)" />
        <RTimeInputPicker v-model="asStringRange" range value-type="string" label="String range" :hint="JSON.stringify(asStringRange)" />
      </div>
    </section>

    <section>
      <h2>3 · Constraints</h2>
      <div class="ex__grid">
        <RTimeInputPicker v-model="office" min-value="08:00" max-value="17:00" label="Office hours only" required />
        <RTimeInputPicker v-model="lunchOff" :is-time-disabled="isLunch" label="Lunch hour blocked" />
        <RTimeInputPicker v-model="shift" range :min-duration="60" :max-duration="480" label="Shift: 1–8 hours" />
        <RTimeInputPicker v-model="overnight" range allow-overnight label="Overnight allowed (22:00 → 06:00)" />
      </div>
    </section>

    <section>
      <h2>4 · Shortcuts</h2>
      <div class="ex__grid">
        <RTimeInputPicker v-model="withPresets" range :shortcuts="presets" label="Custom range presets" />
        <RTimeInputPicker v-model="noShortcuts" :shortcuts="false" label="No shortcuts (no 'Now')" />
      </div>
    </section>

    <section>
      <h2>5 · Validation</h2>
      <div class="ex__grid">
        <RTimeInputPicker v-model="form.open" value-type="string" :label="{ en: 'Opens at', km: 'បើកម៉ោង', zh: '开门时间' }" :error="errors.open" required />
        <RTimeInputPicker v-model="form.hours" range value-type="string" label="Hours" :error="errors.hours" required />
      </div>
      <button type="button" class="ex__btn" @click="submit">Validate (Zod)</button>

      <div class="ex__grid" style="margin-top: 16px">
        <RTimeInputPicker ref="reqRef" v-model="required" label="Built-in (shows after leaving the field)" required @validate="validity = $event" />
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
      <h2>6 · Events · open · states · forms</h2>
      <div class="ex__grid">
        <RTimeInputPicker v-model="controlled" v-model:open="isOpen" label="Controlled" @change="push('change', $event)" @clear="push('clear', null)" />
        <div class="ex__stack">
          <code>open: {{ isOpen }}</code>
          <button type="button" class="ex__btn" @click="isOpen = !isOpen">toggle</button>
          <code v-for="(e, i) in log" :key="i">{{ e }}</code>
        </div>
        <RTimeInputPicker v-model="basic" auto-open label="auto-open (opens on focus)" />
        <RTimeInputPicker v-model="ro" readonly label="Readonly" />
        <RTimeInputPicker v-model="ro" disabled label="Disabled" />
        <RTimeInputPicker v-model="basic" error="Something is wrong" label="External error" />
        <RTimeInputPicker v-for="s in ['xs', 'sm', 'md', 'lg', 'xl']" :key="s" v-model="basic" :size="s" :label="`size ${s}`" />
        <form class="ex__stack" @submit.prevent="e => push('form', Object.fromEntries(new FormData(e.target)))">
          <RTimeInputPicker v-model="hidden" name="alarm" label="Posts as hidden input" />
          <RTimeInputPicker v-model="withPresets" range name="shift" label="Posts shift_start / shift_end" />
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