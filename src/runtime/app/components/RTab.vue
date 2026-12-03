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
    <template v-for="(_, name) in $slots" :key="name" #[slotName(name)]="s">
      <slot :name="name" v-bind="s" />
      <!-- <slot :name="name" v-bind="{ ...s, selected: isSelected(s.item) }" /> -->
    </template>
  </UTabs>
</template>

<script setup>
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
})

const emits = defineEmits(['onChange'])
const isSelected = (item) => item?.value === active.value
const route = useRoute()
const router = useRouter()
const refRTab = ref()

const tabs = computed(() => props.items)
const active = computed(() => model.value ?? props.items[0]?.value)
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

const base = computed(() => {
  switch (props.variant) {
    case 'link':
      return {
        root: 'w-full flex flex-col items-start justify-start',
        list: props.underline
          ? 'r-tabs__list r-tabs__list--fit'
          : 'r-tabs__list r-tabs__list--fit r-tabs__list--no-underline',
        indicator: 'r-tabs__link-indicator',
        trigger: 'r-tabs__trigger--fit',
      }
    case 'pill':
      return {
        root: 'w-full flex flex-col items-start justify-start',
        list: 'r-tabs__list r-tabs__list--pill',
        indicator: 'r-tabs__pill-indicator',
        trigger: 'r-tabs__trigger--pill',
      }
    default: // original mode
      return {
        root: 'w-full flex flex-col items-start justify-start',
        list: 'r-tabs__list',
        indicator: 'r-tabs__indicator',
        trigger: 'r-tabs__trigger',
      }
  }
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
function onUpdate(value) {
  model.value = value
  const index = props.items.findIndex(e => e.value === value)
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

.r-tabs__indicator {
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
  height: 32px;
  padding: 5px 12px;
  border-radius: var(--r-md, 8px);
  color: var(--c-muted);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: normal;
  transition: all 510ms ease;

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
</style>