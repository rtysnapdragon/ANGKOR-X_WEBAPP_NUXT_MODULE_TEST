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
          <UIcon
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

<style lang="scss" scoped>
.r-card {
  --card-bg: var(--c-bg, var(--c-surface));
  overflow: clip;
  border-radius: var(--radius-lg, 20px);
  // one flat surface, same as RContent
  // background: var(--c-bg) !important;
    // Default: RCard outside RContent
  background: var(--card-bg);

    // RCard inside RContent: preserve original background
  :global(.r-content) & {
    background: var(--c-bg) !important;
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
    --card-bg: var(--bg-content);
    // --c-text: #fff;
    // --c-muted: rgb(255 255 255 / .75);
    // --c-accent: #fff;
    // --c-border: rgb(255 255 255 / .2);
    // color: var(--c-text);

    &.r-card--hoverable:hover {
      --card-bg: color-mix(in srgb, var(--color-primary) 90%, #000);
    }
  }

  &--pad-none &__body { padding: 0; }
  &--pad-xs &__body { padding: var(--space-1); }
  &--pad-s &__body { padding: var(--space-2); }
  &--pad-sm &__body { padding: var(--space-3); }
  &--pad-md &__body {
    padding: var(--space-4) var(--space-5);
  }
  &--pad-lg &__body {
    padding: var(--space-6) var(--space-8);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-4) var(--space-5);
    border-bottom: 1px solid var(--c-border);
  }

  &__title-wrap {
    display: flex;
    align-items: center;
    gap: var(--space-3);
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
    gap: var(--space-2);
  }

  &__footer {
    padding: var(--space-3) var(--space-5);
    border-top: 1px solid var(--c-border);
  }
}
</style>