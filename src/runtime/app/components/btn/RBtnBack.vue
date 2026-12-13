<template>
  <!-- RBtnBack.vue -->
  <div>
    <!-- Page-driven header: the page called useBreadCrumb().add() -->
    <template v-if="isCustom">
      <div
        v-if="isNotEmpty(data)"
        class="rty-nav-function"
        :class="
          isEmpty(data.subLabel) || isEmpty(data.breadcrumb)
            ? 'items-center'
            : 'items-start'
        "
      >
        <RTooltip :text="data.toolTip ?? $t('back')" v-if="data.hasBack">
          <div class="rty-btn-back" @click="fnBack">
            <i class="ri-arrow-left-wide-fill"></i>
          </div>
        </RTooltip>
        <div class="flex flex-col">
          <div class="rty-name-function color-primary">{{ data.label }}</div>
          <div
            v-if="isNotEmpty(data.subLabel)"
            class="text-[13px] color-sub-text whitespace-nowrap"
          >
            {{ data.subLabel }}
          </div>
          <div v-if="isNotEmpty(data.breadcrumb)">
            <RBreadCrumb
              :items="data.breadcrumb.items"
              @click="(item) => data.breadcrumb.onClick(localePath(item.to))"
            />
          </div>
        </div>
      </div>
    </template>

    <!-- Fallback: page did not use useBreadCrumb -> route-derived UBreadcrumb.
         Reuses .rty-nav-function so the topbar height doesn't jump between pages. -->
    <div
      v-else-if="fallbackItems?.length ?? []"
      class="rty-nav-function min-w-0 items-center"
    >
      <UBreadcrumb :items="fallbackItems" :ui="breadcrumbUi">
        <template #separator>
          <i class="ri-arrow-right-s-line text-[14px] text-muted"></i>
        </template>
      </UBreadcrumb>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  // Route-derived crumbs ({ label, to? }), supplied by AppTopbar.
  // Only rendered when the current page has not called useBreadCrumb().add().
  items: { type: Array, default: () => [] },
});

const toast = useToast();
const breadCrumbStore = useBreadCrumb();
const { data } = storeToRefs(breadCrumbStore);

// The page "uses useBreadCrumb" when add() put something displayable in the store.
// The store defaults (hasBack: false, label: null) count as "not used".
// Stale data from a previous page is cleared by middleware/breadcrumb-reset.global.js.
const isCustom = computed(
  () =>
    !!data.value.hasBack ||
    isNotEmpty(data.value.label) ||
    isNotEmpty(data.value.subLabel) ||
    isNotEmpty(data.value.breadcrumb),
);

// Last crumb = current page: never a link, slightly emphasised.
const fallbackItems = computed(() =>
  props.items.map((item, index, all) => {
    const isLast = index === all.length - 1;
    return {
      label: item.label, // plain text on purpose (labels derive from the URL; no v-html)
      to: isLast ? undefined : item.to,
      ui: isLast ? { link: "font-medium" } : undefined,
    };
  }),
);

// Per-instance slot overrides on top of the Nuxt UI 4 breadcrumb theme.
// tailwind-variants merges these last, so they win over the theme defaults.
// For app-wide styling, move this to app.config.ts -> ui.breadcrumb.slots.
const breadcrumbUi = {
  list: "gap-0.5",
  link: "text-xs font-[var(--font-400)] max-w-[160px]",
  linkLabel: "truncate",
  separator: "px-0.5",
};

function fnBack() {
  try {
    data.value.fnBack();
  } catch (error) {
    toast.add({
      color: "error", // Nuxt UI 4 semantic color ("red" is not valid in v4)
      title: error?.message ?? String(error),
    });
  }
}

// ***Note how to use breadcrumb (page-driven mode)
// useBreadCrumb().add({
//   hasBack: true,
//   label: "Page2",
//   subLabel: "...",
//   fnBack: () => navigateTo("/demo/demoBreadcrumb/page1"),
//   breadcrumb: {
//     items: [
//       { label: "Home", to: "/demo/demoBreadcrumb" },
//       { label: "Page1", to: "/demo/demoBreadcrumb/page1" },
//       { label: "Page2", to: "/demo/demoBreadcrumb/page2" }, // current page
//     ],
//     onClick: (to) => navigateTo(to),
//   },
// });
// Pages that never call add() get the route-derived UBreadcrumb automatically.
</script>

<style lang="scss">
.rty-nav-function {
  user-select: none;
  display: flex;
  height: 34px;
  min-height: 34px;

  .rty-btn-back {
    display: flex;
    align-items: center;
    width: 30px;
    height: 100%;
    font-size: 16px;
    line-height: 16px;
    font-weight: bold;
    color: var(--color-w-b-1);
    margin-left: -4px;
    cursor: pointer;

    i {
      pointer-events: none;
    }
  }

  .rty-name-function {
    font-size: 15px;
    line-height: 20px;
    font-family: var(--font-500);
    white-space: nowrap;
  }
}
</style>