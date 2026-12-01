<template>
  <div v-if="items.length" class="audit-user">
    <RProfileInfo v-for="i in items" :key="i.key" v-bind="i.props" />
  </div>
  <span v-else class="audit-user__empty">—</span>
</template>

<script setup>
const router = useRouter()
const props = defineProps({
  /** Row object: reads {Created|Updated}By, ...ByAvatar, ...ByGender, ...At */
  data: { type: Object, default: () => ({}) },
  /** 'auto' = show every side present | 'created' | 'updated' */
  type: { type: String, default: 'auto', validator: v => ['auto', 'created', 'updated'].includes(v) },
  isClick: { type: Boolean, default: true },
})
const emit = defineEmits(['click'])
const _build = (p) => { // No CreatedBy and UpdatedBy => no show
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

/*
Update build() so it creates an audit item whenever either the user or timestamp exists. 
This allows CreatedAt and UpdatedAt to display even when CreatedBy and UpdatedBy are missing.
*/
const build = (p) => {
  const d = props.data
  const user = d?.[`${p}By`]
  const at = d?.[`${p}At`]
  const queryData = queryParams('user',{
    ReferenceId: d.CreatedById ?? null,
    Username: d.CreatedBy ?? null,
    ReferenceCode: d.CreatedByCode ?? null,
  })
  if (!user && !at) return null
  return {
    key: p,
    props: {
      src: d[`${p}ByAvatar`] || undefined,
      gender: d[`${p}ByGender`] || undefined,
      title: user ? `@${user}` : '',
      subTitle: at ? formatDateDiff(at, 'datetimeLong') : '',
      isClick: props.isClick && !!user,
      // onTitleClick: () => {
        //   if (props.isClick && user) emit('click', user)
        // },
      onTitleClick: () => {
        if (props.isClick && user) {
          router.push(localePath(`/user_and_privilege/user_management/info${queryData}`))
        }
      },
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
<AuditUser :data="row" :is-click="true" />
<AuditUser :data="row" :is-click="false" />
-->
