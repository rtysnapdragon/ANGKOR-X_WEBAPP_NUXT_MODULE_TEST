<script setup>
// RTextarea — SARIKA  (Nuxt 4 · Nuxt UI 4.9)
//
// Thin wrapper over <UTextarea>. Everything UTextarea supports is forwarded:
//   props   → declared below (undefined = "let UTextarea / app.config decide")
//   v-model → defineModel (+ .trim .lazy .number .nullify via modelModifiers)
//   emits   → blur, change   (focus / input / keydown / … fall through $attrs to the native <textarea>)
//   slots   → leading, trailing, default (all receive UTextarea's `{ ui }` slot props)
//   expose  → textareaRef (native <textarea>), focus(), blur(), select()
//   ui      → merged with the wrapper's own classes (yours are appended, never replaced)
//
// SARIKA extras kept from the previous version:
//   floatingLabel · maxlength counter (showCount) · absolute slot · resize · i18n default placeholder
//
// Styling: SCSS block at the bottom. Tailwind v4 (Nuxt UI 4) puts its utilities in a cascade layer,
// so plain unlayered CSS wins without !important. Tweak the look through the --rtxt-* variables.

import { computed, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  // ── UTextarea core ───────────────────────────────────────
  as:             { type: [String, Object], default: undefined },
  id:             { type: String,  default: undefined },
  name:           { type: String,  default: undefined },
  placeholder:    { type: String,  default: undefined },
  color:          { type: String,  default: undefined },   // primary|secondary|success|info|warning|error|neutral
  variant:        { type: String,  default: undefined },   // outline|soft|subtle|ghost|none
  size:           { type: String,  default: undefined },   // xs|sm|md|lg|xl
  rows:           { type: Number,  default: undefined },
  maxrows:        { type: Number,  default: undefined },
  autoresize:     { type: Boolean, default: true },
  autofocus:      { type: Boolean, default: undefined },
  autofocusDelay: { type: Number,  default: undefined },
  required:       { type: Boolean, default: undefined },
  disabled:       { type: Boolean, default: undefined },
  readonly:       { type: Boolean, default: undefined },
  highlight:      { type: Boolean, default: undefined },
  maxlength:      { type: Number,  default: undefined },
  defaultValue:   { type: [String, Number], default: undefined },
  // ── Icons / leading / trailing ───────────────────────────
  icon:           { type: String,  default: undefined },
  leading:        { type: Boolean, default: undefined },
  leadingIcon:    { type: String,  default: undefined },
  trailing:       { type: Boolean, default: undefined },
  trailingIcon:   { type: String,  default: undefined },
  loading:        { type: Boolean, default: undefined },
  loadingIcon:    { type: String,  default: undefined },
  avatar:         { type: Object,  default: undefined },
  // ── Theme ────────────────────────────────────────────────
  ui:             { type: Object,  default: undefined },
  // ── SARIKA extras ────────────────────────────────────────
  floatingLabel:  { type: String,  default: undefined },
  showCount:      { type: Boolean, default: true },        // counter shown when maxlength > 0
  absolute:       { type: Boolean, default: false },       // render default slot as bottom-right overlay
  resize:         { type: String,  default: undefined },   // none|vertical|horizontal|both
})

const emit = defineEmits(['blur', 'change'])

const [model, modelModifiers] = defineModel()
const { locale } = useI18n()
const inner = useTemplateRef('inner')

// ── Placeholder (kept from previous version) ───────────────
const resolvedPlaceholder = computed(() =>
  props.placeholder ?? (locale.value === 'km' ? 'សូមបញ្ចូល…' : 'Enter text…'),
)

// ── Counter ────────────────────────────────────────────────
const limit       = computed(() => Number(props.maxlength || 0))
console.log("limit --------------- ", limit.value)
const showCounter = computed(() => props.showCount && limit.value > 0)
const charCount   = computed(() => String(model.value ?? props.defaultValue ?? '').length)
const nearLimit   = computed(() => charCount.value >= limit.value * 0.9)

// ── ui: append our classes, never replace the caller's ─────
const mergedUi = computed(() => ({
  ...props.ui,
  root: ['w-full', props.ui?.root].filter(Boolean).join(' '),
  base: ['rtxt-textarea',charCount === limit ? 'rtxt-textarea--limit': '', props.ui?.base].filter(Boolean).join(' '),
}))

// class/style belong to our root; everything else goes to UTextarea
function inputAttrs(attrs) {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
}

// ── Expose ─────────────────────────────────────────────────
const textareaRef = computed(() => inner.value?.textareaRef ?? null)

defineExpose({
  textareaRef,                       // same name as UTextarea
  textarea: textareaRef,             // legacy alias
  focus:  () => textareaRef.value?.focus(),
  blur:   () => textareaRef.value?.blur(),
  select: () => textareaRef.value?.select(),
})
</script>

