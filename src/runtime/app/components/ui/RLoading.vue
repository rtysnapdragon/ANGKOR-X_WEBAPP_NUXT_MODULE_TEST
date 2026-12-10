<template>
  <div
    class="w-full h-full flex justify-center items-center rty-loader"
    :class="{
      'rty-hide-lodader': !loading,
      'rty-loader-fullscreen': fullscreen,
    }"
    :style="{ '--rty-loader-size': spinnerSize }"
    role="status"
    aria-live="polite"
    :aria-busy="loading"
    :aria-hidden="!loading"
  >
    <svg class="rty-loading-container" viewBox="0 0 40 40" focusable="false">
      <g class="rty-spinner">
        <path
          v-for="i in VISIBLE_SEGMENTS"
          :key="i"
          class="rty-segment"
          d="M18.6 3.5h2.8L20.7 11h-1.4z"
          :transform="`rotate(${-(i - 1) * STEP_DEG} 20 20)`"
          :opacity="segmentOpacity(i - 1)"
        />
      </g>
    </svg>
  </div>
</template>

<script setup>
const props = defineProps(["loading", "fullscreen", "size"]);
const loading = computed(() => props.loading ?? false);
const fullscreen = computed(() => props.fullscreen ?? false);

const DEFAULT_SIZE = 22;

// Accepts a number (22), a numeric string ("22") or any CSS length ("1.5rem").
const spinnerSize = computed(() => {
  const value = props.size ?? DEFAULT_SIZE;
  return /^\d+(\.\d+)?$/.test(String(value)) ? `${value}px` : String(value);
});

// 12 slots on the ring, 10 drawn -> the empty slots form the "incomplete" gap.
const TOTAL_SLOTS = 12;
const VISIBLE_SEGMENTS = 10;
const STEP_DEG = 360 / TOTAL_SLOTS;

// Head segment is fully opaque, the trail fades out behind it.
const segmentOpacity = (index) =>
  +(1 - (index / VISIBLE_SEGMENTS) * 0.85).toFixed(2);
</script>

<style scoped lang="scss">
.rty-loader {
  --rty-loader-size: 22px;
  --rty-loader-color: var(--color-w-b-1, #fff);
  --rty-loader-speed: 1s;

  transition: opacity 0.25s ease, visibility 0.25s ease;

  &.rty-hide-lodader {
    pointer-events: none !important;
    background-color: transparent;
    opacity: 0;
    visibility: hidden;
    z-index: -1;

    .rty-spinner {
      animation-play-state: paused; // no offscreen animation work while hidden
    }
  }

  &.rty-loader-fullscreen {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: var(--bg-wrapper, #2b2b2b);
    z-index: 0;
  }
}

.rty-loading-container {
  width: var(--rty-loader-size);
  height: var(--rty-loader-size);
  overflow: visible;
}

.rty-spinner {
  transform-origin: 20px 20px;
  // Stepped rotation snaps from slot to slot, the classic segmented-spinner feel.
  animation: rty-rotate var(--rty-loader-speed) steps(12) infinite;
  will-change: transform;
}

.rty-segment {
  fill: var(--rty-loader-color);
  stroke: var(--rty-loader-color);
  stroke-width: 0.6; // with round joins, softens the tapered tips
  stroke-linejoin: round;
}

@keyframes rty-rotate {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rty-spinner {
    animation-duration: 3s;
  }
}
</style>


<!-- Usage
 
<RLoading :loading="pending" />              22px, as before 
<RLoading :loading="pending" :size="40" />   40px
<RLoading :loading="pending" size="2rem" />  any CSS length
-->