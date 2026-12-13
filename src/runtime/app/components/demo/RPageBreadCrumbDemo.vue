<template>
  <div class="p-6 space-y-5 max-w-5xl">
    <div>
      <h1 class="text-lg font-semibold">RHeaderBreadCrumb: all cases</h1>
      <p class="text-sm text-muted">
        Pick a case. The preview below renders <code>&lt;RHeaderBreadCrumb&gt;</code> with the
        state written by the snippet (store <code>usePageBreadCrumb</code>).
      </p>
    </div>

    <!-- Case picker -->
    <div v-for="group in groups" :key="group" class="space-y-1.5">
      <div class="text-xs font-medium uppercase tracking-wide text-muted">{{ group }}</div>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="s in scenarios.filter((x) => x.group === group)"
          :key="s.key"
          size="xs"
          :variant="active === s.key ? 'solid' : 'outline'"
          @click="apply(s)"
        >
          {{ s.title }}
        </UButton>
      </div>
    </div>

    <!-- Live preview -->
    <UCard>
      <template #header>
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">{{ current.title }}</span>
          <UBadge size="sm" variant="subtle" :label="current.group" />
        </div>
      </template>

      <div class="rounded-md border border-default p-4 min-h-[88px]">
        <RHeaderBreadCrumb :key="active" v-bind="current.props">
          <!-- slot cases -->
          <template v-if="current.slot === 'heading'" #icon>
            <span class="text-xl">★</span>
          </template>
          <template v-if="current.slot === 'heading'" #title>
            <h1 class="text-lg font-bold text-primary">Title from #title slot</h1>
          </template>
          <template v-if="current.slot === 'heading'" #description>
            <p class="text-xs text-muted">Description from #description slot</p>
          </template>

          <template v-if="current.slot === 'action-item'" #action-item="{ item, onClick }">
            <UButton
              :label="item.label"
              :icon="item.icon"
              color="success"
              variant="soft"
              size="xs"
              @click="onClick"
            />
          </template>

          <template v-if="current.slot === 'left-panel'" #left-panel>
            <div class="text-sm space-y-2">
              <div class="font-medium">Content from #left-panel slot</div>
              <UInput size="xs" placeholder="Filter…" />
            </div>
          </template>
        </RHeaderBreadCrumb>

        <p v-if="current.empty" class="text-sm text-muted">
          Nothing renders: no back, items, title, icon, leftButton or actions.
        </p>

        <!-- extra controls for the reactive case -->
        <div v-if="active === 'reactive'" class="mt-4 flex items-center gap-2">
          <UInput v-model="liveTitle" size="xs" placeholder="Edit the title live" />
          <UButton size="xs" variant="soft" :loading="saving" @click="save">Simulate save</UButton>
        </div>
      </div>

      <p class="text-sm text-muted mt-3">{{ current.desc }}</p>
      <pre class="mt-3 text-xs overflow-x-auto rounded-md bg-elevated p-3">{{ current.code }}</pre>
    </UCard>
  </div>
</template>

<script setup>
import { defineComponent, h, resolveComponent, watchEffect } from "vue";

const localePath = useLocalePath();
const toast = useToast();
const store = usePageBreadCrumb(); // rename if your store export differs

const UBadge = resolveComponent("UBadge");
const UButton = resolveComponent("UButton");

const HERE = localePath("/demo/headerBreadCrumb"); // same page: links never 404 or reset
const say = (title) => () => toast.add({ title });

// Template components (defineComponent objects are wrapped by the store)
const Toolbar = defineComponent({
  setup: () => () =>
    h("div", { class: "flex items-center gap-2" }, [
      h(UBadge, { label: "Draft", color: "warning", variant: "subtle" }),
      h(UButton, { size: "xs", label: "Publish", icon: "i-lucide-send", onClick: say("Published") }),
    ]),
});
const Panel = defineComponent({
  setup: () => () => h("div", { class: "text-sm" }, "Popover content from leftButton.render"),
});
const LeftTpl = () => h("div", { class: "text-sm font-semibold" }, "Custom leftTemplate (replaces heading)");

// Reactive case state
const liveTitle = ref("Live title");
const saving = ref(false);
let stopLive = () => {};
function save() {
  saving.value = true;
  setTimeout(() => (saving.value = false), 1200);
}

