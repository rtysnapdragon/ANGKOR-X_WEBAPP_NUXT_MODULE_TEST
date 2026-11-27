<template>
  <header class="app-topbar" >
    <Logo v-if="isLogoShow" type="header" @click="navigateTo(localePath('/'))" class="cursor-pointer"/>
    <div  class="lg:hidden">
      <RBtnExCol :collapsed="true" :label="$t('expand_sidebar')" @click="openMobile"/>
    </div>

    <!-- Route breadcrumb lives globally in layouts/navbar.vue as <RBreadCrumb/>,
         driven by usePageBreadCrumb() state (see SYS_FLOW "Page header flow"). -->
    <UBreadcrumb v-if="crumbs.length" :items="crumbs" class="min-w-0 flex-1" />
    <!-- <div class="ms-auto flex items-center gap-2">
    </div> -->
    <BtnActionHeader />
  </header>
</template>

<script setup>
const { t ,locales } = useI18n()
const route = useRoute()
const {openMobile, closeMobile: _closeMobile } = useSidebar();

const localeCodes = computed(() =>
  locales.value.map(locale =>
    typeof locale === 'string' ? locale : locale.code
  )
)

const crumbs = computed(() =>
  route.path
    .split('/')
    .filter(Boolean)
    .filter(segment => !localeCodes.value.includes(segment))
    .map(segment => ({
      label: t(segment.toLowerCase()),
    }))
)
const isLogoShow = computed(() => route.path === localePath('/dashboard'))
</script>


<style lang="scss" scoped>
.app-topbar {
  position: sticky;
  top: 0;
  z-index: 50;

  display: flex;
  align-items: center;
  gap: 12px;

  width: 100%;
  height: 56px;
  padding: 0 16px;

  box-sizing: border-box;
  backdrop-filter: blur(12px);
}
</style>
