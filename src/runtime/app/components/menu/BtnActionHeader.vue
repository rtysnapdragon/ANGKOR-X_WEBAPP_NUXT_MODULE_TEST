
<template>
  <div class="action-header-wrapper">
    <slot name="new" />
    <slot name="qr" />

    <UploadStatus />
    <BtnShowUploadProcess />
    <CloudStatus />
    <LanguageSwitcher />
    <ThemeToggle />
    <Notification />
    <AccountProfile />
  </div>
</template>

<script setup>
</script>

<style lang="scss" scoped>
.action-header-wrapper {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  gap: 16px;

  width: auto;
  max-width: 100%;
  min-width: 0;
  flex: 0 0 auto;

  box-sizing: border-box;
  position: relative;
  z-index: 30;
}
</style>
