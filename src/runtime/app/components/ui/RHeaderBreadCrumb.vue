<script setup>
import { computed, useSlots } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  // Header (prop wins over state, same pattern as items/showBack below)
  title:       { type: String, default: undefined },
  description: { type: String, default: undefined },
  icon:        { type: String, default: undefined },

  // Breadcrumb items — if omitted, reads from the breadcrumb store
  items:       { type: Array, default: undefined },

  // Back button
  showBack:    { type: Boolean, default: undefined },
  backTooltip: { type: String, default: undefined },
  backAction:  { type: Function, default: undefined },

  // Separator icon
  separatorIcon: { type: String, default: undefined },

  // Right-side action buttons — if omitted, reads from the breadcrumb store
  // Shape: [{ label, icon, color, variant, size, to, onClick, disabled, loading, key, render }]
  actions: { type: Array, default: undefined },

  // Right-side full override — a functional component `(props) => VNode`.
  // Takes priority over `actions` (but the #actions slot always wins over both).
  template: { type: [Function, Object], default: undefined },

  // Left-side popover button — renders next to the back button / breadcrumb trail.
  // Shape: { icon, label, tooltip, color, variant, size, render, onClick }
  leftButton:   { type: Object, default: undefined },
  leftTemplate: { type: [Function, Object], default: undefined },
})

const router = useRouter()
const crumb  = usePageBreadCrumb()
const slots  = useSlots()
const { t }  = useI18n?.() ?? { t: (s) => s }

// ── Resolved values (prop wins over state) ────────────────────────────────────
const titleComputed = computed(() =>
  props.title ?? crumb.data?.title,
)

const descriptionComputed = computed(() =>
  props.description ?? crumb.data?.description,
)

const iconComputed = computed(() =>
  props.icon ?? crumb.data?.icon,
)

const resolvedItems = computed(() =>
  props.items ?? crumb.data?.items ?? [],
)

const resolvedShowBack = computed(() => {
  if (props.showBack !== undefined) return props.showBack
  return crumb.data?.hasBack ?? false
})

const resolvedBackTooltip = computed(() =>
  props.backTooltip ?? crumb.data?.backTooltip ?? t('back'),
)

const resolvedSeparator = computed(() =>
  props.separatorIcon ?? crumb.data?.separatorIcon ?? 'ri-arrow-right-s-line',
)

// ── Back action — prop → state → router.back() ────────────────────────────────
const handleBack = () => {
  const fn = props.backAction ?? crumb.data?.fnBack
  if (typeof fn === 'function') {
    fn()
  } else {
    router.back()
  }
}

// ── Children popover: select handler ──────────────────────────────────────────
// `close` is the popover's content-slot close() (optional: navigation closes it anyway).
const selectChild = (child, close) => {
  if (!child || child.disabled) return
  close?.()
  if (typeof child.onClick === 'function') {
    child.onClick(child)
    return
  }
  if (child.to) navigateTo(child.to)
}

// ── Item tooltip (items with `to`) ────────────────────────────────────────────
// ── Item tooltip (items with `to`) ────────────────────────────────────────────
// item.tooltip: string | (item) => string. No value (or false) → no tooltip.
// item.tooltipLabel is still accepted as a legacy alias.
const itemTooltip = (item) => {
  const tip = item.tooltip ?? item.tooltipLabel
  return typeof tip === 'function' ? tip(item) : tip
}

// ── Right-side actions (prop → state, backward-compat with old `hasAction` key) ─
const resolvedActions = computed(() => {
  const list = props.actions
    ?? crumb.data?.actions
    ?? crumb.data?.hasAction // backward-compat with older pages
    ?? []
  return Array.isArray(list) ? list : []
})

const handleActionClick = (item) => {
  if (!item) return
  if (typeof item.onClick === 'function') {
    item.onClick()
    return
  }
  // Backward-compat with older `click` key
  if (typeof item.click === 'function') {
    item.click()
    return
  }
  if (item.to) navigateTo(item.to)
}

// ── Right-side full template override (prop → state) ──────────────────────────
const resolvedTemplate = computed(() => {
  const fn = props.template ?? crumb.data?.rightTemplate
  return typeof fn === 'function' ? fn : undefined
})

// ── Left-side popover button (prop → state) ────────────────────────────────────
const resolvedLeftButton = computed(() => {
  const cfg = props.leftButton ?? crumb.data?.leftButton
  return cfg && typeof cfg === 'object' ? cfg : undefined
})

