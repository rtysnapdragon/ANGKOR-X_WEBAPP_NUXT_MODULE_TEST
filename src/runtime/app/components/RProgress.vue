<template>
  <UProgress
    v-model="modelValue"
    v-model:max="max"
    :as="as"
    :status="status"
    :inverted="inverted"
    :size="size"
    :color="color"
    :orientation="orientation"
    :animation="animation"
    :ui="mergedUi"
    class="rty-progress"
  >
    <!-- Forward every slot (status, step-0, step-1, ...) to UProgress -->
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData || {}" />
    </template>
  </UProgress>
</template>

<script setup>
const props = defineProps({
  as: { type: [String, Object], default: undefined },
  status: { type: Boolean, default: false },
  inverted: { type: Boolean, default: false },
  size: { type: String, default: "md" }, // xs | sm | md | lg | xl
  color: { type: String, default: "primary" },
  orientation: { type: String, default: "horizontal" }, // horizontal | vertical
  animation: { type: String, default: "carousel" }, // carousel | carousel-inverse | swing | elastic
  ui: { type: Object, default: () => ({}) },
});

// v-model: number = determinate, null/undefined = indeterminate (uses `animation`)
// v-model:max: number, or an array of step labels (renders step-N slots)
const modelValue = defineModel({ type: Number, default: null });
const max = defineModel("max", { type: [Number, Array], default: 100 });

// RProgress defaults. Consumer `ui` is appended last so it wins on conflicts
// (UProgress runs the result through tailwind-merge).
const DEFAULT_UI = {
  root: "gap-1.5",
  base: "rounded-full bg-accented/60",
  indicator: "rounded-full transition-[transform,background-color] duration-500 ease-out",
  status: "text-xs font-medium tabular-nums text-muted",
  steps: "text-xs font-medium text-muted",
  step: "truncate transition-colors duration-300",
};

const mergedUi = computed(() => {
  const keys = new Set([...Object.keys(DEFAULT_UI), ...Object.keys(props.ui)]);
  return Object.fromEntries(
    [...keys].map((key) => [
      key,
      [DEFAULT_UI[key], props.ui[key]].filter(Boolean).join(" "),
    ]),
  );
});
</script>

<style scoped lang="scss">
.rty-progress {
  // Smooth the indicator for users who allow motion, none for those who don't.
  @media (prefers-reduced-motion: reduce) {
    :deep([data-slot="indicator"]) {
      transition: none;
      animation-duration: 3s;
    }
  }
}
</style>



<!-- Usage
<RProgress v-model="percent" />                          determinate
<RProgress :model-value="null" />                        indeterminate, carousel 
<RProgress v-model="percent" status size="lg" color="success" />
<RProgress v-model="percent" orientation="vertical" class="h-40" />
<RProgress v-model="step" :max="['Cart', 'Payment', 'Done']" />

Custom status / step slots pass through
<RProgress v-model="percent" status>
  <template #status="{ percent }">{{ percent }}% uploaded</template>
</RProgress>

Per-instance style override 
<RProgress v-model="percent" :ui="{ indicator: 'bg-linear-to-r from-primary to-secondary' }" /> 
-->