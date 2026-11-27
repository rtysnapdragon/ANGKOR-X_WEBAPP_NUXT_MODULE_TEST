<template>
  <div class="ktr-header-top">
    <div class="ktr-head-container relative">
      <div class="head-left relative">
        <BtnIcon
          :class="`absolute top-[5px] left-[-22px] text-xl ${
            isCollapsed ? 'flex' : '!hidden'
          } ${windowWidth < 768 ? '!hidden' : 'flex'}`"
          @click="hideCollapsed"
          icon="ri-arrow-right-s-line"
        >
        </BtnIcon>
        <BtnIcon
          :class="`md:!hidden absolute top-[5px] left-[-22px] text-xl ${
            isOpen ? '!hidden' : ''
          }`"
          @click="menuOpen"
          icon="ri-menu-line"
        >
        </BtnIcon>
        <span
          :class="`font-semibold whitespace-nowrap line-clamp-1 color-w-b-1 ${
            windowWidth < 768 ? 'pl-5' : ''
          } ${isCollapsed || isOpen ? 'pl-5' : ''}`"
        >
          {{ $t(route.meta?.pageTitle ?? "") }}
        </span>
      </div>
      <div class="head-center"></div>
      <div class="head-right">
        <!-- <BtnHeaderAction>
          <NuxtLink @click="switchBranch"
            class="flex items-center gap-2.5 text-sm text-[#4B4B4B] dark:text-slate-100 cursor-pointer pl-5 px-1.5 py-1 hover:bg-[#acacac52]">
            <i class="ri-switch-line text-lg"></i>
            <span class="line-clamp-1">{{ $t('switch_database') }}</span>
          </NuxtLink>
        </BtnHeaderAction> -->
        <BtnHeaderAction />
      </div>
    </div>
    <div :class="`main-wrapper ${isResize ? 'pointer-events-none' : ''}`">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
// ;
const route = useRoute();

const props = defineProps([
  "isCollapsed",
  "isOpen",
  "windowWidth",
  "isResize",
  "type",
]);
const isCollapsed = computed(() => {
  return props.isCollapsed;
});
const isOpen = computed(() => {
  return props.isOpen;
});
const windowWidth = computed(() => {
  return props.windowWidth;
});
const isResize = computed(() => {
  return props.isResize;
});
const type = computed(() => {
  return props.type;
});

const emit = defineEmits(["hideCollapsed", "openMenu"]);

function hideCollapsed() {
  emit("hideCollapsed");
}
function menuOpen() {
  emit("openMenu");
}

// function getTitle(data, nameRoute) {
//   const name = nameRoute[nameRoute.length - 1];
//   // console.log("Name", data?.map((e) => e.menu)[0]?.filter((e) => e.href.split('/')[1] == name))
//   return data?.map((e) => e.menu)[0]?.filter((e) => e.href.split('/')[1] == name);
// }

function switchBranch() {
  navigateTo(localePath(`/switchdatabase?next=${route.fullPath}`));
}
</script>

<style lang="scss" scoped>
.main-wrapper {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 50px);
  overflow-y: auto;
}
</style>
