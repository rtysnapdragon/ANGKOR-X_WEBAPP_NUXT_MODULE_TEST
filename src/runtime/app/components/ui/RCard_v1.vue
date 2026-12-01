<script setup lang="ts">
// RCard — glass morphism card
type Padding =
  'none' | 'xs' | 's' | 'sm' | 'md' | 'lg'

withDefaults(defineProps<{
  title?:     string
  subtitle?:  string
  icon?:      string
  glass?:     boolean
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
        'r-card--glass': glass,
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
  position: relative;
  isolation: isolate;
  overflow: clip;
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);

  // surface lives behind the content
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: var(--r-table-bg);
    backdrop-filter: var(--glass-blur);
    -webkit-backdrop-filter: var(--glass-blur);
    pointer-events: none;
  }

  // sheen is opt-in
  &--glass::before {
    background:
      linear-gradient(
        135deg,
        rgb(255 255 255 / 3%) 0%,
        transparent 60%
      ),
      var(--r-table-bg);
  }

  // the card paints the surface once
  :deep(.rty-tree-content-bg) {
    background: transparent !important;
  }

  &--hoverable:hover {
    transform: translateY(-1px);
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
    background: rgb(0 0 0 / 2%);
  }
}
</style>