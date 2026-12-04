<script setup>
/**
 * RTimePicker: complete usage in one component (drop in pages/ to preview).
 * Language = app language (tBy cookie). The switcher writes that cookie and remounts.
 */
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { Time } from '@internationalized/date'
import { z } from 'zod'

// language switcher (use the same cookie as str.langCode)
const langCookie = useCookie('i18n_redirected')
const lang = computed({ get: () => langCookie.value || 'en', set: (v) => { langCookie.value = v } })

// basics + value types
const basic = shallowRef(null)
const prefilled = shallowRef(new Time(9, 30)) // Time in, Time out
const asString = ref('14:45') // string in, 'HH:mm' out
const asDate = shallowRef(new Date(2026, 11, 4, 18, 5)) // Date in, Time out

// format / step
const h24 = shallowRef(null)
const hourOnly = shallowRef(null)
const step15 = shallowRef(null)

// constraints
const office = shallowRef(null)
const noLunch = shallowRef(null)
const isLunch = t => t.hour === 12

// shortcuts
const presets = [
  { key: 'open', label: { en: 'Opening', km: 'ម៉ោងបើក', zh: '开门' }, value: '08:00' },
  { key: 'close', label: { en: 'Closing', km: 'ម៉ោងបិទ', zh: '关门' }, value: () => new Time(17, 0) },
]
const withPresets = shallowRef(null)
const noShortcuts = shallowRef(null)

// validation: Zod + built-in + exposed api
const form = ref({ open: null })
const errors = ref({})
const schema = z.object({
  open: z.string({ message: 'Opening time is required' }).min(1, 'Opening time is required'),
})
function submit() {
  const r = schema.safeParse(form.value)
  errors.value = r.success ? {} : Object.fromEntries(r.error.issues.map(i => [i.path[0], i.message]))
}

const required = shallowRef(null)
const validity = ref({ valid: true, message: '' })
const picker = useTemplateRef('picker')

// events + controlled open
const controlled = shallowRef(null)
const isOpen = ref(false)
const log = ref([])
const push = (name, value) => { log.value.unshift(`${name}: ${JSON.stringify(value)}`); log.value.splice(5) }

// states + native form
const locked = shallowRef(new Time(8, 0))
const posted = shallowRef(null)
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']
</script>

<template>
  <div :key="lang" class="use">
    <header class="use__bar">
      <h1>RTimePicker</h1>
      <div class="use__lang">
        <button v-for="l in ['en', 'km', 'zh']" :key="l" type="button" :class="{ on: lang === l }" @click="lang = l">{{ l }}</button>
      </div>
    </header>

    <section>
      <h2>Basic &amp; value types</h2>
      <div class="use__grid">
        <RTimePicker v-model="basic" label="Basic" hint="Click, scroll the drums, press Done" />
        <RTimePicker v-model="prefilled" label="Pre-filled (Time)" />
        <RTimePicker v-model="asString" value-type="string" label="String" :hint="`model: ${asString}`" />
        <RTimePicker v-model="asDate" label="From a Date" />
      </div>
    </section>

    <section>
      <h2>Format &amp; step</h2>
      <div class="use__grid">
        <RTimePicker v-model="h24" :hour-cycle="24" label="24-hour" />
        <RTimePicker v-model="hourOnly" granularity="hour" label="Hour only" />
        <RTimePicker v-model="step15" :minute-step="15" label="15-minute step" />
      </div>
    </section>

    <section>
      <h2>Constraints</h2>
      <div class="use__grid">
        <RTimePicker v-model="office" min-value="08:00" max-value="17:00" label="Office hours (08:00 – 17:00)" />
        <RTimePicker v-model="noLunch" :is-time-disabled="isLunch" label="Lunch hour blocked" />
      </div>
    </section>

    <section>
      <h2>Shortcuts</h2>
      <div class="use__grid">
        <RTimePicker v-model="basic" label="Default ('Now')" />
        <RTimePicker v-model="withPresets" :shortcuts="presets" label="Custom" />
        <RTimePicker v-model="noShortcuts" :shortcuts="false" label="None" />
      </div>
    </section>

    <section>
      <h2>Labels per language</h2>
      <div class="use__grid">
        <RTimePicker
          v-model="basic"
          :label="{ en: 'Opens at', km: 'បើកម៉ោង', zh: '开门时间' }"
          :hint="{ en: 'Local time', km: 'ម៉ោងក្នុងស្រុក', zh: '当地时间' }"
          :placeholder="{ en: 'Pick a time', km: 'ជ្រើសម៉ោង', zh: '选择时间' }"
        />
      </div>
    </section>

    <section>
      <h2>Validation</h2>
      <div class="use__grid">
        <RTimePicker v-model="form.open" value-type="string" label="Zod (press Save)" :error="errors.open" required />
        <div class="use__stack">
          <button type="button" class="use__btn" @click="submit">Save</button>
        </div>

        <RTimePicker ref="picker" v-model="required" label="Built-in (errors show after the popover closes)" required @validate="validity = $event" />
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
      <h2>Events &amp; controlled open</h2>
      <div class="use__grid">
        <RTimePicker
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
      <h2>States &amp; sizes</h2>
      <div class="use__grid">
        <RTimePicker v-model="locked" readonly label="Readonly" />
        <RTimePicker v-model="locked" disabled label="Disabled" />
        <RTimePicker v-model="basic" error="Something is wrong" label="External error" />
        <RTimePicker v-model="basic" :clearable="false" label="Not clearable" />
        <RTimePicker v-for="s in sizes" :key="s" v-model="basic" :size="s" :label="`size ${s}`" />
      </div>
    </section>

    <section>
      <h2>Native form</h2>
      <form class="use__stack" @submit.prevent="e => push('form', Object.fromEntries(new FormData(e.target)))">
        <RTimePicker v-model="posted" name="alarm" label="Posts alarm=HH:mm" />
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