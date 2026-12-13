<template>
  <div class="p-6 space-y-3 max-w-3xl">
    <h1 class="text-lg font-semibold">Page2: page-driven mode</h1>
    <p class="text-sm text-muted">
      This page calls <code>useBreadCrumb().add()</code> with a back button, subLabel and a
      page breadcrumb. Use the topbar back arrow or a crumb to navigate.
    </p>
    <div class="flex items-center gap-2">
      <UInput v-model="name" size="sm" placeholder="Rename the header label" />
      <UButton size="sm" variant="soft" @click="register">Update header</UButton>
    </div>
    <p class="text-xs text-muted">
      Re-calling <code>add()</code> updates the header (async data, locale change).
    </p>
  </div>
</template>

<script setup>
const localePath = useLocalePath();
const name = ref("Page2");

function register() {
  useBreadCrumb().add({
    hasBack: true,
    toolTip: "Back to Page1",
    label: name.value || "Page2",
    subLabel: "page-driven header",
    fnBack: () => navigateTo(localePath("/demo/demoBreadcrumb/page1")),
    breadcrumb: {
      items: [
        { label: "Home", to: "/demo/demoBreadcrumb" },
        { label: "Page1", to: "/demo/demoBreadcrumb/page1" },
        { label: name.value || "Page2" }, // current page
      ],
      onClick: (to) => navigateTo(localePath(to)),
    },
  });
}

register();
onActivated(register); // needed only if the page is kept alive
</script>