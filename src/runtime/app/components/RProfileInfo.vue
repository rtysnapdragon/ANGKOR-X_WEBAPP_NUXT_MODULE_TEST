<template>
  <div class="r-profile-info">
    <!-- v-if="isNotEmpty(src)" -->
    <RAvatar
      :size="size"
      :round="round"
      :border="border"
      :borderColor="gender"
      :errorType="errorType"
      :src="src"
    />
    <!-- <span v-else></span> -->
    <RViewInfo :title="title" :subTitle="subTitle" :size="size">
      <template v-if="$slots.title" #title>
        <slot name="title"></slot>
      </template>
      <template v-else #title>
        <span
          :class="{ 'is-clickable': isClick }"
          @click="isClick && emit('titleClick')"
        >
          {{ title }}
        </span>
      </template>
      <template v-if="$slots.subTitle" #subTitle>
        <slot name="subTitle"></slot>
      </template>
    </RViewInfo>
  </div>
</template>

<script setup>
import { computed } from "vue";
import RViewInfo from './RViewInfo.vue'
import RAvatar from './RAvatar.vue'
const props = defineProps([
  "src",
  "gender",
  "title",
  "subTitle",
  "size",
  "round",
  "border",
  "errorType",
  "isClick"
]);
const emit = defineEmits(['titleClick'])
const title = computed(() => normalize(props.title));
const subTitle = computed(() => normalize(props.subTitle));
const src = computed(() => props.src);
const gender = computed(() => props.gender?.toLowerCase());
const size = computed(() => props.size ?? "s");
const round = computed(() => props.round ?? "l");
const border = computed(() => props.border ?? "m");
const errorType = computed(() => props.errorType ?? "user");
const isClick = computed(() => props.isClick || false);
const normalize = (value) => {
  if (
    value == null ||
    value === 'null' ||
    value === 'undefined'
  ) {
    return '';
  }
  return value;
};

function handleTitleClick(event) {
  if (!props.isClick || !title.value) return
  emit('titleClick', event)
}
</script>

<style scoped>
.r-profile-info {
  display: flex;
  gap: 8px;
  align-items: center;
}

.is-clickable {
  cursor: pointer;

  &:hover {
    color: var(--color-primary);
    text-decoration: underline;
  }
}
</style>
