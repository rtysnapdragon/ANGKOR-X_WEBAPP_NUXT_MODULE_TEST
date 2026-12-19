<script setup>
// pages/examples/r-textarea.vue — every RTextarea usage case
import * as z from 'zod'

// ── 1. basic / values ─────────────────────────────────────
const basic     = ref('')
const prefilled = ref('Hello SARIKA')

// ── 2. size / variant / color matrix ──────────────────────
const sizes    = ['xs', 'sm', 'md', 'lg', 'xl']
const variants = ['outline', 'soft', 'subtle', 'ghost', 'none']
const colors   = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral']

// ── 3. slots ──────────────────────────────────────────────
const clearable = ref('Clear me with the trailing button')
const overlay   = ref('')

// ── 4. counter ────────────────────────────────────────────
const limited = ref('')

// ── 5. modelModifiers ─────────────────────────────────────
const trimmed  = ref('')
const lazy     = ref('')
const numbered = ref(null)
const nullable = ref('')

// ── 6. events ─────────────────────────────────────────────
const eventLog = ref([])
const log = (name, e) => {
  eventLog.value.unshift(`${name}${e?.target?.value !== undefined ? `: "${e.target.value}"` : ''}`)
  eventLog.value = eventLog.value.slice(0, 6)
}
const evtValue = ref('')

// ── 7. expose ─────────────────────────────────────────────
const area = useTemplateRef('area')
const nativeLength = ref(null)
const exposed = ref('Use the buttons below')
function readNative() {
  nativeLength.value = area.value?.textareaRef?.value?.length ?? null
}

// ── 8. UForm + UFormField validation ──────────────────────
const schema = z.object({
  note:   z.string().min(10, 'Must be at least 10 characters'),
  remark: z.string().max(60, 'Max 60 characters').optional(),
})
const formState = reactive({ note: '', remark: '' })
const formDisabled = ref(false)
const toast = useToast()
function onSubmit(event) {
  toast.add({ title: 'Saved', description: JSON.stringify(event.data), color: 'success' })
}
</script>

