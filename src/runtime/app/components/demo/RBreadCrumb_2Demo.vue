<template>
  <div class="p-6 space-y-3 max-w-3xl">
    <h1 class="text-lg font-semibold">Page2: usePageHeader (reactive)</h1>
    <p class="text-sm text-muted">
      The header is registered with <code>usePageHeader()</code> using a getter, so typing below
      updates the topbar label and breadcrumb live. It is released automatically on unmount or
      deactivation.
    </p>
    <UInput v-model="name" size="sm" placeholder="Rename the header label" />
  </div>
</template>

<script setup>
const localePath = useLocalePath();
const name = ref("Page2");
const label = computed(() => name.value || "Page2");

usePageHeader(() => ({
  hasBack: true,
  toolTip: "Back to Page1",
  label: label.value,
  subLabel: "page-driven header",
  fnBack: () => navigateTo(localePath("/demo/demoBreadcrumb/page1")),
  breadcrumb: {
    items: [
      { label: "Home", to: "/demo/demoBreadcrumb" },
      { label: "Page1", to: "/demo/demoBreadcrumb/page1" },
      { label: label.value }, // current page
    ],
    onClick: (to) => navigateTo(localePath(to)),
  },
}));
</script>