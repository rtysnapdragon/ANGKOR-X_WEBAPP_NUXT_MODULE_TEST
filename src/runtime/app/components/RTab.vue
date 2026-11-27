<template>
  <UTabs
    ref="refRTab"
    v-model="model"
    :default-value="startValue"
    :items="tabItems"
    :orientation="orientation"
    :variant="variant"
    :content="content"
    :ui="mergedUi"
    @update:model-value="onChange"
  >
    <!-- trigger label: falls back to item.label so icon-only / plain tabs still render -->
    <template #default="{ item, index }">
      <slot name="default" v-bind="slotProps(index)">{{ item.label }}</slot>
    </template>

    <template v-if="$slots.leading" #leading="{ index }">
      <slot name="leading" v-bind="slotProps(index)" />
    </template>
    <template v-if="$slots.trailing" #trailing="{ index }">
      <slot name="trailing" v-bind="slotProps(index)" />
    </template>

    <!-- shared panel for every item without its own `slot` (this was #item in Nuxt UI 2) -->
    <template #content="{ item, index }">
      <div class="rtab__panel">
        <slot name="item" v-bind="slotProps(index)">{{ item.content }}</slot>
      </div>
    </template>

    <!-- per-item panels: { label, slot: 'account' } -> <template #account="{ item, index, selected }"> -->
    <template v-for="name in slotNames" :key="name" #[name]="{ index }">
      <div class="rtab__panel">
        <slot :name="name" v-bind="slotProps(index)" />
      </div>
    </template>
  </UTabs>
</template>

<script setup>
/**
 * RTab: wrapper around Nuxt UI 4 <UTabs> that keeps the previous RTab API.
 *
 *   v-model        the active item's `value` when items have one ({ value: 'list', label }),
 *                  otherwise the tab INDEX (number). No get()/set() needed on the page.
 *   defaultIndex   initial tab (by position) when v-model is empty
 *   isObject       onChange emits the item object instead of the index
 *   NotClearRoute  do not strip the query string on mount
 *   items[]        { label, icon, badge, content, slot, disabled, ... }  (slot = named panel slot)
 *   slots          default, item, <item.slot>, leading, trailing
 *   expose         RTab(), jumpTo(index), disabled(index, flag)
 *
 * Flow is the original one: `model` goes straight into <UTabs v-model="model">, `defaultIndex`
 * becomes UTabs' default-value, and @on-change fires on user clicks only (it still emits the INDEX,
 * or the item with isObject). UTabs matches v-model against item values: an item without `value`
 * gets its numeric index, so index-based v-model keeps working. Types must match (a number model for
 * index tabs, the same string/number you wrote in `value` otherwise). `ui` takes flat slot class strings.
 * Every other UTabs prop (size, color, unmount-on-hide, activation-mode, class ...) falls through.
 *
 * Array-style props have no Boolean casting: use `:is-object="true"` / `:NotClearRoute="true"`.
 * A bare attribute (`is-object`) arrives as "" and is treated as true.
 *
 * Panels slide + fade in the direction of travel. This needs the panels to live inside RTab
 * (items[].content, #item or #<item.slot>); with :content="false" there is nothing to animate here.
 */
const model = defineModel();
const props = defineProps([
  "ui",
  "orientation",
  "defaultIndex",
  "items",
  "isObject",
  "NotClearRoute",
  "variant",
  "content"
]);
const emits = defineEmits(["onChange"]);

const route = useRoute();
const router = useRouter();
const refRTab = ref();

const flag = (v) => v === "" || v === true || v === "true";
const items = computed(() => props.items ?? []);
const isObject = computed(() => flag(props.isObject));
const NotClearRoute = computed(() => flag(props.NotClearRoute));
const content = computed(() => (props.content == null ? true : flag(props.content)));

// animations stay off for the first paint (no fade when the page loads), on after mount
const ready = ref(false);
const dir = ref(1); // 1 = moving forward (left to right), -1 = backward

/* ───────── clear the query string on mount (old behaviour, client only) ───────── */
watch(
  NotClearRoute,
  (keep) => {
    if (keep || !import.meta.client) return;
    if (Object.keys(route.query).length) router.replace(route.path);
  },
  { immediate: true }
);

/* ───────── items / model ───────── */
const forcedDisabled = ref({}); // set by the exposed disabled(index, flag)

// UTabs matches its v-model against items[].value: keep the caller's value, else use the index
const tabItems = computed(() =>
  items.value.map((it, i) => ({
    ...it,
    value: it.value ?? i,
    disabled: i in forcedDisabled.value ? forcedDisabled.value[i] : it.disabled,
  }))
);

const indexOfValue = (v) => tabItems.value.findIndex((i) => i.value === v);
const startValue = computed(() => tabItems.value[Number(props.defaultIndex ?? 0) || 0]?.value ?? 0);
const current = computed(() => Math.max(0, indexOfValue(model.value ?? startValue.value))); // active INDEX

// Direction of travel for the slide. Sync flush: it must be set before the render that swaps panels,
// whoever changed the model (user click, jumpTo, or the parent's own v-model).
watch(
  model,
  (next, prev) => {
    dir.value = indexOfValue(next) >= indexOfValue(prev ?? startValue.value) ? 1 : -1;
  },
  { flush: "sync" }
);

// user-initiated changes only (v-model has already updated `model` by the time this runs)
function onChange(v) {
  const index = indexOfValue(v);
  emits("onChange", isObject.value ? items.value[index] : index);
}

// props handed to every slot, same shape the old component exposed
const slotProps = (index) => ({
  item: items.value[index],
  index,
  selected: index === current.value,
  disabled: !!tabItems.value[index]?.disabled,
});

const slotNames = computed(() => [
  ...new Set(items.value.filter((e) => e.slot).map((e) => e.slot)),
]);

/* ───────── stretch mode, same as Nuxt UI: :ui="{ trigger: 'grow' }" or class "rtab--fill" ───────── */
const classText = (v) => (Array.isArray(v) ? v.flat(Infinity) : [v]).filter(Boolean).join(" ");
const hasClass = (v, re) => re.test(classText(v));
const fill = computed(
  () =>
    hasClass(props.ui?.trigger, /(^|\s)(grow|flex-1|flex-auto)(\s|$)/) ||
    hasClass(props.ui?.list, /(^|\s)w-full(\s|$)/)
);

/* ───────── ui: our Sass class names, caller classes appended ───────── */
const mergedUi = computed(() => {
  const base = {
    root: [
      "rtab",
      `rtab--${props.variant || "pill"}`,
      ready.value ? "rtab--ready" : "",
      fill.value ? "rtab--fill" : "",
      dir.value > 0 ? "rtab--fwd" : "rtab--back", // class (not inline style) so every panel inherits the direction
    ],
    list: "rtab__list",
    indicator: "rtab__indicator",
    trigger: "rtab__trigger",
    label: "rtab__label",
    content: "rtab__content",
  };
  const out = { ...base };
  for (const [key, val] of Object.entries(props.ui ?? {})) {
    if (typeof val === "string" || Array.isArray(val)) out[key] = [base[key], val];
    else if (import.meta.dev)
      console.warn(`[RTab] ui.${key} must be a class string in Nuxt UI 4 (nested v2 objects are ignored).`);
  }
  return out;
});

/* ───────── scrolling list: keep the active tab visible, wheel scrolls sideways ───────── */
const getList = () => refRTab.value?.$el?.querySelector?.('[role="tablist"]');

watch(current, async () => {
  await nextTick();
  const list = getList();
  if (!list || list.scrollWidth <= list.clientWidth) return; // nothing to scroll, avoid page jumps
  list
    .querySelector('[data-state="active"]')
    ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
});

// the scrollbar is hidden, so a mouse wheel needs to move the tabs sideways
function onWheel(e) {
  const list = e.currentTarget;
  if (list.scrollWidth <= list.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  list.scrollLeft += e.deltaY;
  e.preventDefault();
}
let wheelList = null;
onMounted(() => {
  requestAnimationFrame(() => (ready.value = true));
  wheelList = getList();
  wheelList?.addEventListener("wheel", onWheel, { passive: false });
});
onBeforeUnmount(() => wheelList?.removeEventListener("wheel", onWheel));

/* ───────── public API ───────── */
function RTab() {
  return refRTab.value;
}
defineExpose({
  RTab,
  jumpTo: (index) => {
    model.value = tabItems.value[index]?.value ?? index;
  },
  // disables `index` (or re-enables it) and releases every other tab back to its own `disabled`
  disabled: (index, disabled) => {
    forcedDisabled.value = { [index]: !!disabled };
  },
});
</script>

<style lang="scss">
/* ── tokens: override per page, e.g. style="--rtab-height: 44px" ── */
.rtab {
  --rtab-height: 36px;
  --rtab-radius: 8px;
  --rtab-gap: 6px;
  --rtab-travel: 40px; // sideways distance of the panel slide
  --rtab-active-bg: var(--color-primary, var(--c-accent, #ff8c42));
  --rtab-active-text: var(--color-active, #fff);
  --rtab-text: var(--color-sub-text, var(--c-muted, #8a7f72));
  --rtab-text-hover: var(--c-text, #1a1510);
  --rtab-focus: var(--color-primary, var(--c-accent, #ff8c42));
  --rtab-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --rtab-out: 220ms; // old panel fades out
  --rtab-in: 420ms; // new panel fades in
  --rtab-in-delay: 140ms; // gap between the two
  --rtab-dir: 1;

  &.rtab--fwd { --rtab-dir: 1; }
  &.rtab--back { --rtab-dir: -1; }

  /* Nuxt UI 4 utilities live in @layer, so these un-layered rules win without !important
     (except the animation, which is forced below). */

  /* Grid instead of flex: the outgoing and incoming panels share ONE cell, so a crossfade never stacks them. */
  display: grid;
  overflow-x: clip; // the slide travels outside the box; keep it from scrolling the page sideways
  &:not([data-orientation='vertical']) {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 16px;
    > .rtab__list { grid-row: 1; grid-column: 1; }
    > .rtab__content { grid-row: 2; grid-column: 1; }
  }
  &[data-orientation='vertical'] {
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 16px;
    > .rtab__list { grid-row: 1; grid-column: 1; align-self: start; }
    > .rtab__content { grid-row: 1; grid-column: 2; }
  }

  .rtab__list {
    min-width: 0;
    width: fit-content; // tabs hug their labels
    max-width: 100%; // and scroll sideways when they don't fit
    gap: var(--rtab-gap);
    overflow-x: auto;
    overflow-y: hidden;
    scroll-behavior: smooth;
    scroll-snap-type: x proximity;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none; // Firefox
    -ms-overflow-style: none; // old Edge
    &::-webkit-scrollbar { display: none; } // Chrome / Safari
  }

  .rtab__trigger {
    flex: 0 0 auto; // no stretching
    width: auto;
    min-width: 0;
    padding-inline: 16px; // the label sets the width
    height: var(--rtab-height);
    border-radius: var(--rtab-radius);
    font-weight: 500;
    letter-spacing: 0;
    scroll-snap-align: center;
    transition: color 0.2s ease;
    &:focus-visible { outline: 2px solid var(--rtab-focus); outline-offset: 2px; }
    &:disabled { opacity: 0.5; cursor: not-allowed; }
  }
  .rtab__label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* the sliding indicator glides instead of snapping */
  .rtab__indicator {
    transition-duration: 300ms;
    transition-timing-function: var(--rtab-ease);
  }

  .rtab__content { width: 100%; min-width: 0; outline: none; }
  .rtab__panel { width: 100%; min-width: 0; }

  /* ── panel slide + fade, forced over Nuxt UI ──
     Reka waits for a CSS animation to finish before unmounting an inactive panel, but only when the
     animation NAME differs between states. Hence two keyframes: rtab-in (active) and rtab-out (inactive). */
  &.rtab--ready .rtab__content {
    &[data-state='active'] {
      animation: rtab-in var(--rtab-in) var(--rtab-ease) var(--rtab-in-delay) both !important;
    }
    &[data-state='inactive'] {
      animation: rtab-out var(--rtab-out) ease-in both !important;
      pointer-events: none;
    }
  }

  /* pill: flat triggers, one sliding accent indicator behind the active one */
  // &.rtab--pill {
  //   .rtab__list { padding: 0; background: transparent; }
  //   .rtab__indicator { border-radius: var(--rtab-radius); background: var(--rtab-active-bg); box-shadow: none; }
  //   .rtab__trigger {
  //     color: var(--rtab-text);
  //     &:hover:not(:disabled):not([data-state='active']) { color: var(--rtab-text-hover); }
  //     &[data-state='active'] { color: var(--rtab-active-text); }
  //   }
  //   &:not([data-orientation='vertical']) .rtab__indicator { top: 0; bottom: 0; }
  //   &[data-orientation='vertical'] .rtab__indicator { left: 0; right: 0; }
  // }

  &.rtab--pill {
    --rtab-tab-fade: 480ms;               // fade duration, tune to taste

    .rtab__list { padding: 0; background: transparent; }

    // the sliding red box is no longer used
    .rtab__indicator { display: none; }

    .rtab__trigger {
      position: relative;
      isolation: isolate;                 // keeps the pill behind the label
      color: var(--rtab-text);
      transition: color var(--rtab-tab-fade) ease;

      // the red pill lives on the tab itself
      &::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: var(--rtab-radius);
        background: var(--rtab-active-bg);
        opacity: 0;
        transform: scale(0.9);
        transition: opacity var(--rtab-tab-fade) ease,
                    transform var(--rtab-tab-fade) var(--rtab-ease);
      }

      &[data-state='active'] {
        color: var(--rtab-active-text);
        &::before { opacity: 1; transform: none; }
      }

      // soft hover hint on inactive tabs
      &:hover:not(:disabled):not([data-state='active']) {
        color: var(--rtab-text-hover);
        &::before { opacity: 0.12; transform: none; }
      }
    }
  }
  /* link: keep Nuxt UI's underline indicator, only colour it */
  &.rtab--link .rtab__indicator { background: var(--rtab-active-bg); }
  &.rtab--link:not([data-orientation='vertical']) .rtab__indicator { bottom: 0; } // not clipped by the scroll box

  /* fill: triggers share the full row (Nuxt UI "grow"), label centred; still scrolls if they can't fit */
  &.rtab--fill {
    .rtab__list { width: 100%; }
    .rtab__trigger { flex: 1 0 auto; justify-content: center; }
  }

  /* phones: tabs fill the row, but never shrink below their label (so they still scroll if too many) */
  @media (max-width: 540px) {
    .rtab__list { width: 100%; }
    .rtab__trigger { flex: 1 0 auto; }
  }
}

/* forward: new panel enters from the right, old leaves to the left. Backward: mirrored. */
@keyframes rtab-in {
  from { opacity: 0; transform: translate3d(calc(var(--rtab-dir, 1) * var(--rtab-travel, 40px)), 0, 0) scale(0.98); }
  to { opacity: 1; transform: none; }
}
@keyframes rtab-out {
  to { opacity: 0; transform: translate3d(calc(var(--rtab-dir, 1) * var(--rtab-travel, 40px) * -1), 0, 0) scale(0.98); }
}

/* no motion: no animation name, so Reka unmounts the old panel immediately */
@media (prefers-reduced-motion: reduce) {
  .rtab.rtab--ready .rtab__content { animation: none !important; }
  .rtab .rtab__indicator,
  .rtab .rtab__trigger { transition: none; }
}

/* still used by other screens */
.tab-bg-default { background-color: var(--bg-wrapper); letter-spacing: 0 !important; }
.tab-bg-active-marker { background-color: var(--color-primary) !important; }
</style>