<template>
  <div ref="root" class="r-checkbox-guard" @click.capture="onGuardClick">
    <UCheckbox
      v-bind="$attrs"
      :class="['r-checkbox', { 'is-denied': denied, 'is-nowrap': nowrap }]"
      :model-value="innerValue"
      :label="label"
      :description="descText"
      :value="nativeValue"
      :disabled="disabled"
      :ui="mergedUi"
      :aria-disabled="denied || undefined"
      @update:model-value="onUpdate"
      @change="onChange"
    >
      <!-- Forward every slot the parent provides (description, and any future UCheckbox slots) -->
      <template v-for="name in forwardedSlots" :key="name" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps || {}" />
      </template>

      <!-- label: same slot, plus a native tooltip when nowrap truncates a string label -->
      <template v-if="$slots.label || label" #label="slotProps">
        <slot name="label" v-bind="slotProps || {}">
          <span :title="nowrap ? label : undefined">{{ label }}</span>
        </slot>
      </template>
    </UCheckbox>
  </div>
</template>

<script setup>
import { computed, ref, toRaw, useAttrs, useSlots } from 'vue'

defineOptions({ inheritAttrs: false })

/**
 * v-model:
 *  - boolean         → single checkbox
 *  - 'indeterminate' → mixed state
 *  - array           → `value` is added to / removed from the array
 *
 * Props not declared here (color, icon, indeterminateIcon, loading, as, defaultValue, ui, class, name, id,
 * required, size, variant, indicator, …) are forwarded untouched to <UCheckbox>.
 * Emits: `update:modelValue`, `change` (UCheckbox's native event) and `onChange` (legacy alias).
 * Slots: all UCheckbox slots (`label`, `description`) are forwarded.
 */
const model = defineModel()
const emit = defineEmits(['change', 'onChange'])

const props = defineProps({
  label: { type: String, default: undefined },
  description: { type: String, default: undefined },
  help: { type: String, default: undefined }, // alias of `description`
  value: { type: [String, Number, Boolean, Object], default: undefined },
  disabled: { type: Boolean, default: false },
  indeterminate: { type: Boolean, default: false },
  nowrap: { type: Boolean, default: false }, // single line, label/description get an ellipsis
  permission: { type: String, default: undefined }, // action: 'update' | 'assign' ...
  resource: { type: String, default: undefined }, // node name in the permission tree (e.g. 'Permissions')
})

const slots = useSlots()
const attrs = useAttrs()
const root = ref()
const perm = usePermissionStore()
const toast = useToast()

// ── permission ──
const permitted = computed(() => !props.permission || perm.can(props.permission, props.resource))
const denied = computed(() => !props.disabled && !permitted.value)

let lastToastAt = 0
function denyToast() {
  const now = Date.now()
  if (now - lastToastAt < 1500) return // avoid toast spam on rapid clicks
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

// Capture phase: runs before the click reaches the label / checkbox button, so nothing toggles.
function onGuardClick(e) {
  if (!denied.value) return
  e.preventDefault()
  e.stopPropagation()
  denyToast()
}

// ── model bridge ──
const descText = computed(() => props.description ?? props.help)
// toRaw: a reactive array can hand back proxies while `value` is the raw object (or vice versa).
const isSame = (v) => Object.is(toRaw(v), toRaw(props.value))
const isPrimitive = (v) => v == null || ['string', 'number', 'boolean'].includes(typeof v)
// Objects can't be serialised into a native form value, so only primitives reach the hidden input.
const nativeValue = computed(() => (isPrimitive(props.value) ? props.value : undefined))

const innerValue = computed(() => {
  if (props.indeterminate || model.value === 'indeterminate') return 'indeterminate'
  return Array.isArray(model.value) ? model.value.some(isSame) : model.value === true
})

function onUpdate(next) {
  if (!permitted.value) return // defensive; the guard already blocks the click
  if (Array.isArray(model.value)) {
    const without = model.value.filter((v) => !isSame(v))
    model.value = next === true ? [...without, props.value] : without
  } else {
    model.value = next
  }
}

function onChange(e) {
  if (!permitted.value) return
  emit('change', e)
  emit('onChange', e)
}

// ── slots / ui ──
const forwardedSlots = computed(() => Object.keys(slots).filter((n) => n !== 'label'))

const mergedUi = computed(() => {
  const ui = attrs.ui ?? {}
  const join = (...c) => c.filter(Boolean).join(' ')

  return {
    ...ui,
    base: join(ui.base, 'rty_checkbox--base','data-[state=unchecked]:bg-transparent'),
    root: join(ui.root, props.nowrap && 'min-w-0 max-w-full'),
    wrapper: join(ui.wrapper, props.nowrap && 'min-w-0'),
    label: join(ui.label, props.nowrap && 'truncate'),
    description: join(ui.description, props.nowrap && 'truncate'),
  }
})

defineExpose({
  focus: () => root.value?.querySelector('button, input')?.focus(),
})
</script>

<style lang="scss">
// Layout-neutral wrapper: only exists to intercept clicks in the capture phase.
.r-checkbox-guard {
  display: contents;
}

.r-checkbox {
  &.is-denied {
    cursor: not-allowed;
    opacity: 0.55;

    * { cursor: not-allowed; }
  }
}

.rty_checkbox {
  &--base {
    border-radius: var(--rounded-s);

    &[data-state='unchecked'] {
      background-color: transparent;
      border:1px solid var(--color-primary,var(--ui-primary)) !important;
    }

    &[data-state='checked'] {
      background-color: var(--color-primary,var(--ui-primary));
      border: 0;
    }
  }
}
</style>