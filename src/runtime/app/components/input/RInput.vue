<script setup>
import { ref, computed, watch, useSlots, inject } from 'vue'

// Object props (not an array): array-syntax props can't Boolean-cast, so `<RInput disabled />`
// etc. arrived as '' (falsy) and silently did nothing.
const props = defineProps({
  // UInput core
  size:           { type: String, default: 'md' },          // xs sm md lg xl
  name:           String,
  type:           { type: String, default: 'text' },
  ui:             { type: Object, default: () => ({}) },
  icon:           String,
  highlight:      Boolean,
  error:          [Boolean, String],
  variant:        String,                                   // outline | soft | subtle | ghost | none
  placeholder:    String,
  autofocus:      Boolean,
  autofocusDelay: Number,
  loading:        Boolean,
  leading:        Boolean,
  trailing:       Boolean,
  loadingIcon:    String,
  leadingIcon:    String,
  trailingIcon:   String,
  autocomplete:   { type: String, default: 'off' },
  disabled:       Boolean,
  readonly:       Boolean,
  min:            [Number, String],
  max:            [Number, String],
  maxlength:      [Number, String],
  color:          String,
  // Layout helpers
  floatingLabel:  String,                                   // label text; enables floating mode
  score:          Boolean,                                  // right-align text
  isLeft:         Boolean,                                  // legacy no-op
  isRight:        Boolean,                                  // legacy no-op
  padded:         Boolean,                                  // legacy (v2) no-op
  // UPinInput
  pininput:       Boolean,
  mask:           Boolean,
  totp:           Boolean,                                  // → UPinInput `otp`
  placeholderPinInput: String,
  length:         { type: [Number, String], default: 6 },
  separator:      [Number, Array],                          // 4.9+: group inputs
  pinInputUI:     { type: Object, default: () => ({}) },
  typePinInput:   { type: String, default: 'number' },
})

const emit = defineEmits(['onFocus', 'onBlur', 'onInput', 'complete'])

const value    = defineModel()
const refInput = ref(null)
const slots    = useSlots()

// ── Derived ────────────────────────────────────────────────────────────────
const isPinInput = computed(() => props.pininput)
const hasValue   = computed(() => value.value !== undefined && value.value !== null && value.value !== '')

// Mirrors UInput's own rule: icon/loading sit on the leading side unless `trailing` is set.
const hasLeading = computed(() => !!(
  slots.leading || props.leadingIcon ||
  ((props.icon || props.loading) && !props.trailing)
))
const hasTrailing = computed(() => !!(
  slots.trailing || props.trailingIcon ||
  ((props.icon || props.loading) && props.trailing)
))
// Passed as CSS vars (not v-bind() in CSS) so the global stylesheet can read them.
const fieldStyle = computed(() => ({
  '--rinp-pl': hasLeading.value ? '35px' : '12px',
  '--rinp-pr': hasTrailing.value ? '35px' : '12px',
}))

// ── Number sanitizer (digits + one dot, max 2 decimals) ────────────────────
watch(value, (v) => {
  if (props.type === 'number' && typeof v === 'string') {
    let clean = v.replace(/[^0-9.]/g, '')
    const parts = clean.split('.')
    if (parts.length > 2) clean = parts[0] + '.' + parts[1]
    if (parts[1]) clean = parts[0] + '.' + parts[1].substring(0, 2)
    if (clean !== v) value.value = clean
  }
})

// ── ui: hook classes per slot; caller's ui is appended, not replacing ──────
function mergeSlots(base, user = {}) {
  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(user)])].map((k) => [
      k,
      [base[k], user[k]].flat().filter(Boolean).join(' '),
    ]),
  )
}

// ── Error state ────────────────────────────────────────────────────────────
// 1) explicit `error` prop
// 2) inside <RFormGroup>: UInput sets aria-invalid on the <input> → styled in CSS
// 3) directly inside <RForm> (no RFormGroup): RForm shares its error list, matched by `name`
const formErrors = inject('rFormErrors', null)
const hasError = computed(
  () => !!props.error || (!!props.name && !!formErrors?.value?.some((e) => e.name === props.name)),
)
const inputUi = computed(() => mergeSlots({
  root:         'w-full',
  base:         ['rty-input error-border-wrapper', hasError.value && 'rty-input--error', props.score && 'rty-input--score'],
  leadingIcon:  'rinp-icon',
  trailingIcon: 'rinp-icon',
}, props.ui))

const pinUi = computed(() => mergeSlots({
  root:      'rinp-pin',
  base:      ['rinp-pin__cell', hasError.value && 'rinp-pin__cell--error'],
  separator: 'rinp-pin__sep',
}, props.pinInputUI))

defineExpose({
  rInput:   () => refInput.value,
  inputRef: refInput,
})
</script>

