<script setup lang="ts">
import type { AlertProps } from '@nuxt/ui'

/**
 * RMessageAlert — project-wide wrapper around NuxtUI `UAlert`.
 *
 * Rule: pages/components never use `<UAlert>` directly — always `<RMessageAlert>`.
 * All UAlert props (title, description, icon, color, variant, actions, …), all
 * attributes (class, style) and all slots (#actions, #title, #description,
 * #icon, #close, default) pass through unchanged, so a plain tag swap is safe.
 */
defineOptions({ inheritAttrs: false })

defineProps<AlertProps>()
</script>

<template>
  <UAlert v-bind="{ ...$props, ...$attrs }">
    <template v-for="(_, name) in $slots" :key="name" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </UAlert>
</template>
