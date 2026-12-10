<template>
  <label
    class="r-checkbox"
    :class="[
      `r-checkbox--${size}`,
      `r-checkbox--${variant}`,
      {
        'is-checked': checked,
        'is-indeterminate': isIndeterminate,
        'is-disabled': looksDisabled,
        'is-nowrap': nowrap,
        'is-end': indicator === 'end',
        'has-text': hasText(),
      },
      rootAttrs.class,
    ]"
    :style="rootAttrs.style"
    @click.capture="onRootClick"
  >
    <span class="r-checkbox__box">
      <input
        :id="computedId"
        ref="el"
        type="checkbox"
        class="r-checkbox__input"
        :name="name"
        :value="isPrimitive(value) ? value : undefined"
        :checked="checked"
        :disabled="disabled"
        :required="required"
        :aria-disabled="!permitted || undefined"
        :aria-describedby="hasDesc() ? `${computedId}-desc` : undefined"
        v-bind="inputAttrs"
        @change="onChange"
      />
      <span class="r-checkbox__mark" aria-hidden="true">
        <svg viewBox="0 0 16 16" class="r-checkbox__icon">
          <path class="r-checkbox__check" d="M3.5 8.5l3 3 6-7" />
          <path class="r-checkbox__dash" d="M4.5 8h7" />
        </svg>
      </span>
    </span>

    <span v-if="hasText()" class="r-checkbox__text">
      <span
        v-if="hasLabel()"
        class="r-checkbox__label"
        :title="nowrap && typeof label === 'string' ? label : undefined"
      >
        <slot name="label">{{ label }}</slot>
        <span v-if="required" class="r-checkbox__required" aria-hidden="true">*</span>
      </span>
      <span v-if="hasDesc()" :id="`${computedId}-desc`" class="r-checkbox__desc">
        <slot name="description">{{ descText }}</slot>
      </span>
    </span>
  </label>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, useAttrs, useId, useSlots, watch } from 'vue'

defineOptions({ inheritAttrs: false })

/**
 * v-model:
 *  - boolean                     → single checkbox
 *  - 'indeterminate'             → mixed state (like UCheckbox)
 *  - array                       → `value` is added to / removed from the array
 * `class` / `style` go to the root <label>; every other attribute (aria-*, data-*, @click …) goes to the <input>.
 */
const model = defineModel()
const emit = defineEmits(['onChange'])

const props = defineProps({
  label: { type: String, default: undefined },
  description: { type: String, default: undefined },
  help: { type: String, default: undefined }, // alias of `description`
  name: { type: String, default: undefined },
  value: { type: [String, Number, Boolean, Object], default: undefined },
  id: { type: String, default: undefined },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  indeterminate: { type: Boolean, default: false },
  nowrap: { type: Boolean, default: false }, // box + label on one line, label gets an ellipsis
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  variant: { type: String, default: 'list', validator: (v) => ['list', 'card'].includes(v) },
  indicator: { type: String, default: 'start', validator: (v) => ['start', 'end'].includes(v) },
  permission: { type: String, default: undefined },  // action: 'update' | 'assign' ...
  resource:   { type: String, default: undefined },  // Name ក្នុង tree (ឧ. 'Permissions')
})

const slots = useSlots()
const attrs = useAttrs()
const el = ref()
// script
const perm = usePermissionStore()   // ប្រសិនបើមិន auto-import: import { usePermissionStore } from '~/stores/permission'

const toast = useToast()

// មើលទៅដូច disabled ពេលមិនមានសិទ្ធិ ប៉ុន្តែ input មិនត្រូវបានបិទ
const looksDisabled = computed(() => props.disabled || !permitted.value)

let lastToastAt = 0
function denyToast() {
  const now = Date.now()
  if (now - lastToastAt < 1500) return // កុំឲ្យ toast ជាប់គ្នាពេលចុចច្រើនដង
  lastToastAt = now
  toast.add({
    color: 'warning',
    icon: 'i-lucide-lock',
    title: tBy({
      en: "You don't have permission to do this",
      km: 'អ្នកមិនមានសិទ្ធិធ្វើសកម្មភាពនេះទេ',
    }),
  })
}
// capture: ចាប់ click មុនវាទៅដល់ input
function onRootClick(e) {
  if (props.disabled || permitted.value) return
  e.preventDefault() // បញ្ឈប់ការ toggle របស់ browser
  denyToast()
}
const permitted = computed(() => !props.permission || perm.can(props.permission, props.resource))
const isDisabled = computed(() => props.disabled || !permitted.value)

const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))
const inputAttrs = computed(() => {
  const { class: _c, style: _s, ...rest } = attrs
  return rest
})

const uid = useId() // SSR-safe: no Math.random hydration mismatch
const computedId = computed(() => props.id || `r-checkbox-${uid}`)
const descText = computed(() => props.description ?? props.help)

const isPrimitive = (v) => v == null || ['string', 'number', 'boolean'].includes(typeof v)
const hasLabel = () => !!(props.label || slots.label)
const hasDesc = () => !!(descText.value || slots.description)
const hasText = () => hasLabel() || hasDesc()

const checked = computed(() =>
  Array.isArray(model.value) ? model.value.some((v) => Object.is(v, props.value)) : model.value === true,
)
const isIndeterminate = computed(() => props.indeterminate || model.value === 'indeterminate')

