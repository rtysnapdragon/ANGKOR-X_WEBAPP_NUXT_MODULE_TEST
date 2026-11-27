<template>
  <div class="navbar-left" :style="{ width: navWidth + 'px' }">
    <div class="navbar-header">
      <NuxtLink :to="localePath('/')">
        <img src="/customer/logo/nav_header_logo_name.svg" alt="" class="h-[35px] aspect-[3/1]" />
      </NuxtLink>

      <BtnIcon :class="`text-xl`" @click="closedMenu" icon="ri-close-line" />
    </div>

    <div class="navbar-container" v-if="!dataMenu.getSelectedData.length">
      <NuxtLink v-if="!isCollapsed" :to="localePath('/')"
        class="navbar-menu h-[44px] hover:bg-gray-100 dark:hover:bg-slate-800">
        <span class="text-2xl"><i class="ri-arrow-left-line"></i></span>
        <span class="title-menu line-clamp-1">{{ $t("menu") }}</span>
      </NuxtLink>

      <OCTooltip v-if="isCollapsed" :text="$t('menu')" :popper="{ placement: 'right' }" style="display: block">
        <NuxtLink :to="localePath('/')" class="navbar-menu h-[44px] hover:bg-gray-100 dark:hover:bg-slate-800">
          <span class="text-2xl"><i class="ri-arrow-left-line"></i></span>
          <span class="title-menu line-clamp-1">{{ $t("menu") }}</span>
        </NuxtLink>
      </OCTooltip>
    </div>

    <div class="navbar-container" v-for="items in dataMenu.getSelectedData">
      <NuxtLink :to="localePath('/')" class="navbar-menu h-[44px] hover:bg-gray-100 dark:hover:bg-slate-800"
        @click="closedMenu">
        <span class="text-2xl"><i class="ri-arrow-left-line"></i></span>
        <span class="title-menu line-clamp-1">{{ $t("menu") }}</span>
      </NuxtLink>

      <div :class="`navbar-menu-title ${items.noTitle ? '!hidden' : ''}`">
        <span class="title-menu line-clamp-1">{{ $t(items.title) }}</span>
      </div>

      <!-- no data list menu -->
      <div v-if="!dataMenu.getData.length" class="navbar-menu-title">
        <span class="title-menu line-clamp-1">No list menu to show</span>
      </div>

      <ListMenu v-if="dataMenu.getData.length" v-for="item in items.menu" :items="item" :title="items.title"
        @closed="closedMenu" />
    </div>

    <OCTooltip :text="$t('switch_branch')" :popper="{ placement: 'right' }" style="display: block">
      <div class="switch-branch-container" @click="switchBranch">
        <div class="icon-branch-container">
          <div class="icon-branch text-xl">
            <i class="ri-building-4-line"></i>
          </div>
          <div class="grid items-center" v-for="item in database.getData?.Data?.filter(
            (e) => e.Code == db_code
          )">
            <span class="text-xs font-semibold line-clamp-1">{{
              $t("branch")
            }}</span>
            <span class="text-xs line-clamp-1">{{
              tBy({ km: item.Name, en: item.NameEnglish })
            }}</span>
          </div>
        </div>
      </div>
    </OCTooltip>
  </div>
</template>

<script setup>
const { str } = helper();
// ;
const route = useRoute();
const props = defineProps(["navWidth"]);
const navWidth = computed(() => {
  return props.navWidth;
});

const emit = defineEmits(["closedMenu"]);
function closedMenu() {
  emit("closedMenu");
}
function switchBranch() {
  navigateTo(`/switchdatabase?next=${route.fullPath}`);
}
const dataMenu = useMenuStore();
const database = useDatabaseStore();
const db_code = useCookie(str.dbCode);

mounted(async () => {
  await database.get();
});
</script>

<style lang="scss" scoped></style>