<template>
  <div class="demo-page">
    <h1>RTextarea — usage</h1>

    <!-- 1 ─ BASIC ─────────────────────────────────────── -->
    <section>
      <h3>Basic v-model · default i18n placeholder · custom placeholder</h3>
      <RTextarea v-model="basic" />
      <RTextarea v-model="prefilled" placeholder="Custom placeholder" />
      <code>{{ basic }}</code>
    </section>

    <!-- 2 ─ SIZE / VARIANT / COLOR ────────────────────── -->
    <section>
      <h3>size</h3>
      <RTextarea v-for="s in sizes" :key="s" :size="s" :rows="2" :placeholder="`size=${s}`" />
    </section>

    <section>
      <h3>variant</h3>
      <RTextarea v-for="v in variants" :key="v" :variant="v" :rows="2" :placeholder="`variant=${v}`" />
    </section>

    <section>
      <h3>color (focus a field)</h3>
      <RTextarea v-for="c in colors" :key="c" :color="c" :rows="2" :placeholder="`color=${c}`" />
    </section>

    <!-- 3 ─ ROWS / AUTORESIZE / RESIZE ────────────────── -->
    <section>
      <h3>rows · autoresize · maxrows · resize</h3>
      <RTextarea :rows="2" placeholder="rows=2" />
      <RTextarea :rows="1" :maxrows="5" placeholder="autoresize, max 5 rows — keep typing lines" />
      <RTextarea :rows="3" resize="vertical" placeholder="resize=vertical" />
      <RTextarea :rows="3" resize="both" placeholder="resize=both" />
    </section>

    <!-- 4 ─ STATES ────────────────────────────────────── -->
    <section>
      <h3>disabled · readonly · required · highlight · loading</h3>
      <RTextarea disabled model-value="disabled" />
      <RTextarea readonly model-value="readonly" />
      <RTextarea required placeholder="required (native validation inside a plain <form>)" />
      <RTextarea highlight placeholder="highlight" />
      <RTextarea loading placeholder="loading (leading spinner)" />
      <RTextarea loading trailing placeholder="loading + trailing" />
    </section>

    <!-- 5 ─ ICONS / AVATAR ────────────────────────────── -->
    <section>
      <h3>icon · leading-icon · trailing-icon · avatar</h3>
      <RTextarea icon="i-lucide-pencil" placeholder="icon" />
      <RTextarea leading-icon="i-lucide-search" placeholder="leading-icon" />
      <RTextarea trailing-icon="i-lucide-check" placeholder="trailing-icon" />
      <RTextarea :avatar="{ src: 'https://github.com/nuxt.png' }" placeholder="avatar" />
    </section>

    <!-- 6 ─ SLOTS ─────────────────────────────────────── -->
    <section>
      <h3>slots: leading · trailing · default · absolute</h3>

      <RTextarea v-model="clearable" :rows="2">
        <template #leading>
          <UIcon name="i-lucide-message-square" />
        </template>
        <template #trailing>
          <UButton
            v-if="clearable"
            icon="i-lucide-x"
            size="xs"
            color="neutral"
            variant="link"
            aria-label="Clear"
            @click="clearable = ''"
          />
        </template>
      </RTextarea>

      <!-- default slot forwarded to UTextarea -->
      <RTextarea placeholder="default slot (UTextarea's own slot)">
        <UBadge label="draft" size="sm" variant="subtle" class="absolute bottom-2 left-2" />
      </RTextarea>

      <!-- absolute: default slot rendered as bottom-right overlay -->
      <RTextarea v-model="overlay" absolute :rows="3" placeholder="absolute slot">
        <button type="button" class="link" @click="overlay = ''">reset</button>
      </RTextarea>
    </section>

    <!-- 7 ─ COUNTER / LABEL ───────────────────────────── -->
    <section>
      <h3>maxlength counter · show-count=false · floating-label</h3>
      <RTextarea v-model="limited" :maxlength="50" placeholder="max 50 — counter turns red at 90%" />
      <RTextarea :maxlength="50" :show-count="false" placeholder="maxlength enforced, counter hidden" />
      <RTextarea id="notes" floating-label="Notes" placeholder="label linked via id" />
    </section>

    <!-- 8 ─ MODEL MODIFIERS / DEFAULT VALUE ───────────── -->
    <section>
      <h3>modelModifiers · default-value</h3>
      <RTextarea v-model.trim="trimmed" :rows="2" placeholder=".trim" />
      <code>"{{ trimmed }}"</code>
      <RTextarea v-model.lazy="lazy" :rows="2" placeholder=".lazy — updates on blur/change" />
      <code>"{{ lazy }}"</code>
      <RTextarea v-model.number="numbered" :rows="1" placeholder=".number — type digits" />
      <code>{{ typeof numbered }}: {{ numbered }}</code>
      <RTextarea v-model.nullify="nullable" :rows="1" placeholder=".nullify — empty becomes null" />
      <code>{{ nullable === null ? 'null' : `"${nullable}"` }}</code>
      <RTextarea default-value="Uncontrolled initial value" :maxlength="80" />
    </section>

    <!-- 9 ─ EVENTS ────────────────────────────────────── -->
    <section>
      <h3>events: blur · change (declared) · focus · input · keydown (native passthrough)</h3>
      <RTextarea
        v-model="evtValue"
        :rows="2"
        placeholder="type, then blur"
        @focus="log('focus')"
        @blur="log('blur', $event)"
        @change="log('change', $event)"
        @input="log('input', $event)"
        @keydown.ctrl.enter="log('ctrl+enter')"
      />
      <ul><li v-for="(l, i) in eventLog" :key="i">{{ l }}</li></ul>
    </section>

    <!-- 10 ─ EXPOSE ───────────────────────────────────── -->
    <section>
      <h3>expose: textareaRef · focus() · blur() · select()</h3>
      <RTextarea ref="area" v-model="exposed" :rows="2" />
      <div class="row">
        <UButton size="xs" label="focus()" @click="area?.focus()" />
        <UButton size="xs" label="select()" @click="area?.select()" />
        <UButton size="xs" label="blur()" @click="area?.blur()" />
        <UButton size="xs" label="textareaRef.value.length" @click="readNative" />
        <code>{{ nativeLength }}</code>
      </div>
    </section>

    <!-- 11 ─ UI / CLASS / STYLE / NATIVE ATTRS ────────── -->
    <section>
      <h3>ui · class · style · native attributes · CSS variables</h3>
      <!-- ui.base is appended to the wrapper's own classes -->
      <RTextarea :ui="{ base: 'italic', root: 'max-w-md' }" placeholder="ui.base / ui.root" />
      <!-- class & style land on the wrapper root -->
      <RTextarea class="w-1/2" style="margin-inline: auto" placeholder="class + style on root" />
      <!-- anything else falls through to the native <textarea> -->
      <RTextarea spellcheck="false" autocomplete="off" wrap="soft" data-testid="notes-field" placeholder="native attrs" />
      <!-- restyle without touching the component -->
      <RTextarea
        style="--rtxt-radius: 2px; --rtxt-accent: #8b5cf6; --rtxt-ring-width: 0px"
        placeholder="--rtxt-* overrides"
      />
    </section>

    <!-- 12 ─ UFORM / UFORMFIELD ───────────────────────── -->
    <section>
      <h3>UForm + UFormField (validation, error state, form-level disabled)</h3>
      <UForm :schema="schema" :state="formState" :disabled="formDisabled" class="form" @submit="onSubmit">
        <UFormField name="note" label="Note" description="Required" help="At least 10 characters" required>
          <RTextarea v-model="formState.note" :rows="3" :maxlength="200" />
        </UFormField>

        <UFormField name="remark" label="Remark" hint="Optional">
          <RTextarea v-model="formState.remark" autoresize :rows="2" :maxrows="6" variant="soft" />
        </UFormField>

        <div class="row">
          <UButton type="submit" label="Save" />
          <USwitch v-model="formDisabled" label="Disable form" />
        </div>
      </UForm>
    </section>
  </div>
</template>

<style scoped lang="scss">
.demo-page {
  display: grid;
  gap: var(--space-8, 32px);
  max-width: 720px;
  margin-inline: auto;
  padding: var(--space-6, 24px);
  color: var(--c-text);

  section { display: grid; gap: var(--space-2, 8px); }
  h3      { font-size: var(--fs-lg, 0.9rem); font-weight: 600; }
  code    { font-size: var(--fs-md, 0.8rem); color: var(--c-muted); }
  ul      { font-size: var(--fs-md, 0.8rem); color: var(--c-muted); }
  .row    { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2, 8px); }
  .form   { display: grid; gap: var(--space-4, 16px); }
  .link   { color: var(--c-accent); font-size: inherit; cursor: pointer; }
}
</style>