/* ────────────────────────────────────────────────────────────────────────── */
const scenarios = [
  /* ── Header ── */
  {
    key: "basic", group: "Header", title: "Title + description + icon",
    desc: "Header text with an icon badge.",
    code: `usePageBreadCrumb().add({
  title: "Users",
  description: "Manage accounts",
  icon: "i-lucide-users",
});`,
    run: () => store.add({ title: "Users", description: "Manage accounts", icon: "i-lucide-users" }),
  },
  {
    key: "real", group: "Header", title: "Real page example",
    desc: "The Localization page snippet: icon + title + linked first crumb + current crumb.",
    code: `usePageBreadCrumb().add({
  title: t("localization"),
  icon: "ri-global-line",
  items: [
    { label: t("localization"), to: localePath("/settings/localization/countries"), icon: "ri-global-line" },
    { label: t("countries"), icon: "ri-flag-2-line" },
  ],
});`,
    run: () =>
      store.add({
        title: "Localization",
        icon: "ri-global-line",
        items: [
          { label: "Localization", to: HERE, icon: "ri-global-line" },
          { label: "Countries", icon: "ri-flag-2-line" },
        ],
      }),
  },

  /* ── Breadcrumb items ── */
  {
    key: "items-strings", group: "Breadcrumb items", title: "Plain strings",
    desc: "Strings are normalized to { label }. The last crumb is the current page.",
    code: `usePageBreadCrumb().add({ items: ["Home", "Settings", "Profile"] });`,
    run: () => store.add({ items: ["Home", "Settings", "Profile"] }),
  },
  {
    key: "items-all", group: "Breadcrumb items", title: "to / onClick / icon / tooltip / children",
    desc: "Route links (hover colors icon + label, underlines the label only), custom tooltip / tooltip off, click-only crumb, RPopover children (incl. disabled child) and the current crumb.",
    code: `usePageBreadCrumb().add({
  items: [
    { label: "Home", to: "/", icon: "i-lucide-home", tooltip: "Go to the home page" },
    { label: "Settings", to: "/settings", icon: "i-lucide-settings" }, // RTooltip :prevent
    { label: "Reports", onClick: () => toast.add({ title: "Reports clicked" }) },
    { label: "Sales", children: [
        { label: "Overview", icon: "i-lucide-chart-bar", to: "/sales" },
        { label: "Inventory", onClick: () => toast.add({ title: "Inventory" }) },
        { label: "Locked", disabled: true },
    ]},
    { label: "Monthly" },   // current
  ],
});`,
    run: () =>
      store.add({
        items: [
          { label: "Home", to: HERE, icon: "i-lucide-home", tooltip: "Go to the home page" },
          { label: "Settings", to: HERE, icon: "i-lucide-settings" },
          { label: "Reports", onClick: say("Reports clicked") },
          {
            label: "Sales",
            children: [
              { label: "Overview", icon: "i-lucide-chart-bar", to: HERE },
              { label: "Inventory", onClick: say("Inventory") },
              { label: "Locked", disabled: true },
            ],
          },
          { label: "Monthly" },
        ],
      }),
  },
  {
    key: "separator", group: "Breadcrumb items", title: "Custom separator",
    desc: "separatorIcon changes the divider between crumbs.",
    code: `usePageBreadCrumb().add({
  separatorIcon: "i-lucide-slash",
  items: ["Home", "Settings", "Profile"],
});`,
    run: () => store.add({ separatorIcon: "i-lucide-slash", items: ["Home", "Settings", "Profile"] }),
  },

  /* ── Back button ── */
  {
    key: "back-default", group: "Back button", title: "Default back (router.back)",
    desc: "hasBack without fnBack falls back to router.back(); tooltip defaults to t('back'). Clicking leaves this page.",
    code: `usePageBreadCrumb().add({ hasBack: true, title: "Edit user" });`,
    run: () => store.add({ hasBack: true, title: "Edit user" }),
  },
  {
    key: "back-custom", group: "Back button", title: "Custom fnBack + tooltip",
    desc: "fnBack replaces router.back(); backTooltip overrides the tooltip.",
    code: `usePageBreadCrumb().add({
  hasBack: true,
  backTooltip: "Back to list",
  fnBack: () => navigateTo(localePath("/users")),
  title: "Edit user",
});`,
    run: () =>
      store.add({ hasBack: true, backTooltip: "Back to list", fnBack: say("fnBack called"), title: "Edit user" }),
  },

  /* ── Right side ── */
  {
    key: "actions", group: "Right side", title: "Actions (buttons)",
    desc: "Buttons via actions[]: icon, color, variant, disabled, loading, onClick, or `to` for navigation.",
    code: `usePageBreadCrumb().add({
  title: "Orders",
  actions: [
    { label: "Export", icon: "i-lucide-download", variant: "outline", color: "neutral", onClick: exportFn },
    { label: "Disabled", disabled: true },
    { label: "Loading", loading: true },
    { label: "Link", icon: "i-lucide-link", to: "/orders/new" },
    { label: "New", icon: "i-lucide-plus", onClick: createFn },
  ],
});`,
    run: () =>
      store.add({
        title: "Orders",
        actions: [
          { label: "Export", icon: "i-lucide-download", variant: "outline", color: "neutral", onClick: say("Export") },
          { label: "Disabled", disabled: true },
          { label: "Loading", loading: true },
          { label: "Link", icon: "i-lucide-link", to: HERE },
          { label: "New", icon: "i-lucide-plus", onClick: say("New") },
        ],
      }),
  },
  {
    key: "action-render", group: "Right side", title: "Per-action render",
    desc: "An action with `render` draws arbitrary content instead of a button.",
    code: `usePageBreadCrumb().add({
  title: "Orders",
  actions: [
    { label: "Save", onClick: save },
    { key: "badge", render: () => h(UBadge, { label: "Custom render" }) },
  ],
});`,
    run: () =>
      store.add({
        title: "Orders",
        actions: [
          { label: "Save", onClick: say("Saved") },
          { key: "badge", render: () => h(UBadge, { label: "Custom render" }) },
        ],
      }),
  },
  {
    key: "right-template", group: "Right side", title: "rightTemplate",
    desc: "Whole right side from a component (defineComponent object or functional). Wins over `actions`.",
    code: `usePageBreadCrumb().add({
  title: "Article",
  rightTemplate: Toolbar,          // defineComponent object or (props) => VNode
  actions: [{ label: "Ignored" }], // overridden by rightTemplate
});`,
    run: () => store.add({ title: "Article", rightTemplate: Toolbar, actions: [{ label: "Ignored" }] }),
  },

  /* ── Left side ── */
  {
    key: "left-template", group: "Left side", title: "leftTemplate",
    desc: "Replaces the heading (icon + title + description) with a custom component.",
    code: `usePageBreadCrumb().add({
  title: "Hidden by leftTemplate",
  leftTemplate: () => h("div", "Custom leftTemplate"),
  items: ["Home", "Page"],
});`,
    run: () => store.add({ title: "Hidden by leftTemplate", leftTemplate: LeftTpl, items: ["Home", "Page"] }),
  },
  {
    key: "left-button", group: "Left side", title: "leftButton (popover render)",
    desc: "Popover button next to back/crumbs. Content from `render`; tooltip + onClick side effect.",
    code: `usePageBreadCrumb().add({
  title: "Reports",
  leftButton: {
    label: "View", icon: "i-lucide-eye", tooltip: "Change view",
    onClick: () => console.log("opened"),
    render: Panel,
  },
  items: ["Home", "Reports"],
});`,
    run: () =>
      store.add({
        title: "Reports",
        leftButton: { label: "View", icon: "i-lucide-eye", tooltip: "Change view", onClick: say("Popover opened"), render: Panel },
        items: ["Home", "Reports"],
      }),
  },

  /* ── Slots & props ── */
  {
    key: "slot-heading", group: "Slots & props", title: "Slots: icon / title / description",
    desc: "Heading slots override the state values.",
    code: `<RHeaderBreadCrumb>
  <template #icon><span>★</span></template>
  <template #title><h1 class="text-primary">Title from slot</h1></template>
  <template #description><p>Description from slot</p></template>
</RHeaderBreadCrumb>`,
    slot: "heading",
    run: () => store.add({ items: ["Home", "Page"] }),
  },
  {
    key: "slot-action", group: "Slots & props", title: "Slot: #action-item",
    desc: "Customize how each action is drawn; `onClick` runs the action's handler.",
    code: `<RHeaderBreadCrumb>
  <template #action-item="{ item, onClick }">
    <UButton :label="item.label" color="success" variant="soft" @click="onClick" />
  </template>
</RHeaderBreadCrumb>`,
    slot: "action-item",
    run: () =>
      store.add({
        title: "Orders",
        actions: [
          { label: "Approve", icon: "i-lucide-check", onClick: say("Approved") },
          { label: "Reject", icon: "i-lucide-x", onClick: say("Rejected") },
        ],
      }),
  },
  {
    key: "slot-left", group: "Slots & props", title: "Slot: #left-panel",
    desc: "leftButton without `render` shows the #left-panel slot in its popover.",
    code: `usePageBreadCrumb().add({
  leftButton: { label: "Filters", icon: "i-lucide-filter", tooltip: "Open filters" },
});
// <template #left-panel> ...any markup... </template>`,
    slot: "left-panel",
    run: () =>
      store.add({
        title: "Products",
        leftButton: { label: "Filters", icon: "i-lucide-filter", tooltip: "Open filters" },
      }),
  },
  {
    key: "props", group: "Slots & props", title: "Props win over state",
    desc: "State says 'Title from store'; props passed to the component take priority.",
    code: `usePageBreadCrumb().add({ title: "Title from store", items: ["Store", "Items"] });

<RHeaderBreadCrumb
  title="Title from props"
  description="Props win over state"
  icon="i-lucide-flag"
  show-back
  back-tooltip="From props"
  :back-action="fn"
  separator-icon="i-lucide-arrow-right"
  :items="[{ label: 'Props', to: '/' }, { label: 'Items' }]"
  :actions="[{ label: 'Prop action' }]"
/>`,
    props: {
      title: "Title from props",
      description: "Props win over state",
      icon: "i-lucide-flag",
      showBack: true,
      backTooltip: "From props",
      backAction: say("backAction prop"),
      separatorIcon: "i-lucide-arrow-right",
      items: [{ label: "Props", to: HERE }, { label: "Items" }],
      actions: [{ label: "Prop action", onClick: say("Prop action") }],
    },
    run: () => store.add({ title: "Title from store", items: ["Store", "Items"] }),
  },

  /* ── Patterns ── */
  {
    key: "reactive", group: "Patterns", title: "Reactive (watchEffect)",
    desc: "Wrap add() in watchEffect so the bar follows refs. Edit the input or click save.",
    code: `const title = ref("Live title");
const saving = ref(false);

watchEffect(() =>
  usePageBreadCrumb().add({
    title: title.value,
    items: ["Home", title.value],
    actions: [{ label: "Save", loading: saving.value, onClick: save }],
  }),
);`,
    run: () => {
      stopLive = watchEffect(() =>
        store.add({
          title: liveTitle.value,
          items: ["Home", liveTitle.value || "…"],
          actions: [{ label: "Save", icon: "i-lucide-save", loading: saving.value, onClick: save }],
        }),
      );
    },
  },
  {
    key: "imperative", group: "Patterns", title: "Imperative setters",
    desc: "Granular setters; set() merges into the current state.",
    code: `const crumb = usePageBreadCrumb();
crumb.setTitle("Users", "Manage accounts", "i-lucide-users");
crumb.setBreadcrumbs(["Home", { label: "Users", to: "/users" }]);
crumb.setBack(() => navigateTo("/admin"), "Back");
crumb.setActions([{ label: "Add", onClick: add }]);
crumb.set({ description: "Merged via set()" });`,
    run: () => {
      store.setTitle("Users", "Manage accounts", "i-lucide-users");
      store.setBreadcrumbs(["Home", { label: "Users", to: HERE }]);
      store.setBack(say("setBack"), "Back");
      store.setActions([{ label: "Add", icon: "i-lucide-plus", onClick: say("Add") }]);
      store.set({ description: "Merged via set()" });
    },
  },
  {
    key: "clearBack", group: "Patterns", title: "clearBack()",
    desc: "Disables back AND clears actions, templates and leftButton; title/items stay.",
    code: `const crumb = usePageBreadCrumb();
crumb.add({ hasBack: true, title: "Kept", items: ["Home", "Page"], actions: [{ label: "Gone" }] });
crumb.clearBack();`,
    run: () => {
      store.add({ hasBack: true, title: "Kept", items: ["Home", "Page"], actions: [{ label: "Gone" }] });
      store.clearBack();
    },
  },
  {
    key: "empty", group: "Patterns", title: "Empty / reset",
    desc: "With nothing in the store the component renders nothing (v-if hasContent || showActions).",
    code: `usePageBreadCrumb().$reset();   // or .clear()`,
    empty: true,
    run: () => store.$reset(),
  },
  {
    key: "full", group: "Patterns", title: "Everything together",
    desc: "Back + header + leftButton + items with children + actions.",
    code: `usePageBreadCrumb().add({
  hasBack: true, backTooltip: "Back", fnBack: back,
  title: "Edit product", description: "SKU-0042", icon: "i-lucide-package",
  leftButton: { label: "View", icon: "i-lucide-eye", render: Panel },
  items: [...],
  actions: [{ label: "Save", onClick: save }],
});`,
    run: () =>
      store.add({
        hasBack: true,
        backTooltip: "Back",
        fnBack: say("Back"),
        title: "Edit product",
        description: "SKU-0042",
        icon: "i-lucide-package",
        leftButton: { label: "View", icon: "i-lucide-eye", render: Panel },
        items: [
          { label: "Products", to: HERE },
          { label: "Categories", children: [{ label: "Phones", to: HERE }, { label: "Cases", onClick: say("Cases") }] },
          { label: "Edit" },
        ],
        actions: [{ label: "Save", icon: "i-lucide-save", onClick: say("Saved") }],
      }),
  },
];

const groups = [...new Set(scenarios.map((s) => s.group))];
const active = ref(scenarios[0].key);
const current = computed(() => scenarios.find((s) => s.key === active.value));

function apply(s) {
  stopLive();
  stopLive = () => {};
  store.$reset();
  active.value = s.key;
  s.run();
}

onMounted(() => apply(current.value)); // client only: state holds functions
onActivated(() => apply(current.value)); // <KeepAlive>
onBeforeUnmount(() => stopLive());
</script>