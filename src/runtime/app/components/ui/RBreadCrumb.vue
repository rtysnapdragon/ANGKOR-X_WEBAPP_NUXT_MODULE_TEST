<template>
  <nav class="flex items-center gap-1 text-sm">
    <template v-for="(item, index) in items" :key="index">
      <div v-if="index > 0" class="color-sub-text px-1 text-[12px]">
        <i class="ri-arrow-right-s-line"></i>
      </div>

      <button class="truncate max-w-[160px] text-left whitespace-nowrap overflow-hidden text-ellipsis text-[12px]"
        :class="[
          index === items.length - 1
            ? 'color-primary font-medium'
            : item.to 
              ? 'color-sub-text cursor-pointer crumb-link'  // has route
              : 'color-sub-text cursor-default',                // no route: no hover
        ]" :disabled="index === items.length - 1 || !item.to" @click="handleClick(item)">
        <span v-html="item?.label"></span>
      </button>
    </template>
  </nav>
</template>

<script setup>
const props = defineProps({
  items: {
    type: Array,
    required: true,
  },
});

const emit = defineEmits(["click"]);

function handleClick(item) {
  emit("click", item);
}
</script>

<style lang="scss" scoped>
.crumb-link {
  cursor: pointer;
  transition: color 0.15s;

  &:hover {
    color: var(--ui-primary, var(--color-primary, currentColor)) !important;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
}
</style>