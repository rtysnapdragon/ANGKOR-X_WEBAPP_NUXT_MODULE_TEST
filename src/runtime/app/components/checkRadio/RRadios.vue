<template>
  <URadioGroup
    v-bind="$attrs"
    v-model="model"
    :options="props.options"
    :ui="ui"
    :style="{ '--rrds-accent': accent }"
  >
    <template v-for="(_, name) in $slots" :key="name" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </URadioGroup>
</template>

<script setup>
import { computed, useAttrs } from "vue";

defineOptions({ inheritAttrs: false });

const model = defineModel();
const attrs = useAttrs();
const props = defineProps(['options'])
const HOOKS = ["root", "fieldset", "legend", "item", "container", "base", "indicator", "wrapper", "label", "description"];

// Append rrds-* hooks to the theme; caller's `ui` classes are kept (Nuxt UI merges them).
const ui = computed(() =>
  Object.fromEntries(
    HOOKS.map((k) => [
      k,
      [`rrds-${k}`, k === "root" && `rrds-root--${attrs.variant ?? "list"}`, attrs.ui?.[k]],
    ]),
  ),
);

// Honor URadioGroup's `color` prop; fall back to --c-accent from the design tokens.
const accent = computed(() => {
  const c = attrs.color;
  return c && (c === "neutral" ? "var(--ui-bg-inverted)" : `var(--ui-${c})`);
});
</script>

<style lang="scss">
.rrds-root {
  --rrds-accent: var(--c-accent);
  --rrds-tint: color-mix(in srgb, var(--rrds-accent) 10%, transparent);

  .rrds-legend {
    color: var(--c-text);
    font-weight: 600;
    margin-bottom: 4px;
  }

  .rrds-label {
    color: var(--c-text);
    font-weight: 500;
    cursor: pointer;
  }

  .rrds-description {
    color: var(--c-muted);
  }

  // ── Control ──
  .rrds-base {
    background: var(--bg-surface);
    border: 1.5px solid var(--color-w-b-4);
    box-shadow: none;
    transition:
      border-color 0.15s ease,
      background-color 0.15s ease,
      box-shadow 0.15s ease;

    &:hover:not([data-disabled]) {
      border-color: var(--rrds-accent);
    }
    &:focus-visible {
      outline: 2px solid var(--rrds-accent);
      outline-offset: 2px;
    }
    &[data-state="checked"] {
      background: var(--rrds-accent);
      border-color: var(--rrds-accent);
      box-shadow: 0 0 0 3px var(--rrds-tint);
    }
  }

  .rrds-indicator::after {
    background: #fff;
    animation: rrds-pop 0.18s ease-out;
  }

  // ── Disabled ──
  .rrds-item:has([data-disabled]) {
    opacity: 0.5;
    cursor: not-allowed;

    .rrds-label {
      cursor: not-allowed;
    }
  }

  // ── Card / table variants ──
  &--card,
  &--table {
    .rrds-item {
      padding: 12px 14px;
      background: var(--bg-surface);
      border: 1px solid var(--border-card);
      border-radius: 10px;
      transition:
        border-color 0.15s ease,
        background-color 0.15s ease;

      &:hover:not(:has([data-disabled])) {
        background: var(--c-hover);
      }
      &:has([data-state="checked"]) {
        border-color: var(--rrds-accent);
        background: var(--rrds-tint);
      }
    }
  }

  &--table {
    .rrds-fieldset {
      gap: 0;
    }
    .rrds-item {
      border-radius: 0;
      &:not(:first-child) {
        margin-top: -1px;
      }
      &:first-child {
        border-radius: 10px 10px 0 0;
      }
      &:last-child {
        border-radius: 0 0 10px 10px;
      }
      &:has([data-state="checked"]) {
        position: relative;
        z-index: 1;
      }
    }
  }
}

@keyframes rrds-pop {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}
</style>