<template>
  <!-- ══ PinInput mode ══ -->
  <div v-if="isPinInput">
    <UPinInput
      v-model="value"
      :length="length"
      :type="typePinInput"
      :mask="mask"
      :otp="totp"
      :size="size"
      :disabled="disabled"
      :placeholder="placeholderPinInput"
      :separator="separator"
      :color="hasError ? 'error' : color"
      :highlight="highlight"
      :variant="variant"
      :ui="pinUi"
      @complete="emit('complete', $event)"
    >
      <template v-if="$slots.separator" #separator="{ index }">
        <slot name="separator" :index="index" />
      </template>
    </UPinInput>
  </div>

  <!-- ══ Regular input ══ -->
  <div v-else class="rinp-wrap">
    <div class="rinp-field" :class="{ 'rinp-field--floating': floatingLabel }" :style="fieldStyle">
      <UInput
        ref="refInput"
        v-model="value"
        :size="size"
        :name="name"
        :ui="inputUi"
        :type="type"
        :color="hasError ? 'error' : color"
        :highlight="highlight"
        :placeholder="floatingLabel ? ' ' : placeholder"
        :icon="icon"
        :loading="loading"
        :leading="leading"
        :trailing="trailing"
        :loading-icon="loadingIcon"
        :leading-icon="leadingIcon"
        :trailing-icon="trailingIcon"
        :disabled="disabled"
        :readonly="readonly"
        :autocomplete="autocomplete"
        :autofocus="autofocus"
        :autofocus-delay="autofocusDelay"
        :min="min"
        :max="max"
        :maxlength="maxlength"
        :variant="variant"
        class="rinp-input w-full"
        @focus="emit('onFocus', $event)"
        @blur="emit('onBlur', $event)"
        @input="emit('onInput', $event)"
      >
        <template v-if="$slots.leading" #leading><slot name="leading" /></template>
        <template v-if="$slots.trailing" #trailing><slot name="trailing" /></template>
      </UInput>

      <label
        v-if="floatingLabel"
        class="rinp-float-label"
        :class="{ 'rinp-float-label--up': hasValue }"
      >
        <span class="rinp-float-label__text">{{ floatingLabel }}</span>
      </label>
    </div>
  </div>
</template>

<style lang="scss">
// ── Layout ──
.rinp-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  width: 100%;
  font-family: var(--font-400, var(--font-fallback));
}

.rinp-field {
  position: relative;
  flex: 1;
  min-width: 0;
  &--floating { padding-top: 10px; } // room for the raised label
}

// ── Input ──
.rty-input {
  width: 100%;
  height: 38px;
  min-height: 38px;
  padding-block: 0;
  padding-inline: var(--rinp-pl, 12px) var(--rinp-pr, 12px);
  font-family: var(--font-400, var(--font-fallback));
  font-size: 13px;
  color: var(--c-text);
  background: transparent;
  border: 1px solid var(--color-w-b-4);
  border-radius: var(--rounded-md);
  box-shadow: none; // also kills Nuxt UI's ring-based variants
  outline: none;
  transition: border-color var(--t-fast) var(--ease-in-out), box-shadow var(--t-fast) var(--ease-in-out);

  &:focus,
  &:focus-visible {
    border: 1px solid var(--color-primary,var(--c-accent));
  }

  &::placeholder { font-size: 12px; color: var(--c-muted); }

  &:disabled {
    background: var(--color-w-b-5);
    opacity: 0.65;
    cursor: not-allowed;
  }

  // keep transparent background + theme text colour on browser autofill
  &:-webkit-autofill,
  &:-webkit-autofill:hover,
  &:-webkit-autofill:focus {
    -webkit-text-fill-color: var(--c-text);
    caret-color: var(--c-text);
    transition: background-color 99999s ease-in-out 0s;
  }

  // number spinners / Edge reveal
  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  &[type='number'] { -moz-appearance: textfield; appearance: textfield; }
  &::-ms-reveal { display: none; }

  &--score { text-align: end; }

  &--error,
  &[aria-invalid='true'] {
    border-color: var(--r-c-red,red);

    &:focus,
    &:focus-visible {
      border-color: var(--r-c-red,red);
      // box-shadow: 0 0 0 3px color-mix(in srgb, var(--r-c-red,red) 12%, transparent);
    }

    &:-webkit-autofill { -webkit-text-fill-color: var(--r-c-red,red); }
  }
}

.rinp-icon {
  font-size: 15px;
  color: var(--c-muted);
}

// ── Floating label ──
// The label is a sibling of UInput's root, so `input:focus ~ label` can never match;
// :focus-within on the field is what drives the raise-on-focus.
.rinp-float-label {
  position: absolute;
  top: 50%;
  left: var(--rinp-pl, 12px);
  transform: translateY(-50%);
  pointer-events: none;
  transition: top var(--t-fast) var(--ease-in-out), left var(--t-fast) var(--ease-in-out);

  &__text {
    display: inline-block;
    padding: 0 4px;
    font-size: 0.875rem;
    color: var(--c-muted);
    background: var(--bg-surface);
    border-radius: 2px;
    transition: font-size var(--t-fast) var(--ease-in-out), color var(--t-fast) var(--ease-in-out);
  }

  &--up,
  .rinp-field:focus-within > & {
    top: 0;
    left: 12px;

    .rinp-float-label__text {
      font-size: 0.72rem;
      font-weight: 500;
      color: var(--c-accent);
    }
  }
}

// ── PinInput ──
.rinp-pin__cell {
  width: 32px;
  height: 32px;
  padding: 0;
  font-size: 12px;
  text-align: center;
  color: var(--c-text);
  background: transparent;
  border: 1px solid var(--color-w-b-4);
  border-radius: var(--r-sm);
  box-shadow: none;
  outline: none;
  transition: border-color var(--t-fast) var(--ease-in-out), box-shadow var(--t-fast) var(--ease-in-out);

  &:focus,
  &:focus-visible {
    border-color: var(--c-accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-accent) 12%, transparent);
  }

  &:disabled { opacity: 0.65; cursor: not-allowed; }

  &--error,
  &[aria-invalid='true'] { border-color: var(--c-danger); }
}

.rinp-pin__sep { color: var(--color-b-w-3,var(--c-muted)) }
</style>