const resolvedLeftTemplate = computed(() => {
  const fn = props.leftTemplate ?? crumb.data?.leftTemplate
  return typeof fn === 'function' ? fn : undefined
})

const leftButtonRender = computed(() => {
  const fn = resolvedLeftButton.value?.render
  return typeof fn === 'function' ? fn : undefined
})

const handleLeftButtonClick = () => {
  const fn = resolvedLeftButton.value?.onClick
  if (typeof fn === 'function') fn()
  // Popover open/close is handled by UPopover itself via its trigger slot;
  // this only fires the page's own side-effect (e.g. analytics, prefetch).
}

// ── Back button placement ─────────────────────────────────────────────────────
// Functions (not computed) so `slots` is re-read on every render.
//   heading (icon/title/description) and NO items → back on the heading row,
//                                                   left of it, vertically centered
//   items present, or no heading                  → back at the left of the items row
const hasHeading = () =>
  !!(iconComputed.value || titleComputed.value || slots.icon || slots.title)
  && !resolvedLeftTemplate.value

const backInHeading = () =>
  resolvedShowBack.value && hasHeading() && !resolvedItems.value.length

const showCrumbRow = () =>
  (resolvedShowBack.value && !backInHeading())
  || !!resolvedLeftButton.value
  || resolvedItems.value.length > 0

// ── Visibility ────────────────────────────────────────────────────────────────
const showActions = computed(() =>
  resolvedActions.value.length > 0 || !!resolvedTemplate.value || !!slots.actions,
)

const hasContent = computed(() =>
  resolvedShowBack.value
  || resolvedItems.value.length > 0
  || !!titleComputed.value
  || !!descriptionComputed.value
  || !!iconComputed.value
  || !!resolvedLeftButton.value,
)
</script>

