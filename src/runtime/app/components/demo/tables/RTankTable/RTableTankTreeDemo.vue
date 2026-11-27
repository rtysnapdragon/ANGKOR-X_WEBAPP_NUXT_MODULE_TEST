<script setup>
/* ===================================================================
 * RTableTankTree usage — 1) local data, 2) API data
 * Both use RCheckbox for selection. Row shape: { Id, ParentId, ... }
 * ParentId = 0 / null  →  root row
 * =================================================================== */

/* ---------- shared: columns ---------- */
const columns = [
  { title: 'Select', data: null, render: '#select', className: 'min-width' },
  { title: 'Name', data: 'EnglishName' },               // plain text (no slot)
  { title: 'Khmer', data: 'KhmerName' },
  { title: 'Status', data: 'Active', render: '#status' }, // cellData = item.Active
]

/* ---------- shared: selection with cascade + indeterminate ---------- */
function useTreeSelection(rowsRef) {
  const selected = ref(new Set())

  const childrenOf = (id) => rowsRef.value.filter((r) => r.ParentId === id)
  const descendants = (id) => childrenOf(id).flatMap((c) => [c.Id, ...descendants(c.Id)])

  function stateOf(id) {
    const kids = descendants(id)
    if (!kids.length) return selected.value.has(id)
    const n = kids.filter((k) => selected.value.has(k)).length
    return n === 0 ? false : n === kids.length ? true : 'indeterminate'
  }

  function toggle(id, on) {
    const next = new Set(selected.value)
    for (const k of [id, ...descendants(id)]) on ? next.add(k) : next.delete(k)
    selected.value = next
  }

  return { selected, stateOf, toggle }
}

/* ===================================================================
 * 1) LOCAL DATA
 * =================================================================== */
const localRows = ref([
  { Id: 1, ParentId: 0, EnglishName: 'Heritage',   KhmerName: 'បេតិកភណ្ឌ',   Active: true,  OrderNumber: 1 },
  { Id: 2, ParentId: 1, EnglishName: 'Temples',    KhmerName: 'ប្រាសាទ',      Active: true,  OrderNumber: 2 },
  { Id: 3, ParentId: 1, EnglishName: 'Textiles',   KhmerName: 'សម្លៀកបំពាក់', Active: false, OrderNumber: 3 },
  { Id: 4, ParentId: 2, EnglishName: 'Angkor Wat', KhmerName: 'អង្គរវត្ត',    Active: true,  OrderNumber: 4 },
  { Id: 5, ParentId: 0, EnglishName: 'Language',   KhmerName: 'ភាសា',         Active: true,  OrderNumber: 5 },
])

const localTree = ref(null)
const localSel = useTreeSelection(localRows)

// Push a new array (not in-place mutation) so the table's `localData` watcher fires
function addLocal() {
  const Id = Math.max(...localRows.value.map((r) => r.Id)) + 1
  localRows.value = [
    ...localRows.value,
    { Id, ParentId: 5, EnglishName: `Item ${Id}`, KhmerName: '', Active: true, OrderNumber: Id },
  ]
}

/* ===================================================================
 * 2) API DATA
 * =================================================================== */
const apiFilter = reactive({ Status: 1 })        // changing this refetches automatically
const apiTree = ref(null)
const apiLoading = ref(false)
const apiRows = ref([])                           // mirror of fetched rows, for selection logic

const apiConfig = computed(() => ({
  url: '/categories/tree',
  method: 'POST',
  filter: apiFilter,       // sent as `data`; `Search` is injected by the table
  where: 'Data',           // optional: data.value['Data']; omit if the array is the response itself
}))

// Fired with the raw result (before `.data` unwrapping)
function onMapData(result) {
  apiRows.value = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : []
}

const apiSel = useTreeSelection(apiRows)

/* ---------- shared handlers ---------- */
const onRowClick = (e, rowData, tr) => console.log('row', rowData.Id)
const onColClick = (e, rowData, tr, title) => console.log('col', title, rowData.Id)
</script>

<template>
  <div class="flex flex-col gap-8">
    <!-- ============ 1) LOCAL ============ -->
    <section>
      <RTableTankTree
        ref="localTree"
        pk="Id"
        parent-id="ParentId"
        :columns="columns"
        :local-data="localRows"
        :key-search="['EnglishName', 'KhmerName']"
        :options="{ searching: true, info: true, isScroll: false, scrollY: 360 }"
        @fn-row-on-click="onRowClick"
        @fn-column-on-click="onColClick"
      >
        <template #headerRight>
          <RBtn type="cancel" size="s" label="Expand" @click="localTree?.expandAll()" />
          <RBtn type="cancel" size="s" label="Collapse" @click="localTree?.collapseAll()" />
          <RBtn type="save" size="s" label="Add" @click="addLocal" />
        </template>

        <template #select="{ rowData }">
          <RCheckbox
            size="sm"
            :model-value="localSel.stateOf(rowData.Id)"
            @update:model-value="(on) => localSel.toggle(rowData.Id, on === true)"
          />
        </template>

        <template #status="{ cellData }">
          <span :class="cellData ? 'text-green-600' : 'text-red-500'">{{ cellData ? 'Active' : 'Inactive' }}</span>
        </template>

        <!-- Auto-appended "Action" column when this slot exists -->
        <template #actions="{ rowData }">
          <RBtn type="edit" size="s" @click="console.log('edit', rowData.Id)" />
        </template>
      </RTableTankTree>
    </section>

    <!-- ============ 2) API ============ -->
    <section>
      <RTableTankTree
        ref="apiTree"
        v-model:loading="apiLoading"
        pk="Id"
        parent-id="ParentId"
        :columns="columns"
        :api="apiConfig"
        :key-search="['EnglishName', 'KhmerName']"
        :options="{ searching: true, reload: true, info: true }"
        @map-data="onMapData"
        @fn-row-on-click="onRowClick"
      >
        <template #headerRight>
          <!-- RCheckbox is boolean-based: map it onto the numeric filter. Filter change refetches by itself. -->
          <RCheckbox
            label="Active only"
            :model-value="apiFilter.Status === 1"
            @update:model-value="(on) => (apiFilter.Status = on ? 1 : 0)"
          />
        </template>

        <template #select="{ rowData }">
          <RCheckbox
            size="sm"
            :model-value="apiSel.stateOf(rowData.Id)"
            @update:model-value="(on) => apiSel.toggle(rowData.Id, on === true)"
          />
        </template>

        <template #status="{ cellData }">
          <span>{{ cellData ? 'Active' : 'Inactive' }}</span>
        </template>
      </RTableTankTree>
    </section>
  </div>
</template>