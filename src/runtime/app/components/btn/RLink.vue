<script setup lang="ts">
import { hasProtocol } from 'ufo'
import type { RouteLocationRaw } from 'vue-router'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  to?: RouteLocationRaw
  /** Link to the page in another locale */
  locale?: string
  /** Skip localization and client-side routing (public files, other apps) */
  external?: boolean
  disabled?: boolean
}>()

const localePath = useLocalePath()

function shouldLocalize(to: RouteLocationRaw): boolean {
  if (props.external) return false
  if (typeof to !== 'string') return 'path' in to || 'name' in to
  // Leave URLs with a protocol, hash-only and query-only links untouched
  return !hasProtocol(to, { acceptRelative: true }) && !/^[#?]/.test(to)
}

const target = computed(() => {
  const { to, locale } = props
  if (!to) return undefined
  if (!shouldLocalize(to)) return to
  return localePath(to, locale as Parameters<typeof localePath>[1])
})
</script>

<template>
  <NuxtLink v-if="target && !disabled" v-bind="$attrs" :to="target" :external="external">
    <slot />
  </NuxtLink>
  <span
    v-else
    :id="($attrs.id as string | undefined)"
    :class="$attrs.class"
    :style="$attrs.style"
    :aria-disabled="disabled || undefined"
  >
    <slot />
  </span>
</template>

<!-- Usage
Internal: path, route name, object
<RLink to="/products">Products</RLink>
<RLink to="products">By route name</RLink>
<RLink :to="{ name: 'products-id', params: { id: 42 }, query: { tab: 'specs' } }">Detail</RLink>

Specific locale (must be configured)
<RLink to="/products" locale="km">ខ្មែរ</RLink>

Hash or query only: not localized
<RLink to="#pricing">Pricing</RLink>
<RLink to="?page=2">Next</RLink>

External and protocols
<RLink to="https://nuxt.com" target="_blank">Nuxt</RLink>
<RLink to="mailto:support@example.com">Email</RLink>
<RLink to="tel:+85500000000">Call</RLink>

File in public/
<RLink to="/files/report.pdf" external download>Report</RLink>

NuxtLink props pass through
<RLink to="/login" replace active-class="is-active" :prefetch="false">Login</RLink>

Not clickable
<RLink to="/billing" disabled>Billing</RLink>
<RLink>Current page</RLink> 
-->