<template>
  <div
    class="rtxt-wrap"
    :class="$attrs.class"
    :style="$attrs.style"
    :data-size="size ?? 'md'"
    :data-variant="variant ?? 'outline'"
    :data-color="color ?? 'primary'"
    :data-resize="resize"
    :data-highlight="highlight ? '' : undefined"
  >
    <label v-if="floatingLabel" class="rtxt-label" :for="id">{{ floatingLabel }}</label>
    <div class="rtxt-field" :class="{ 'rtxt-field--counter': showCounter }">
      <UTextarea
        ref="inner"
        v-model="model"
        v-bind="inputAttrs($attrs)"
        :model-modifiers="modelModifiers"
        :default-value="defaultValue"
        :as="as"
        :id="id"
        :name="name"
        :placeholder="resolvedPlaceholder"
        :color="color"
        :variant="variant"
        :size="size"
        :rows="rows"
        :maxrows="maxrows"
        :autoresize="autoresize"
        :autofocus="autofocus"
        :autofocus-delay="autofocusDelay"
        :required="required"
        :disabled="disabled"
        :readonly="readonly"
        :highlight="highlight"
        :maxlength="maxlength"
        :icon="icon"
        :leading="leading"
        :leading-icon="leadingIcon"
        :trailing="trailing"
        :trailing-icon="trailingIcon"
        :loading="loading"
        :loading-icon="loadingIcon"
        :avatar="avatar"
        :ui="mergedUi"
        @blur="emit('blur', $event)"
        @change="emit('change', $event)"
      >
        <template v-if="$slots.leading" #leading="slotProps">
          <slot name="leading" v-bind="slotProps" />
        </template>

        <template v-if="$slots.trailing" #trailing="slotProps">
          <slot name="trailing" v-bind="slotProps" />
        </template>

        <template v-if="$slots.default && !absolute" #default="slotProps">
          <slot v-bind="slotProps" />
        </template>
      </UTextarea>

      <div
        v-if="showCounter"
        class="rtxt-counter"
        :class="{ 'rtxt-counter--warn': nearLimit }"
        :aria-live="nearLimit ? 'polite' : 'off'"
      >
        {{ charCount }}/{{ limit }}
      </div>

      <div v-if="absolute && $slots.default" class="rtxt-absolute">
        <slot />
      </div>
    </div>
  </div>
</template>