// The box is controlled by the model. If the parent rejects a onChange, put the DOM back.
function syncDom() {
  if (!el.value) return
  el.value.checked = checked.value
  el.value.indeterminate = isIndeterminate.value
}

function onChange(e) {
   if (!permitted.value) return syncDom()
  // if (isDisabled.value) return syncDom()
  const on = e.target.checked
  const cur = model.value
  if (Array.isArray(cur)) {
    const without = cur.filter((v) => !Object.is(v, props.value))
    model.value = on ? [...without, props.value] : without
  } else {
    model.value = on
  }
  emit('onChange', e)
  nextTick(syncDom)
}

watch(isIndeterminate, syncDom, { flush: 'post' })
onMounted(syncDom)

defineExpose({ focus: () => el.value?.focus() })
</script>

<style lang="scss">
.r-checkbox {
  --rc-accent: var(--color-primary, #2563eb);
  --rc-size: 16px;
  --rc-radius: 5px;
  --rc-ease: cubic-bezier(0.2, 0, 0, 1);

  position: relative;
  display: inline-grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  column-gap: 8px;
  min-width: 0;
  max-width: 100%;
  vertical-align: middle;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-w-b-1);
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  &:not(.has-text) { grid-template-columns: auto; }
  &.is-end.has-text { grid-template-columns: minmax(0, 1fr) auto; }
  &.is-end .r-checkbox__box { order: 2; }

  &--sm { --rc-size: 14px; --rc-radius: 4px; font-size: 12px; }
  &--lg { --rc-size: 19px; --rc-radius: 6px; font-size: 14px; }

  // ── box ──
  &__box {
    position: relative;
    display: grid;
    flex: none;
    width: var(--rc-size);
    height: var(--rc-size);
  }
  &.has-text &__box { margin-top: calc((1.5em - var(--rc-size)) / 2); }

  // the real input: invisible, slightly larger than the box for an easier click / tap target
  &__input {
    position: absolute;
    inset: -4px;
    z-index: 1;
    width: calc(100% + 8px);
    height: calc(100% + 8px);
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }

  &__mark {
    grid-area: 1 / 1;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    border: 1.5px solid var(--color-w-b-3);
    border-radius: var(--rc-radius);
    background: var(--bg-content, var(--bg-content, transparent));
    color: var(--c-text);
    pointer-events: none;
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease,
      box-shadow 0.2s ease,
      transform 0.15s var(--rc-ease);
  }

  &__icon {
    width: 82%;
    height: 82%;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
    overflow: visible;
  }
  &__check {
    stroke-dasharray: 16;
    stroke-dashoffset: 16;
    transition: stroke-dashoffset 0.22s var(--rc-ease) 0.04s;
  }
  &__dash {
    opacity: 0;
    transform: scaleX(0.4);
    transform-origin: center;
    transition: opacity 0.15s ease, transform 0.2s var(--rc-ease);
  }

  // checked / mixed
  &__input:checked ~ &__mark,
  &__input:indeterminate ~ &__mark {
    // border-color: var(--rc-accent);
    border: none;
    // background: var(--rc-accent);
    background: var(--bg-active);
  }
  &__input:checked ~ &__mark &__check { stroke-dashoffset: 0; }
  &__input:indeterminate ~ &__mark &__check { stroke-dashoffset: 16; transition-delay: 0s; }
  &__input:indeterminate ~ &__mark &__dash { opacity: 1; transform: scaleX(1); }

  // hover / press / focus
  &:hover:not(.is-disabled) &__input:not(:checked):not(:indeterminate) ~ &__mark {
    border-color: var(--rc-accent);
    // box-shadow: 0 0 0 4px color-mix(in srgb, var(--rc-accent) 14%, transparent);
  }
  // &:hover:not(.is-disabled) &__input:is(:checked, :indeterminate) ~ &__mark {
  //   box-shadow: 0 0 0 4px color-mix(in srgb, var(--rc-accent) 18%, transparent);
  // }
  // &:active:not(.is-disabled) &__mark { transform: scale(0.9); }
  &__input:focus-visible ~ &__mark {
    outline: 2px solid color-mix(in srgb, var(--rc-accent) 55%, transparent);
    outline-offset: 2px;
  }

  // ── text ──
  &__text { display: grid; min-width: 0; }
  &__label { display: block; overflow-wrap: anywhere; }
  &__desc {
    display: block;
    font-size: 0.92em;
    line-height: 1.4;
    color: var(--color-w-b-2);
    overflow-wrap: anywhere;
  }
  &__required { margin-left: 3px; color: var(--c-danger, #dc2626); }

  &.is-nowrap &__label,
  &.is-nowrap &__desc {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow-wrap: normal;
  }

  &.is-disabled { cursor: not-allowed; opacity: 0.55; }

  // ── card variant: the whole bordered card is the hit area ──
  &--card {
    display: grid;
    box-sizing: border-box;
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--color-w-b-4);
    border-radius: 10px;
    transition: border-color 0.15s ease, background-color 0.15s ease;

    &:hover:not(.is-disabled) { border-color: color-mix(in srgb, var(--rc-accent) 50%, var(--color-w-b-4)); }
    &.is-checked,
    &.is-indeterminate {
      border-color: var(--rc-accent);
      background: color-mix(in srgb, var(--rc-accent) 7%, transparent);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .r-checkbox,
  .r-checkbox__mark,
  .r-checkbox__check,
  .r-checkbox__dash { transition: none !important; }
}
</style>