<template>
  <div
    v-if="hasContent || showActions"
    class="rbc"
  >
    <!-- LEFT: heading + breadcrumb row -->
    <div class="rbc-left">
      <!-- Full override: consumer takes over the left side -->
      <slot
        name="actions"
        :actions="resolvedActions"
        :template="resolvedLeftTemplate"
      >
        <component :is="resolvedLeftTemplate" v-if="resolvedLeftTemplate" />
      </slot>

      <!-- Heading: [back] [icon] [title / description] -->
      <div v-if="hasHeading()" class="rbc-heading">
        <!-- Back (heading mode): left of the heading, centered on its full height -->
        <RTooltip v-if="backInHeading()" :text="resolvedBackTooltip">
          <button
            type="button"
            class="rbc-back"
            :aria-label="resolvedBackTooltip"
            @click="handleBack"
          >
            <i class="ri-arrow-left-wide-fill" />
          </button>
        </RTooltip>

        <slot name="icon">
          <span v-if="iconComputed" class="rbc-icon-badge">
            <RIcon :name="iconComputed" class="rbc-icon" />
          </span>
        </slot>

        <div class="rbc-text">
          <slot name="title">
            <h1 v-if="titleComputed" class="rbc-title">
              {{ titleComputed }}
            </h1>
          </slot>

          <slot name="description">
            <p v-if="descriptionComputed" class="rbc-description">
              {{ descriptionComputed }}
            </p>
          </slot>
        </div>
      </div>

      <!-- Breadcrumb row: [back] [left button] [items] -->
      <div v-if="showCrumbRow()" class="rbc-breadcrumb">
        <!-- Back (items mode): left of the items -->
        <RTooltip v-if="resolvedShowBack && !backInHeading()" :text="resolvedBackTooltip">
          <button
            type="button"
            class="rbc-back"
            :aria-label="resolvedBackTooltip"
            @click="handleBack"
          >
            <i class="ri-arrow-left-wide-fill" />
          </button>
        </RTooltip>

        <!-- Left-side popover button — its content is a template (functional
             component) supplied through the store, so a page can render
             arbitrary markup here without touching this component. -->
        <UPopover v-if="resolvedLeftButton">
          <RTooltip
            v-if="resolvedLeftButton.tooltip"
            :text="resolvedLeftButton.tooltip"
          >
            <RBtn
              :icon="resolvedLeftButton.icon"
              :color="resolvedLeftButton.color ?? 'neutral'"
              :variant="resolvedLeftButton.variant ?? 'ghost'"
              :size="resolvedLeftButton.size ?? 'xs'"
              @click="handleLeftButtonClick"
            >
              {{ resolvedLeftButton.label }}
            </RBtn>
          </RTooltip>

          <RBtn
            v-else
            :icon="resolvedLeftButton.icon"
            :color="resolvedLeftButton.color ?? 'neutral'"
            :variant="resolvedLeftButton.variant ?? 'ghost'"
            :size="resolvedLeftButton.size ?? 'xs'"
            @click="handleLeftButtonClick"
          >
            {{ resolvedLeftButton.label }}
          </RBtn>

          <template #content>
            <div class="rbc-left-panel">
              <!-- `render` is a functional component: (props) => VNode -->
              <component :is="leftButtonRender" v-if="leftButtonRender" />
              <slot v-else name="left-panel" />
            </div>
          </template>
        </UPopover>

        <!-- Breadcrumb items -->
        <UBreadcrumb
          v-if="resolvedItems.length"
          :items="resolvedItems"
        >
          <!-- Custom separator -->
          <template #separator>
            <RIcon
              :name="resolvedSeparator"
              class="rbc-separator"
            />
          </template>

          <!-- Custom item rendering -->
          <template #item="{ item }">
            <div class="rbc-item">
              <!-- Navigable link: icon + label share the hover color, only the label is underlined -->
              <RTooltip
                v-if="item.to"
                :text="itemTooltip(item)"
                :prevent="!itemTooltip(item)"
              >
                <NuxtLink :to="item.to" class="rbc-link">
                  <RIcon v-if="item.icon" :name="item.icon" class="rbc-item-icon" />
                  <span class="rbc-link-label">{{ item.label }}</span>
                </NuxtLink>
              </RTooltip>

              <!-- Clickable (no route) -->
              <div
                v-else-if="typeof item.onClick === 'function'"
                class="rbc-link"
                role="button"
                tabindex="0"
                @click="item.onClick"
              >
                <RIcon v-if="item.icon" :name="item.icon" class="rbc-item-icon" />
                <span class="rbc-link-label">{{ item.label }}</span>
              </div>

              <!-- Current / last crumb -->
              <div
                v-else
                class="rbc-current"
              >
                <RIcon v-if="item.icon" :name="item.icon" class="rbc-item-icon" />
                <span>{{ item.label }}</span>
              </div>

              <!-- Children: RPopover (trigger = default slot, list = #content) -->
              <RPopover v-if="item.children?.length" :content="{ side:'bottom-start'}">
                <template #trigger>
                  <button
                    type="button"
                    class="rbc-chevron-btn"
                    :aria-label="item.label"
                  >
                    <RIcon name="i-lucide-chevron-down" class="rbc-separator" />
                  </button>
                </template>

                <template #content="{ close }">
                  <div class="rbc-menu" role="menu">
                    <button
                      v-for="(child, i) in item.children"
                      :key="child.key ?? child.label ?? i"
                      type="button"
                      role="menuitem"
                      class="rbc-menu-item"
                      :disabled="child.disabled"
                      @click="selectChild(child, close)"
                    >
                      <RIcon v-if="child.icon" :name="child.icon" class="rbc-item-icon" />
                      <span>{{ child.label }}</span>
                    </button>
                  </div>
                </template>
              </RPopover>
            </div>
          </template>
        </UBreadcrumb>
      </div>
    </div>

    <!-- RIGHT: actions -->
    <div
      v-if="showActions"
      class="rbc-actions"
    >
      <!-- Full override: consumer takes over the entire right side -->
      <slot
        name="actions"
        :actions="resolvedActions"
        :template="resolvedTemplate"
        :on-action="handleActionClick"
      >
        <!-- Fully custom right-side render (functional component from state/prop) -->
        <component :is="resolvedTemplate" v-if="resolvedTemplate" />

        <!-- Default: loop over the actions array -->
        <template
          v-else
          v-for="(item, idx) in resolvedActions"
          :key="item.key ?? item.label ?? idx"
        >
          <!-- Per-item full override via a render function on the item itself -->
          <component :is="item.render" v-if="typeof item.render === 'function'" />

          <!-- Per-item slot override -->
          <slot
            v-else
            name="action-item"
            :item="item"
            :index="idx"
            :on-click="() => handleActionClick(item)"
          >
            <RBtn
              :type="item.type"
              :icon="item.icon"
              :label="item.label"
              :color="item.color"
              :variant="item.variant"
              :size="item.size"
              :disabled="item.disabled"
              :loading="item.loading"
              @click="handleActionClick(item)"
            />
          </slot>
        </template>
      </slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* ── Container ─────────────────────────────────────────────────────────────── */
.rbc {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

/* ── Left cluster ───────────────────────────────────────────────────────────── */
.rbc-left {
  display: flex;
  align-items: flex-start;
  flex-direction: column;
  width: 100%;
  justify-content: flex-start;
  gap: 6px;
  min-width: 0;
}

/* ── Heading: [back] [icon] [title / description] ──────────────────────────── */
.rbc-heading {
  display: flex;
  align-items: center; /* back + icon + text block share one vertical center */
  gap: 8px;
  min-width: 0;
}

.rbc-icon-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: var(--ui-radius-md, 8px);
  background: color-mix(in srgb, var(--c-accent, currentColor) 12%, transparent);
}

.rbc-icon {
  width: 16px;
  height: 16px;
  color: var(--c-accent, var(--c-text));
}

.rbc-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.rbc-title {
  font-size: 17px;
  font-family: var(--font-400) !important;
  font-weight: bold !important;
  color: var(--c-text) !important;
  line-height: 1.25;
}

.rbc-description {
  font-size: 12px;
  font-weight: 500;
  color: var(--c-muted);
}

/* ── Back button (mirrors RBtnBack .rty-btn-back, plus hover/focus) ─────────── */
.rbc-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  margin-left: -4px; /* optically aligns the arrow with the content's left edge */
  font-size: 16px;
  line-height: 1;
  font-weight: bold;
  color: var(--color-w-b-1, var(--c-text));
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s, transform 0.1s;

  i {
    pointer-events: none;
  }

  &:hover {
    color: var(--color-primary, currentColor);
    background: color-mix(in srgb, var(--c-text, currentColor) 8%, transparent);
  }

  &:active {
    transform: scale(0.94);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary, currentColor);
    outline-offset: 1px;
  }
}

