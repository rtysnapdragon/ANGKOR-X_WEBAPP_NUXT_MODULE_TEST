<template>
  <div class="p-6 space-y-6 max-w-3xl">
    <div>
      <h1 class="text-lg font-semibold">Breadcrumb / page header demo</h1>
      <p class="text-sm text-muted">
        Pick a scenario and watch the topbar header change. Current mode:
        <b :class="isCustom ? 'text-primary' : 'text-success'">
          {{ isCustom ? "page-driven (add() called)" : "fallback (UBreadcrumb from route)" }}
        </b>
      </p>
    </div>

    <div class="flex flex-wrap gap-2">
      <UButton
        v-for="s in scenarios"
        :key="s.key"
        size="sm"
        :variant="active === s.key ? 'solid' : 'outline'"
        @click="apply(s)"
      >
        {{ s.title }}
      </UButton>
    </div>

    <UCard>
      <template #header>
        <span class="text-sm font-medium">{{ current.title }}</span>
      </template>
      <p class="text-sm text-muted mb-3">{{ current.desc }}</p>
      <pre class="text-xs overflow-x-auto rounded-md bg-elevated p-3">{{ current.code }}</pre>
    </UCard>

    <UCard>
      <template #header>
        <span class="text-sm font-medium">Route-based demo pages</span>
      </template>
      <div class="flex flex-wrap gap-2">
        <UButton size="sm" variant="soft" :to="localePath('/demo/demoBreadcrumb/page1')">
          Page1 (no add() → fallback)
        </UButton>
        <UButton size="sm" variant="soft" :to="localePath('/demo/demoBreadcrumb/page2')">
          Page2 (add() with back + breadcrumb)
        </UButton>
      </div>
      <p class="text-xs text-muted mt-3">
        Navigating away resets the header via
        <code>breadcrumb-reset.global.js</code>; Page1 starts in fallback mode even if you
        picked a scenario here.
      </p>
    </UCard>
  </div>
</template>

<script setup>
const localePath = useLocalePath();
const store = useBreadCrumb();
const { isCustom } = storeToRefs(store);

const scenarios = [
  {
    key: "fallback",
    title: "Fallback",
    desc: "No add() call: the topbar shows route-derived UBreadcrumb.",
    code: `// nothing to call, or to return to fallback:\nuseBreadCrumb().reset();`,
    run: () => store.reset(),
  },
  {
    key: "label",
    title: "Label only",
    desc: "Smallest page-driven header.",
    code: `useBreadCrumb().add({ label: "Dashboard" });`,
    run: () => store.add({ label: "Dashboard" }),
  },
  {
    key: "back",
    title: "Back + tooltip",
    desc: "Back button with a custom tooltip. fnBack errors surface as a toast.",
    code: `useBreadCrumb().add({
  hasBack: true,
  toolTip: "Back to demo home",
  label: "Edit product",
  fnBack: () => navigateTo(localePath("/demo/demoBreadcrumb")),
});`,
    run: () =>
      store.add({
        hasBack: true,
        toolTip: "Back to demo home",
        label: "Edit product",
        fnBack: () => navigateTo(localePath("/demo/demoBreadcrumb")),
      }),
  },
  {
    key: "sub",
    title: "Label + subLabel",
    desc: "Secondary line under the title.",
    code: `useBreadCrumb().add({
  hasBack: true,
  label: "Order #1024",
  subLabel: "Created 12 Dec 2026",
});`,
    run: () =>
      store.add({
        hasBack: true,
        label: "Order #1024",
        subLabel: "Created 12 Dec 2026",
        fnBack: () => {},
      }),
  },
  {
    key: "crumb",
    title: "Label + breadcrumb",
    desc: "Page-level RBreadCrumb; onClick receives the item's `to`.",
    code: `useBreadCrumb().add({
  hasBack: true,
  label: "Edit product",
  breadcrumb: {
    items: [
      { label: "Demo", to: "/demo/demoBreadcrumb" },
      { label: "Page1", to: "/demo/demoBreadcrumb/page1" },
      { label: "Edit" }, // current
    ],
    onClick: (to) => navigateTo(localePath(to)),
  },
});`,
    run: () =>
      store.add({
        hasBack: true,
        label: "Edit product",
        breadcrumb: {
          items: [
            { label: "Demo", to: "/demo/demoBreadcrumb" },
            { label: "Page1", to: "/demo/demoBreadcrumb/page1" },
            { label: "Edit" },
          ],
          onClick: (to) => navigateTo(localePath(to)),
        },
        fnBack: () => {},
      }),
  },
  {
    key: "full",
    title: "Everything",
    desc: "Back + tooltip + label + subLabel + breadcrumb.",
    code: `useBreadCrumb().add({
  hasBack: true,
  toolTip: "Back",
  label: "Edit product",
  subLabel: "SKU-0042",
  fnBack: () => navigateTo(localePath("/demo/demoBreadcrumb")),
  breadcrumb: { items: [...], onClick: (to) => navigateTo(localePath(to)) },
});`,
    run: () =>
      store.add({
        hasBack: true,
        toolTip: "Back",
        label: "Edit product",
        subLabel: "SKU-0042",
        fnBack: () => navigateTo(localePath("/demo/demoBreadcrumb")),
        breadcrumb: {
          items: [
            { label: "Demo", to: "/demo/demoBreadcrumb" },
            { label: "Page1", to: "/demo/demoBreadcrumb/page1" },
            { label: "Edit" },
          ],
          onClick: (to) => navigateTo(localePath(to)),
        },
      }),
  },
  {
    key: "error",
    title: "fnBack throws",
    desc: "Click the back arrow: RBtnBack catches the error and shows an error toast.",
    code: `useBreadCrumb().add({
  hasBack: true,
  label: "Broken back",
  fnBack: () => { throw new Error("Cannot go back from here"); },
});`,
    run: () =>
      store.add({
        hasBack: true,
        label: "Broken back",
        fnBack: () => {
          throw new Error("Cannot go back from here");
        },
      }),
  },
];

const active = ref("fallback");
const current = computed(() => scenarios.find((s) => s.key === active.value));

function apply(s) {
  active.value = s.key;
  s.run();
}

// Index starts in fallback mode (the global middleware already reset the store).
// If this page is kept alive, restore the selected scenario on re-activation.
onActivated(() => current.value.run());
</script>