<style lang="scss">
$sizes: xs, sm, md, lg, xl;
$resizes: none, vertical, horizontal, both;
$colors: (
  'primary':   var(--ui-primary, var(--c-accent, #ff8c42)),
  'secondary': var(--ui-secondary, var(--c-info, #60a5fa)),
  'success':   var(--ui-success, var(--c-success, #4ade80)),
  'info':      var(--ui-info, var(--c-info, #60a5fa)),
  'warning':   var(--ui-warning, var(--color-warning, #f59e0b)),
  'error':     var(--ui-error, var(--c-danger, #f87171)),
  'neutral':   var(--ui-text-highlighted, var(--c-text, #1a1510)),
);

// ─────────────────────────────────────────────────────────
// WRAPPER + TOKENS  (override any --rtxt-* from a parent)
// ─────────────────────────────────────────────────────────
.rtxt-wrap {
  --rtxt-accent:        var(--color-primary, var(--c-accent, #ff8c42));
  --rtxt-radius:        var(--rounded-md, 12px);
  --rtxt-border:        var(--color-w-b-4, #cccccc);
  --rtxt-border-hover:  var(--color-w-b-3, #999999);
  --rtxt-bg:            transparent;
  --rtxt-bg-soft:       var(--bg-tertiary, #f1f3f6);
  --rtxt-bg-hover:      var(--c-hover, rgba(0, 0, 0, 0.025));
  --rtxt-text:          var(--c-text, #1a1510);
  --rtxt-muted:         var(--c-muted, #8a7f72);
  --rtxt-danger:        var(--c-danger, #f87171);
  --rtxt-disabled-bg:   var(--r-b-disabled, #efefef);
  --rtxt-disabled-text: var(--r-c-disabled, #858585);
  --rtxt-ring-width:    3px;               // set to 0 to remove the focus halo
  --rtxt-ring:          color-mix(in srgb, var(--rtxt-accent) 18%, transparent);
  --rtxt-fs:            var(--fs-md, 0.8rem);
  --rtxt-py:            8px;

  position:       relative;
  display:        flex;
  flex-direction: column;
  gap:            var(--space-1, 4px);
  width:          100%;
  font-family:    var(--font-400, var(--font-fallback, system-ui, sans-serif));

  // size → font-size / vertical padding from the global size scale
  @each $s in $sizes {
    &[data-size='#{$s}'] {
      --rtxt-fs: var(--fs-#{$s});
      --rtxt-py: calc(var(--py-#{$s}) * 2);
    }
  }

  // color → accent
  @each $name, $value in $colors {
    &[data-color='#{$name}'] { --rtxt-accent: #{$value}; }
  }

  // resize
  @each $r in $resizes {
    &[data-resize='#{$r}'] .rtxt-textarea { resize: #{$r}; }
  }

  // ───────────────────────────────────────────────────────
  // TEXTAREA BASE  (replaces Nuxt UI ring with border)
  // ───────────────────────────────────────────────────────
  .rtxt-textarea {
    color:         var(--rtxt-text);
    font-family:   inherit;
    font-size:     var(--rtxt-fs);
    line-height:   1.6;
    padding-block: var(--rtxt-py);          // padding-inline stays Nuxt UI's (icons/avatar need it)
    background:    var(--rtxt-bg);
    border:        1px solid var(--rtxt-border);
    border-radius: var(--rtxt-radius);
    box-shadow:    none;                    // drops Nuxt UI's ring-*
    transition:    border-color .15s ease, box-shadow .15s ease, background-color .15s ease;

    &::placeholder { color: var(--rtxt-muted); }
  }

  // ───────────────────────────────────────────────────────
  // VARIANTS  (before state rules so states win on equal specificity)
  // ───────────────────────────────────────────────────────
  &[data-variant='soft'] .rtxt-textarea   { background: var(--rtxt-bg-soft); border-color: transparent; }
  &[data-variant='subtle'] .rtxt-textarea { background: var(--rtxt-bg-soft); }
  &[data-variant='ghost'] .rtxt-textarea  { border-color: transparent; }
  &[data-variant='none'] .rtxt-textarea   { border-color: transparent; padding-block: 0; }

  // ───────────────────────────────────────────────────────
  // STATES
  // ───────────────────────────────────────────────────────
  .rtxt-textarea:hover:not(:disabled):not(:focus) {
    border-color: var(--rtxt-border-hover);
  }
  &[data-variant='ghost'] .rtxt-textarea:hover:not(:disabled):not(:focus) {
    border-color: transparent;
    background:   var(--rtxt-bg-hover);
  }

  .rtxt-textarea:focus,
  .rtxt-textarea:focus-visible {
    outline:      none;
    border-color: var(--color-primary,var(--rtxt-accent));
    box-shadow: none;
  }

  // highlight prop
  &[data-highlight] .rtxt-textarea {
    border-color: var(--rtxt-accent);
    box-shadow: none;
  }

  // error (UFormField sets aria-invalid on the textarea)
  .rtxt-textarea[aria-invalid='true'] {
    --rtxt-ring:  color-mix(in srgb, var(--rtxt-danger) 18%, transparent);
    border-color: var(--rtxt-danger);

    &:focus,
    &:focus-visible { border-color: var(--rtxt-danger); }
  }

  .rtxt-textarea--limit{
    // --rtxt-ring:  color-mix(in srgb, var(--rtxt-danger) 18%, transparent);
    // border-color: var(--rtxt-danger) !important;
    border: 3px solid blue;
    background-color: #fff !important;

    &:focus,
    &:focus-visible { border-color: transparent !important; }
  }

  .rtxt-textarea:read-only:not(:disabled) { background: var(--rtxt-bg-soft); }

  .rtxt-textarea:disabled {
    background: var(--rtxt-disabled-bg);
    color:      var(--rtxt-disabled-text);
    opacity:    .65;
    cursor:     not-allowed;
  }

  &[data-variant='none'] .rtxt-textarea:focus,
  &[data-variant='none'] .rtxt-textarea:focus-visible {
    border-color: transparent;
    box-shadow:   none;
  }

  // ───────────────────────────────────────────────────────
  // LABEL / FIELD / COUNTER / ABSOLUTE SLOT
  // ───────────────────────────────────────────────────────
  .rtxt-label {
    font-size:   var(--fs-md, 0.8rem);
    font-weight: 500;
    color:       var(--rtxt-muted);
  }

  .rtxt-field {
    position: relative;
    width:    100%;

    &--counter .rtxt-textarea {
      padding-block-end: calc(var(--rtxt-py) + 1rem);   // room for the counter
    }
  }

  .rtxt-counter {
    position:       absolute;
    inset-inline-end: var(--space-3, 12px);
    inset-block-end:  var(--space-1, 4px);
    z-index:        2;
    font-size:      var(--fs-xs, 0.625rem);
    color:          var(--rtxt-muted);
    pointer-events: none;
    font-variant-numeric: tabular-nums;

    &--warn { color: var(--rtxt-danger); font-weight: 600; }
  }

  .rtxt-absolute {
    position:         absolute;
    inset-inline-end: var(--space-3, 12px);
    inset-block-end:  var(--space-2, 8px);
    z-index:          2;
    font-size:        var(--fs-xs, 0.625rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rtxt-wrap .rtxt-textarea { transition: none; }
}
</style>