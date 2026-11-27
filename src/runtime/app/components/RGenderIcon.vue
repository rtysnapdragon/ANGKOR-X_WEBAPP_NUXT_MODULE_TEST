<template>
  <span
    class="r-gender-icon"
    :class="[`r-gender-icon--${kind}`, { 'is-colored': colored }]"
    :style="{ '--rgi-size': cssSize }"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : true"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      focusable="false"
    >
      <!-- male: ring + arrow pointing up-right -->
      <template v-if="kind === 'male'">
        <path class="r-gender-icon__ring" d="M10 9a5 5 0 1 0 0 10a5 5 0 1 0 0-10z" />
        <path class="r-gender-icon__mark" d="M13.54 10.46L20 4M15 4h5v5" />
      </template>

      <!-- female: ring + cross -->
      <template v-else-if="kind === 'female'">
        <path class="r-gender-icon__ring" d="M12 4a5 5 0 1 0 0 10a5 5 0 1 0 0-10z" />
        <path class="r-gender-icon__mark" d="M12 14v8M9 19h6" />
      </template>

      <!-- custom: ring + arrow + cross + barred stroke (inclusive symbol) -->
      <template v-else>
        <path class="r-gender-icon__ring" d="M12 9a4 4 0 1 0 0 8a4 4 0 1 0 0-8z" />
        <path class="r-gender-icon__mark" d="M14.83 10.17L20 5M15 5h5v5" />
        <path class="r-gender-icon__mark" d="M12 17v5M9.5 20h5" />
        <path class="r-gender-icon__mark" d="M9.17 10.17L5 6M4.2 7.8l3.6-3.6" />
      </template>
    </svg>
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  /** 0 = male, 1 = female, 2 = custom (any other value is shown as custom too) */
  sex: { type: [Number, String], default: 0 },
  /** number = px, string = any CSS length (e.g. "1.5em") */
  size: { type: [Number, String], default: 20 },
  /** use the gender colours; false = inherit the surrounding text colour */
  colored: { type: Boolean, default: true },
  /** accessible name; without it the icon is decorative (aria-hidden) */
  label: { type: String, default: '' },
})

const kind = computed(() => {
  const n = Number(props.sex)
  if (n === 0) return 'male'
  if (n === 1) return 'female'
  return 'custom'
})

const cssSize = computed(() => (typeof props.size === 'number' ? `${props.size}px` : props.size))
</script>

<style lang="scss" scoped>
// Override from outside with CSS variables, e.g.  .my-row { --gender-male: #0ea5e9 }
$colors: (
  male: var(--gender-male, #3b82f6),
  female: var(--gender-female, #ec4899),
  custom: var(--gender-custom, #8b5cf6),
);

.r-gender-icon {
  --rgi-size: 20px;
  --rgi-color: currentColor;

  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--rgi-size);
  height: var(--rgi-size);
  color: var(--rgi-color);
  vertical-align: middle;

  svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  @each $name, $color in $colors {
    &.is-colored.r-gender-icon--#{$name} {
      --rgi-color: #{$color};
    }
  }
}
</style>
