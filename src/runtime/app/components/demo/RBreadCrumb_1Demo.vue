<template>
  <div class="p-6 space-y-3 max-w-3xl">
    <h1 class="text-lg font-semibold">Page1: fallback mode</h1>
    <p class="text-sm text-muted">
      This page never calls <code>useBreadCrumb().add()</code>, so the topbar shows the
      route-derived <code>UBreadcrumb</code>. Intermediate crumbs link only if a page exists for
      that path; the last crumb is plain text.
    </p>
    <p class="text-xs text-muted">
      i18n keys needed: <code>demo</code>, <code>demobreadcrumb</code>, <code>page1</code>.
    </p>
    <div class="flex gap-2">
      <UButton size="sm" variant="outline" :to="localePath('/demo/demoBreadcrumb')">Demo home</UButton>
      <UButton size="sm" :to="localePath('/demo/demoBreadcrumb/page2')">Go to Page2</UButton>
    </div>
  </div>
</template>

<script setup>
const localePath = useLocalePath();
// Intentionally empty: no useBreadCrumb() usage.
</script>