/* ── Breadcrumb row: [back] [left button] [items] ──────────────────────────── */
.rbc-breadcrumb {
  display: flex;
  align-items: center;
  justify-content: start;
  flex-direction: row;
  gap: 6px;
  min-width: 0;
  flex: 1;
  overflow: hidden;
}

/* ── Item wrapper ──────────────────────────────────────────────────────────── */
.rbc-item {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  font-size: 12px;
  color: var(--c-text);
}

.rbc-item-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
  color: var(--c-text);
}

/* ── Link / button styles ──────────────────────────────────────────────────── */
.rbc-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--c-muted, var(--c-text));
  cursor: pointer;
  text-decoration: none !important; /* never underline the whole link: the icon must stay clean */
  background: none;
  border: none;
  padding: 0;
  transition: color 0.15s;

  &:hover {
    color: var(--color-primary, currentColor);

    /* icon follows the hover color, label gets the underline */
    .rbc-item-icon {
      color: currentColor;
    }

    .rbc-link-label {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
}

/* ── Current (last) crumb ──────────────────────────────────────────────────── */
.rbc-current {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-primary, currentColor);
}

/* ── Separator ─────────────────────────────────────────────────────────────── */
.rbc-separator {
  width: 12px;
  height: 12px;
  color: var(--c-text);
}

/* ── Left-side popover panel ──────────────────────────────────────────────── */
.rbc-left-panel {
  min-width: 200px;
  max-width: 360px;
  padding: 10px;
  color: var(--c-text);
}

/* ── Children popover: trigger + list ──────────────────────────────────────── */
.rbc-chevron-btn {
  display: inline-flex;
  align-items: center;
  padding: 8px 2px;
  border-radius: 4px;
  cursor: pointer;

  &:hover .rbc-separator {
    color: var(--color-primary, currentColor);
  }
}

.rbc-menu {
  display: flex;
  flex-direction: column;
  min-width: 160px;
  padding: 4px;
}

.rbc-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  font-size: 12px;
  text-align: left;
  color: var(--c-text);
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;

  &:hover:not(:disabled) {
    color: var(--color-primary, currentColor);
    background: color-mix(in srgb, var(--c-text, currentColor) 8%, transparent);

    .rbc-item-icon {
      color: currentColor;
    }
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

/* ── Actions ───────────────────────────────────────────────────────────────── */
.rbc-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  @media (max-width: 768px) {
    width: 100%;
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
}
</style>