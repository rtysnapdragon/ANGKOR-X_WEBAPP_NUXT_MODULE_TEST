<script setup lang="ts">
// RCard — flat surface card
type Padding =
  'none' | 'xs' | 's' | 'sm' | 'md' | 'lg'

withDefaults(defineProps<{
  title?:     string
  subtitle?:  string
  icon?:      string
  padding?:   Padding
  hoverable?: boolean
  hasBorder?: boolean
}>(), {
  padding: 'md',
})

const emits = defineEmits<{
  click: [event: MouseEvent]
}>()
</script>

<template>
  <!-- `class` falls through to the root -->
  <div
    :class="[
      'r-card',
      `r-card--pad-${padding}`,
      {
        'r-card--hoverable': hoverable,
        'r-card--bordered': hasBorder,
      },
    ]"
    @click="emits('click', $event)"
  >
    <div
      v-if="$slots.header || title"
      class="r-card__header"
    >
      <slot name="header">
        <div class="r-card__title-wrap">
          <RIcon
            v-if="icon"
            :name="icon"
            class="r-card__icon"
          />
          <div>
            <p class="r-card__title">
              {{ title }}
            </p>
            <p
              v-if="subtitle"
              class="r-card__subtitle"
            >
              {{ subtitle }}
            </p>
          </div>
        </div>
      </slot>
      <div
        v-if="$slots.actions"
        class="r-card__actions"
      >
        <slot name="actions" />
      </div>
    </div>

    <div class="r-card__body">
      <slot />
    </div>

    <div
      v-if="$slots.footer"
      class="r-card__footer"
    >
      <slot name="footer" />
    </div>
  </div>
</template>

<style lang="scss">
.r-card {
  overflow: clip;
  border-radius: var(--radius-lg, 20px);
  background: var(--bg-wrapper);

    // RCard inside RContent: preserve original background
  :global(.r-content) & {
    background: var(--bg-wrapper) !important;
  }

  &--bordered {
    border: 1px solid var(--c-border);
  }

  &--hoverable:hover {
    // transform: translateY(-1px);
    background: var(--c-hover);
  }

    // standalone: not inside RContent, RModal or RSlider
  &:not(:where(.r-content, .rmodal-content, .r-modal, .r-slider) *) {
    --bg-wrapper: var(--bg-content);
    // --c-text: #fff;
    // --c-muted: rgb(255 255 255 / .75);
    // --c-accent: #fff;
    // --c-border: rgb(255 255 255 / .2);
    // color: var(--c-text);

    &.r-card--hoverable:hover {
      --bg-wrapper: color-mix(in srgb, var(--color-primary) 90%, #000);
    }
  }

  &--pad-none &__body { padding: 0; }
  &--pad-xs &__body { padding: var(--rounded-s); }
  &--pad-s &__body { padding: var(--rounded-m); }
  &--pad-sm &__body { padding: var(--rounded-sm); }
  &--pad-md &__body {
    padding: var(--rounded-md) var(--rounded-lg);
  }
  &--pad-lg &__body {
    padding: var(--rounded-xl) var(--rounded-xl);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--rounded-sm);
    padding: var(--rounded-md) var(--rounded-lg);
    border-bottom: 1px solid var(--c-border);
  }

  &__title-wrap {
    display: flex;
    align-items: center;
    gap: var(--rounded-sm);
  }

  &__icon {
    flex-shrink: 0;
    font-size: 1.2rem;
    color: var(--c-accent);
  }

  &__title {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--c-text);
  }

  &__subtitle {
    margin-top: 2px;
    font-size: 0.78rem;
    color: var(--c-muted);
  }

  &__actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--rounded-m);
  }

  &__footer {
    padding: var(--rounded-sm) var(--rounded-lg);
    border-top: 1px solid var(--c-border);
  }
}

.il-shell {
  &.is-fullscreen {
    // Fullscreen RCard background
    .r-card {
      background: blue !important;
    }
  }
}
</style>