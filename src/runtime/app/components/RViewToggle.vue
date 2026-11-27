<template>
  <div class="r-view-toggle" role="radiogroup" :aria-label="t('view_mode')" @keydown="onKeydown">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      class="r-view-toggle__btn"
      :class="{ 'is-active': model === option.value }"
      :aria-checked="model === option.value"
      :tabindex="model === option.value ? 0 : -1"
      :title="option.label"
      :aria-label="option.label"
      @click="model = option.value"
    >
      <i :class="option.icon" aria-hidden="true" />
      <span class="r-view-toggle__label">{{ option.label }}</span>
    </button>
  </div>
</template>

<script setup>
// <RViewToggle v-model="view" />  → 'list' | 'grid'
const model = defineModel({ type: String, default: "list" });
const { t, te } = useI18n();
const tr = (key, fallback) => (te(key) ? t(key) : fallback);

const options = computed(() => [
  { value: "list", icon: "ri-list-check", label: tr("view_list", "List") },
  { value: "grid", icon: "ri-layout-grid-line", label: tr("view_grid", "Grid") },
]);

// Arrow keys move between options (standard radiogroup behaviour).
function onKeydown(e) {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  e.preventDefault();
  const values = options.value.map((o) => o.value);
  const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
  const next = (values.indexOf(model.value) + step + values.length) % values.length;
  model.value = values[next];
  nextTick(() => e.currentTarget?.querySelector('[aria-checked="true"]')?.focus());
}
</script>

<style lang="scss" scoped>
.r-view-toggle {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  height: 36px;
  border-radius: 10px;
  background: var(--bg-content, var(--ui-bg-elevated));

  &__btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0 10px;
    border-radius: 7px;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--ui-text-muted);
    transition: background 0.15s, color 0.15s;

    &:hover { color: var(--ui-text); }

    &:focus-visible {
      outline: 2px solid var(--ui-primary);
      outline-offset: 1px;
    }

    &.is-active {
      background: var(--ui-primary);
      color: #fff;
    }
  }

  // icon-only on narrow screens so the toolbar doesn't wrap
  @media (max-width: 639px) {
    &__label { display: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    &__btn { transition: none; }
  }
}
</style>
