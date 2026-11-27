<template>
  <div class="rty-wrapper-message" :class="color">
    <i :class="icon"></i>
    <div class="right">
        <div class="title" v-if="title">{{ title }}</div>
        <div class="message" v-html="message"></div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps(['color','icon','title','message']);
const color = computed(()=> props.color) // green , orange , red
const icon = computed(()=> props.icon ?? 'ri-message-3-line')
const title = computed(()=> props.title)
const message = computed(()=> props.message)
</script>

<style lang="scss">
.rty-wrapper-message{
    display: flex;
    grid-gap: 8px;
    padding: 10px 14px 10px 12px;
    background-color: var(--color-w-b-6);   
    border: 1px solid var(--color-w-b-5);
    border-radius: 10px;
    letter-spacing: 0px;

    i{
        font-size: 15px;
        line-height: 15px;
        color:var(--color-w-b-2);
    }
    .right{
        display: flex;
        flex-direction: column;
        justify-content: center;

        .title{
            font-size: 12px;
            line-height: 13px;
            font-family: var(--font-500);
            margin-bottom: 4px;
            color: var(--color-w-b-1);
        }
        .message{
            font-size: 12px;
            line-height: 13px;
            color: var(--color-w-b-2);
        }
    }

    &.green{
        background-color:rgba(46, 214, 93, 0.02);
        border: 1px solid rgba(46, 214, 93, 0.04);
        i{
            color:rgba(46, 214, 93, 1);
        }
    }
    &.orange{
        background-color: rgba(255, 171, 24, 0.03);
        border: 1px solid rgba(255, 171, 24, 0.06);
        i{
            color:rgba(255, 171, 24, 1);
        }
    }
    &.red{
        background-color: rgba(255, 85, 85, 0.02);
        border: 1px solid rgba(255, 85, 85, 0.04);
        i{
            color:rgba(255, 85, 85, 1)
        }
    }
}
</style>