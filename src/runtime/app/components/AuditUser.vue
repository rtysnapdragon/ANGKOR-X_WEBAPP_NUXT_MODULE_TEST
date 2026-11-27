<template>
  <div v-if="items.length" class="audit-user">
    <RProfileInfo v-for="i in items" :key="i.key" v-bind="i.props" />
  </div>
  <span v-else class="audit-user__empty">—</span>
</template>

<script setup>
const props = defineProps({
  /** Row object: reads {Created|Updated}By, ...ByAvatar, ...ByGender, ...At */
  data: { type: Object, default: () => ({}) },
  /** 'auto' = show every side present | 'created' | 'updated' */
  type: { type: String, default: 'auto', validator: v => ['auto', 'created', 'updated'].includes(v) },
})

const build = (p) => {
  const d = props.data
  const user = d?.[`${p}By`]
  if (!user) return null
  const at = d[`${p}At`]
  return {
    key: p,
    props: {
      src: d[`${p}ByAvatar`],
      gender: d[`${p}ByGender`],
      title: `@${user}`,
      subTitle: at ? formatDateDiff(at, "datetimeLong") : '',
    },
  }
}

const items = computed(() =>
  ['Created', 'Updated']
    .filter(p => props.type === 'auto' || props.type === p.toLowerCase())
    .map(build)
    .filter(Boolean)
)
</script>

<style lang="scss">
.audit-user {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;

  &__empty { color: var(--c-muted, #8a7f72); }
}
</style>


<!-- usage
one column showing both sides
<template #Audit="scope">
  <AuditUser :data="rowOf(scope)" />
</template>

<!-- or keep your two columns
<template #CreatedBy="scope"><AuditUser :data="rowOf(scope)" type="created" /></template>
<template #UpdatedBy="scope"><AuditUser :data="rowOf(scope)" type="updated" /></template>
-->
