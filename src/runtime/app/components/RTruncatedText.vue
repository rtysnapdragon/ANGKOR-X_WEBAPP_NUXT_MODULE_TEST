
<template>
    <RTooltip :text="text" class="w-full">
        <div class="r-text text line-clamp-1 w-full" :class="props.class">
            {{ text }}
        </div>
    </RTooltip>
</template>

<script setup>
const props = defineProps(['text', 'class']);
const text = computed(() => props.text) 
</script>

<style lang="scss" scoped>
// .r-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>