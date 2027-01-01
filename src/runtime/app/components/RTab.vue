<template>
  <UTabs
    ref="refRTab"
    :model-value="active"
    :items="tabs"
    :orientation="orientation"
    :variant="variant"
    :ui="mergedUI"
    @update:model-value="onUpdate"
  >
    <!-- forwards default / leading / trailing / content / custom item.slot; `item` is the legacy alias of `content` -->
    <!-- <template v-for="(_, name) in $slots" :key="name" #[slotName(name)]="s">
      <slot :name="name" v-bind="s" />
    </template> -->
    <template v-for="(_, name) in $slots" :key="name" #[slotName(name)]="s">
      <slot :name="name" v-bind="{ ...s, selected: isSelected(s?.item), disabled: !!s?.item?.disabled }" />
    </template>
    <!-- fallback panel renderer: item.component / item.vnode / item.render -->
    <template v-if="hasRenderItems && !$slots.content && !$slots.item" #content="{ item, index }">
      <component :is="item.component" v-if="item.component" v-bind="item.props" :item="item" :index="index" />
      <VNodeRender v-else-if="item.vnode || item.render" :source="item.vnode || item.render" :ctx="{ item, index }" />
      <template v-else>{{ item.content }}</template>
    </template>

    <!-- default icon renderer: item.icon through RIcon (parent #leading still wins) -->
    <template v-if="!$slots.leading" #leading="{ item }">
      <RIcon v-if="item.icon" :name="item.icon" class="r-tabs__icon" />
      <RAvatar v-else-if="item.avatar" v-bind="item.avatar" size="2xs" />
    </template>
  </UTabs>
</template>

<script setup>
import { computed } from 'vue';

const model = defineModel()
const props = defineProps({
  ui: Object,
  orientation: String,
  items: { type: Array, default: () => [] },
  isObject: Boolean,
  NotClearRoute: Boolean,
  variant: String,
  underline: { type: Boolean, default: true }, // link variant only
  defaultIndex: 1,
  hasBorder: Boolean, // default (no variant) list only
  hasTriggerBorder: Boolean, // default (no variant) triggers only
  bg: Boolean, // tinted list background
  bgTrigger: Boolean, // tinted background on inactive tabs (default + pill)
  fit: Boolean, // fit-content root and tab list
})

const emits = defineEmits(['onChange'])
const isSelected = (item) => item?.value === active.value
const route = useRoute()
const router = useRouter()
const refRTab = ref()

const hasRenderItems = computed(() => props.items.some((i) => i.component || i.vnode || i.render))
const hasBorder  = computed(() => props.hasBorder)
// tiny functional component: renders a VNode, or calls a render function with { item, index }
const VNodeRender = (p) => (typeof p.source === 'function' ? p.source(p.ctx) : p.source)
VNodeRender.props = ['source', 'ctx']

const _tabs = computed(() => props.items)
const tabs = computed(() => // Support remixicon
  props.items.map((it) =>
    typeof it.icon === 'string' && it.icon.startsWith('ri-') ? { ...it, icon: `i-${it.icon}` } : it,
  ),
)
/*
Support Remixicon
Write Iconify names directly
Use icon: 'i-ri-eye-line' or 'ri:eye-line' in the items, with no change to RTab. This is the plain Nuxt UI way, and it's what I'd use for new code.
*/
const _active = computed(() => model.value ?? props.items[0]?.value)
const active = computed(
  () => model.value ?? props.items[props.defaultIndex]?.value ?? props.items[0]?.value,
)
/*
:default-index="0" -----
It uses ??, not ||, so a 0 value like your Preview tab still counts as selected.
It falls back to the first item if the index is out of range.
It only applies at the start. Once the user clicks, the model is set and defaultIndex is ignored.
*/
const slotName = (n) => (n === 'item' ? 'content' : n)

// hook classes per UTabs slot; caller `ui` (slot -> class string) is appended, not replaced.
// The `link` variant keeps Nuxt UI's native look.
const _base = computed(() =>
  props.variant === 'link' ? {} : { list: 'r-tabs__list', indicator: 'r-tabs__indicator', trigger: 'r-tabs__trigger',root: 'w-full flex flex-col items-start justify-start', },
)

const __base = computed(() => ({
  root: 'w-full flex flex-col items-start justify-start',
  list: props.variant === 'link'
    ? 'r-tabs__list r-tabs__list--fit'
    : 'r-tabs__list',
  indicator: props.variant === 'link'
    ? 'r-tabs__link-indicator'
    : 'r-tabs__indicator',
  trigger: props.variant === 'link'
    ? 'r-tabs__trigger--fit'
    : 'r-tabs__trigger',
}))

const variantUI = computed(() => {
  const root = props.fit
    ? 'r-tabs__root r-tabs__root--fit flex flex-col items-start justify-start'
    : 'r-tabs__root w-full flex flex-col items-start justify-start'
  switch (props.variant) {
    case 'link':
      return {
        // root: 'w-full flex flex-col items-start justify-start',
        root,
        list: props.underline
          ? 'r-tabs__list r-tabs__list--fit'
          : 'r-tabs__list r-tabs__list--fit r-tabs__list--no-underline',
        indicator: 'r-tabs__link-indicator',
        trigger: 'r-tabs__trigger--fit',
        leadingIcon: 'r-tabs__icon',
      }
    case 'pill':
      return {
        // root: 'w-full flex flex-col items-start justify-start',
        root,
        list: 'r-tabs__list r-tabs__list--pill',
        indicator: 'r-tabs__pill-indicator',
        trigger: 'r-tabs__trigger--pill',
        leadingIcon: 'r-tabs__icon',
      }
    default: // original mode
      return {
        // root: 'w-full flex flex-col items-start justify-start',
        root,
        // list: 'r-tabs__list',
        list: props.hasBorder ? 'r-tabs__list r-tabs__list--bordered' : 'r-tabs__list',
        indicator: 'r-tabs__indicator',
        trigger: props.hasTriggerBorder ? 'r-tabs__trigger r-tabs__trigger--bordered' : 'r-tabs__trigger',
        leadingIcon: 'r-tabs__icon',
      }
  }
})
// default icon hook for all variants; caller `ui.leadingIcon` is still appended by mergedUI
// const base = computed(() => ({ ...variantUI.value, leadingIcon: 'r-tabs__icon' }))
const ___base = computed(() => {
  const ui = variantUI.value
  return props.bg ? { ...ui, list: `${ui.list} r-tabs__list--bg` } : ui
})
const base = computed(() => {
  const ui = { ...variantUI.value }
  if (props.bg) ui.list = `${ui.list} r-tabs__list--bg`
  if (props.bgTrigger && props.variant !== 'link') ui.trigger = `${ui.trigger} r-tabs__trigger--bg`
  return ui
})
const mergedUI = computed(() => {
  const user = props.ui || {}
  return Object.fromEntries(
    [...new Set([...Object.keys(base.value), ...Object.keys(user)])].map((k) => [
      k,
      [base.value[k], user[k]].flat().filter((v) => typeof v === 'string' && v).join(' '),
    ]),
  )
})

function _onUpdate(v) {
  const i = Number(v)
  model.value = i
  emits('onChange', props.isObject ? props.items[i] : i)
}
function __onUpdate(value) {
  model.value = value
  const index = props.items.findIndex(e => e.value === value)
  emits('onChange', props.isObject ? props.items[index] : index)
}

function onUpdate(value) {
  const index = props.items.findIndex((e) => String(e.value) === String(value))
  model.value = props.items[index]?.value ?? value   // keep the item's original type (number stays number)
  emits('onChange', props.isObject ? props.items[index] : index)
}
// drop query params unless NotClearRoute (route captured at setup, not inside the watcher)
watch(
  () => props.NotClearRoute,
  (keep) => {
    if (!keep && Object.keys(route.query).length) router.replace({ path: route.path })
  },
  { immediate: true },
)

defineExpose({
  RTab: () => refRTab.value,
  jumpTo: (index) => (model.value = index),
  disabled: (index, disabled) => props.items.forEach((v, i) => (v.disabled = i === index ? disabled : false)),
})
</script>

<style lang="scss">
/* Tab icon: default size (override with --r-tabs-icon-size or ui.leadingIcon) */
.r-tabs__icon {
  --_s: var(--r-tabs-icon-size, 16px);
  width: var(--_s);
  height: var(--_s);
  font-size: var(--_s);
  flex-shrink: 0;
}
/* -----------------Common tab list - No variant ---------------------*/
.r-tabs__list {
  display: flex !important;
  justify-content: flex-start !important;
  align-items: center !important;
  margin-right: auto !important;
  margin-left: 0 !important;
  width: 100% !important;
  min-width: 0;
  gap: 6px;
  padding: 20 !important;
  background: transparent;

  border-radius: 0;
  overflow-x: auto;
  overflow-y: hidden;
}
/* bgTrigger: tinted inactive tabs (default + pill). Hover tint still takes over on hover. */
.r-tabs__trigger.r-tabs__trigger--bg:not([data-state='active']) {
  background: var(--r-tabs-trigger-bg, color-mix(in srgb, var(--c-text, #fff) 6%, transparent));
}

/* bg: tinted list background (all variants) */
.r-tabs__list--bg {
  width: fit-content !important;   // base .r-tabs__list sets width: 100% !important
  background: var(--bg-content, color-mix(in srgb, var(--c-text, #fff) 6%, transparent));
  border-radius: calc(var(--r-md, 8px) + 4px);
}
/* default list with border (hasBorder) */
.r-tabs__list--bordered {
  width: fit-content !important;   // base .r-tabs__list sets width: 100% !important
  max-width: 100%;                 // still scrolls horizontally if tabs overflow
  padding: 4px;
  border: 1px solid color-mix(in srgb, var(--c-text, #fff) 12%, transparent);
  border-radius: calc(var(--r-md, 8px) + 4px);

  .r-tabs__indicator[data-orientation='horizontal'] {
    top: 4px;
    bottom: 4px;
  }
}

/* default triggers with border (hasTriggerBorder) */
/* default triggers with border (hasTriggerBorder) */
.r-tabs__trigger--bordered {
  border: 1px solid color-mix(in srgb, var(--c-text, #fff) 12%, transparent)  !important;;

  /* same width/style, only the color changes: the border never disappears or shifts layout */
  &[data-state='active'] {
    border-color: var(--color-primary);   // blends into the sliding indicator
  }
}
.is-active {
  color: var(--color-primary) !important;
  font-weight: 700;
}
.r-tabs__list > * {
  flex: 0 0 auto !important;
}

/* Force triggers not to expand */
.r-tabs__trigger {
  flex: 0 0 auto !important;
}
// .r-tabs__indicator {
//   background: var(--bg-wrapper) !important;
//   border-radius: var(--r-md, 8px);
//   box-shadow: none;
// }

.r-tabs__indicator { // stay on tab
  background: var(--color-primary) !important;
  border-radius: var(--r-md, 8px) !important;
  box-shadow: 0 1px 2px rgb(0 0 0 / 8%);
  /* slide + resize between tabs, same pace as link / pill */
  transition: translate 320ms ease, width 320ms ease, background-color 510ms ease;
  /* common list has no padding, so span the full trigger height */
  &[data-orientation='horizontal'] {
    top: 0;
    bottom: 0;
  }
}

.r-tabs__trigger {
  height: 32px;               // was commented out
  display: inline-flex;
  align-items: center;        // vertical centering
  justify-content: center;
  line-height: 1;             // remove font-dependent extra leading
  padding: 0 12px;            // was 5px 12px: height + flex now handle vertical space
  height: 37px !important;

  // padding: 5px 12px;
  border-radius: var(--r-md, 8px);
  color: var(--c-muted);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: normal;
  transition: all 510ms ease;
  border: 1px solid var(--border-trigger);

  // Hover
  &:hover:not(:disabled):not([data-state='active']) {
    color: var(--c-text);
    background: color-mix(in srgb, var(--c-text) 5%, transparent);
  }

  // Active
  &[data-state='active'] {
    color: var(--c-text, #fff);
    font-weight: 600;
    background: transparent;
    box-shadow: none;
    padding: 5px 12px !important;
    // background: var(--color-primary);
    // box-shadow: 0 1px 2px rgb(0 0 0 / 8%);
    border: none;
  }

  // Disabled
  &:disabled { opacity: .45; cursor: not-allowed; }

  // Focus
  &:focus-visible {
    outline: 2px solid var(--c-accent);
    outline-offset: -2px;
  }
}

/* ------------------Link variant: fit-content ----------------*/
/* Hide default list underline */
.r-tabs__list--fit {
  position: relative;
  width: fit-content !important;
  max-width: 100%;
  border-bottom: none !important;
  box-shadow: none !important;
  gap: 12px;
}

/* Active underline only */
.r-tabs__link-indicator {
  position: absolute;
  bottom: 0;
  // height: 3px !important;
  background: var(--color-primary) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  /* slide + fade the bar between tabs, same pace as common mode */
  transition: translate 320ms ease, width 320ms ease, background-color 510ms ease;
}
/* underline=false: hide the bar, mark the active tab with color instead */
.r-tabs__list--no-underline {
  .r-tabs__link-indicator { display: none !important; }

  .r-tabs__trigger--fit[data-state='active'] {
    color: var(--color-primary);
    font-weight: 600;
  }
}
/* Link triggers */
.r-tabs__trigger--fit {
  flex: 0 0 auto !important;
  width: fit-content !important;
  min-width: fit-content;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  padding: 12px 0 !important;
  transition: all 510ms ease; /* same as common .r-tabs__trigger */
  height: 36px !important;
}

/* Remove default active background */
.r-tabs__trigger--fit[data-state='active'] {
  background: transparent !important;
  // color: var(--color-active) !important; // override default active color
}

/* -------------Pill variant: segmented control, tinted active tab ----------------*/
.r-tabs__list--pill {
  width: fit-content !important;
  max-width: 100%;
  gap: 4px;
  padding: 4px 4px !important;
  border-radius: calc(var(--r-md, 8px) + 4px);
  background: color-mix(in srgb, var(--c-text, #fff) 4%, transparent);
  // background: var(--bg-content, color-mix(in srgb, var(--c-text, #fff) 6%, transparent));
  // border: 1px solid color-mix(in srgb, var(--c-text, #fff) 8%, transparent);
}

/* Sliding highlight behind the active trigger */
.r-tabs__pill-indicator {
  background: color-mix(in srgb, var(--color-primary) 14%, transparent) !important;
  // border: 1px solid color-mix(in srgb, var(--color-primary) 30%, transparent);
  border-radius: var(--r-md, 8px) !important;
  box-shadow: none !important;
  /* slide + resize between tabs, same pace as common mode */
  transition: translate 320ms ease, width 320ms ease, background-color 510ms ease;
}

.r-tabs__trigger--pill {
  flex: 0 0 auto !important;
  height: 32px;
  padding: 5px 14px !important;
  gap: 8px;
  border-radius: var(--r-md, 8px);
  background: transparent !important;
  color: var(--c-muted);
  font-size: 13px;
  font-weight: 500;
  transition: all 510ms ease; /* same as common .r-tabs__trigger */
  // transition: color 250ms ease, background-color 250ms ease;
  height: 35px !important;

  &:hover:not(:disabled):not([data-state='active']) {
    color: var(--c-text);
    background: color-mix(in srgb, var(--c-text) 5%, transparent) !important;
  }

  &[data-state='active'] {
    color: var(--color-primary);
    font-weight: 600;
  }

  &:disabled { opacity: .45; cursor: not-allowed; }

  &:focus-visible {
    outline: 2px solid var(--c-accent);
    outline-offset: -2px;
  }

  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  padding: 0 14px !important;   // was 5px 14px: height + flex now handle vertical space
}
.r-tabs__trigger--pill.r-tabs__trigger--bg:not([data-state='active']) {
  /* pill triggers force `background: transparent !important`, so this needs it too */
  background: var(--bg-active, color-mix(in srgb, var(--c-text, #fff) 6%, transparent)) !important;
}
/* -------------Tab content: fade + slide-in on switch (CSS only) ----------------*/
/* Panels are siblings that follow the RTab list, so this only targets RTab instances. */
@keyframes r-tabs-enter {
  from {
    opacity: 0;
    transform: translateX(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.r-tabs__list ~ [role='tabpanel'][data-state='active'] {
  animation: r-tabs-enter 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .r-tabs__list ~ [role='tabpanel'][data-state='active'] {
    animation: none;
  }
}

.toolbar { --r-tabs-icon-size: 10px; }
</style>


<!--Usage
import { h, markRaw } from 'vue'

const items = [
  { label: 'Slot',      value: 'a', slot: 'special' },                                        // template: <template #special="{ item }">
  { label: 'Component', value: 'b', component: markRaw(MyPanel), props: { id: 5 } },         // component
  { label: 'Render fn', value: 'c', render: ({ item }) => h('div', `Hello ${item.label}`) }, // VNode
]

<RTab >
  <template #leading="{ item }">
    <UIcon :name="item.icon" class="size-6" />
  </template>
</RTab>
1. Per instance, no changes to RTab
mergedUI already merges any ui slot key, so you can pass size classes directly:
vue
<RTab variant="pill" :items="items" :ui="{ leadingIcon: 'size-5' }" />
<RTab variant="pill" :items="items" style="--r-tabs-icon-size: 20px" />
<RTab variant="pill" :items="items" style="--r-tabs-icon-size: 20px" />    per instance / area
<RTab variant="pill" :items="items" :ui="{ leadingIcon: 'size-6' }" />  Tailwind class

<RTab v-model="active" :items="items" />                  original, no border
<RTab v-model="active" :items="items" has-border />       bordered list

<RTab v-model="active" :items="items" has-trigger-border />                 bordered triggers
<RTab v-model="active" :items="items" has-border has-trigger-border />      bordered list and triggers

<RTab v-model="active" :items="items" bg="var(--bg-wrapper)" />
<RTab v-model="active" :items="items" has-border bg="var(--bg-wrapper)" />
<RTab v-model="active" variant="pill" :items="items" bg="#1f1f23" />

<RTab v-model="active" :items="items" has-border bg />
<RTab v-model="active" variant="link" :items="items" bg />
-->
