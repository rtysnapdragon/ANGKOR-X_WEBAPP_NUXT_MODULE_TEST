<template>
  <div
    class="item-action"
    v-for="action in actions"
    @click="click(action.type)"
    :class="`${action.color} ${action.disabled ? 'disabled' : ''}`"
  >
    <div class="icon" :class="action.color"><i :class="action.icon"></i></div>
    <div class="btn-label">{{ action.label }}</div>
  </div>
</template>

<script setup>
const props = defineProps(["items"]);
// Create a local reactive copy of the items
const localItems = ref([...props.items]);

// Watch for changes in props to update localItems
watch(
  () => props.items,
  (newItems) => {
    localItems.value = [...newItems];
  }
);

const actions = computed(() => {
  // Compute the actions based on localItems
  return localItems.value.map((e) => {
    if (e.icon.toLowerCase() == "add") {
      e.icon = "ri-add-circle-line";
      e.color = "add";
    }
    if (e.icon.toLowerCase() == "view") {
      e.icon = "ri-eye-line";
      e.color = "view";
    }
    if (e.icon.toLowerCase() == "edit") {
      e.icon = "ri-pencil-line";
      e.color = "edit";
    }
    if (e.icon.toLowerCase() == "delete") {
      e.icon = "ri-delete-bin-3-line";
      e.color = "delete";
    }
    if (e.icon.toLowerCase() == "approve") {
      e.icon = "ri-checkbox-circle-line";
      e.color = "approve";
    }
    if (e.icon.toLowerCase() == "setting") {
      e.icon = "ri-settings-4-line";
      e.color = "setting";
    }
    if (e.icon.toLowerCase() == "print") {
      e.icon = "ri-printer-line";
      e.color = "print";
    }
    if (e.icon.toLowerCase() == "more") {
      e.icon = "ri-more-2-fill";
      e.color = "more";
    }
    if (e.icon.toLowerCase() == "release") {
      e.icon = "ri-corner-up-right-line";
      e.color = "release";
    }
    if (e.icon.toLowerCase() == "upload") {
      e.icon = "ri-upload-cloud-line";
      e.color = "upload";
    }
    return e;
  });
});

const emit = defineEmits(["actionClick"]);
function click(e) {
  emit("actionClick", e);
}
</script>

<style lang="scss">
.item-action {
  height: 32px;
  padding: 0px 10px;
  display: flex;
  align-items: center;
  border-radius: 8px;
  transition: 0.15s ease-in-out;
  cursor: pointer;
  user-select: none;

  &.disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  &:hover {
    background: var(--bg-content);
  }

  .icon {
    width: 22px;
    font-size: 15px;
    line-height: 15px;

    &.add,
    &.view,
    &.upload {
      color: var(--ocs-c-nenoBlue);
    }

    &.edit {
      color: var(--ocs-c-capture);
    }

    &.delete {
      color: var(--ocs-c-red);
    }

    &.approve {
      color: var(--ocs-c-green);
    }

    &.setting {
      color: var(--ocs-c-purple);
    }

    &.print {
      color: var(--ocs-c-orange);
    }

    &.more {
      color: var(--ocs-c-gray);
    }

    &.release {
      color: var(--ocs-c-capture);
    }

    &.employee {
      color: #659277 !important;
    }

    &.clone {
      color: #7c72ff;
    }

    &.change-en {
      color: #4395f1;
    }
  }

  .btn-label {
    font-size: 14px;
    font-family: var(--font-400);
    line-height: 14px;
    color: var(--color-w-b-2);
    white-space: nowrap;
  }
}
</style>
