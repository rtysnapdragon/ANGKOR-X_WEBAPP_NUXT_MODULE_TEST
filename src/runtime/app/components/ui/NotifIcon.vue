<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 16 16"
    fill="none"
    class="notif-icon"
    :style="style"
    role="presentation"
    aria-hidden="true"
  >
    <path
      d="M3 11l.6-5a4.4 4.4 0 0 1 8.8 0L13 11zM5 11a3 3 0 0 0 6 0"
      :stroke-width="strokeWidth"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
  </svg>
</template>

<script setup>
const props = defineProps({
  size: { type: [Number, String], default: 17 },
  strokeWidth: { type: [Number, String], default: 1.25 },
  color: String,     // light-mode stroke (default: currentColor)
  darkColor: String, // dark-mode stroke (default: same as color)
  opacity: { type: [Number, String], default: 0.5 },
  hoverOpacity: { type: [Number, String], default: 1 },
})

const style = computed(() => ({
  '--ni-color': props.color,
  '--ni-color-dark': props.darkColor,
  '--ni-opacity': props.opacity,
  '--ni-opacity-hover': props.hoverOpacity,
}))
</script>

<style lang="scss" scoped>
.notif-icon {
  stroke: var(--ni-color, currentColor);
  opacity: var(--ni-opacity, 0.5);
  transition: opacity 0.2s ease, stroke 0.2s ease;

  &:hover { opacity: var(--ni-opacity-hover, 1); }
}

// any ancestor with class "group" brightens the icon on hover
:global(.group:hover) .notif-icon { opacity: var(--ni-opacity-hover, 1); }

:global(.dark) .notif-icon { stroke: var(--ni-color-dark, var(--ni-color, currentColor)); }
</style>