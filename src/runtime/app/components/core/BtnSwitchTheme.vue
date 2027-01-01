<template>
  <RPopover arrow v-model="menuOpen" :content="{ side: 'bottom-end'}">
    <template #trigger>
      <div class="theme-toggle">
        <RTooltip arrow :text="triggerLabel" side="bottom">
          <button
            type="button"
            class="theme-toggle-btn"
            :class="{ 'is-open': menuOpen }"
            :aria-label="triggerLabel"
            :aria-expanded="menuOpen"
          >
            <Transition name="theme-icon" mode="out-in">
              <RIcon :key="activeIcon" :name="activeIcon" class="icon" aria-hidden="true" />
            </Transition>
          </button>
        </RTooltip>
      </div>
    </template>
    <div class="theme-menu" role="radiogroup" :aria-label="label">
      <button
        v-for="(opt, i) in theme.options"
        :key="opt.value"
        type="button"
        role="radio"
        class="theme-menu__option"
        :class="{ 'is-active': theme.mode === opt.value }"
        :aria-checked="theme.mode === opt.value"
        :tabindex="theme.mode === opt.value ? 0 : -1"
        @click="choose(opt.value)"
        @keydown="theme.onOptionKeydown($event, i)"
      >
        <RIcon :name="opt.icon" class="theme-menu__icon" aria-hidden="true" />
        <span class="theme-menu__label">{{ t(opt.labelKey) }}</span>
        <RIcon  v-if="theme.mode === opt.value" name="ri-check-line" class="theme-menu__check" aria-hidden="true" />
      </button>
    </div>
  </RPopover>
</template>

<script setup>
// Theme state lives in the store (backed by @nuxtjs/color-mode). This component
// only renders it, so it cannot disagree with the drawer or the page.
const theme = useThemeStore()
const { t } = useI18n()

const label = computed(() => t('change_theme_mode'))
const activeIcon = computed(() => theme.active.icon)

const triggerLabel = computed(() => `${label.value}: ${t(theme.active.labelKey)}` )

const menuOpen = ref(false)
const dropdownPanelStyle = { borderRadius: '10px' }

function choose(mode) {
  theme.setMode(mode)
  menuOpen.value = false
}
</script>

<style lang="scss" scoped>
.theme-toggle {
  position: relative;
  display: inline-flex;
}

// ── Trigger ────────────────────────────────────────────────
.theme-toggle-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 27px !important;
  height: 27px !important;
  border-radius: var(--rounded-full) !important;
  border: 1px solid var(--c-border);
  background: transparent;
  color: var(--c-text);
  cursor: pointer;
  transition:
    color var(--transition-base),
    border-color var(--transition-base),
    background-color var(--transition-base);

  // `is-open` mirrors the popover state so the highlight never depends on
  // the popover library setting data-state.
  &:hover,
  &.is-open,
  &[data-state='open'] {
    color: var(--color-primary);
    border-color: var(--color-primary);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .icon {
    font-size: 14px;
    line-height: 1;
    transition:
      opacity 0.2s ease,
      transform 0.18s ease;
  }
}

// Icon swap when the mode changes
.theme-icon-enter-from {
  opacity: 0;
  transform: rotate(-70deg) scale(0.6);
}
.theme-icon-leave-to {
  opacity: 0;
  transform: rotate(70deg) scale(0.6);
}

// ── Mode menu (RPopoverPanel #body) ────────────────────────
.theme-menu {
  display: flex;
  flex-direction: column;
  padding: 4px;
}

.theme-menu__option {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 7px 12px;
  border: none;
  border-radius: 9999px;
  background: transparent;
  color: var(--c-muted);
  font-size: 0.8125rem;
  font-family: inherit;
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease;

  &:hover {
    background: color-mix(in srgb, var(--color-primary) 10%, transparent);
    color: var(--color-primary);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: -2px;
  }

  &.is-active {
    color: var(--color-primary);
    font-weight: 600;
  }
}

.theme-menu__icon {
  font-size: 15px;
  flex-shrink: 0;
}

.theme-menu__label {
  flex: 1;
  text-align: left;
  white-space: nowrap;
}

.theme-menu__check {
  font-size: 14px;
}

// ── Hover label (RPopoverPanel #body) ──────────────────────
.theme-tip {
  display: block;
  padding: 6px 12px;
  color: var(--c-text);
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .theme-toggle-btn .icon {
    transition: none;
  }
}
</style>