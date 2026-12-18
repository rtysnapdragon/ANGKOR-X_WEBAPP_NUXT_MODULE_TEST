<script setup>
/* Demo page: compact employee tree grid with a column menu, built with RTableTankTree (local data only).
 * Some branches start collapsed, as in the design. Needs the recursive RRowTreeTable + the latest RTableTankTree. */

/* ───────────── data ───────────── */
// n(first, last, position, ext, children = [], closed = false)
const n = (first, last, position, ext, children = [], closed = false) => ({ first, last, position, ext, children, closed })

const TREE = [
  n("Daryl", "Sweeney", "CEO", 8253, [
    n("Guy", "Wooten", "Chief Technical Officer", 1155, [
      n("Buffy", "Weber", "VP, Engineering", 8933, [
        n("Orson", "Pate", "Engineering Manager", 5412),
        n("Ila", "Mack", "Software Developer", 3377),
      ], true),
      n("Skyler", "Cleveland", "VP, Engineering", 9655, [
        n("Karleigh", "Garza", "Team Lead", 4044, [
          n("Elmo", "Tyson", "Software Developer", 6950),
          n("Stacey", "Lynn", "QA Engineer", 8396, [n("Meredith", "Parrish", "Junior QA Engineer", 7675)]),
          n("Cassady", "Whitley", "Software Developer", 780),
          n("Haviva", "Campbell", "Support Officer", 2808),
          n("Cameron", "Ayers", "Support Officer", 2893),
          n("Martha", "Sargent", "Senior Software Developer", 5099),
          n("Darrel", "Kinney", "Graphic Designer", 4779),
        ]),
        n("Kuame", "Frye", "Software Architect", 2730, [
          n("Ulric", "Dale", "Software Developer", 1290),
          n("Rina", "Keller", "QA Engineer", 6021),
        ], true),
        n("Sierra", "Beasley", "Team Lead", 3324, [
          n("Hedda", "Moss", "Support Officer", 4410),
          n("Garth", "Lowe", "Software Developer", 7788),
        ], true),
      ]),
    ]),
    n("Priscilla", "Frank", "Chief Product Officer", 4183, [
      n("Dara", "Finch", "Product Manager", 2951),
      n("Emery", "Boyd", "Product Designer", 3606),
    ], true),
    n("Anika", "Vega", "Chief Process Officer", 6353, [
      n("Vernon", "Ballard", "Director Facilities", 9242, [
        n("Ali", "Guy", "Operations Manager", 2225, [
          n("Bruce", "Reilly", "Head of Security", 4815, [n("Gale", "Hurst", "Security Officer", 5530)], true),
          n("Maryam", "Rios", "Team Lead, Personal Assistants", 531, [
            n("Kito", "Lamb", "Personal Assistant", 8842),
            n("Odessa", "Vale", "Personal Assistant", 1604),
          ], true),
        ]),
      ]),
    ]),
    n("Nevada", "Hart", "Chief Financial Officer", 6649, [
      n("Quinlan", "Howe", "Senior Director, Finance", 8722, [
        n("Zachery", "Shelton", "Corporate Finance Controller", 4527),
      ]),
    ]),
  ]),
]

// flat list, parents before children; `open` = has children and starts expanded
const EMP = []
;(function walk(list, parentId) {
  for (const e of list) {
    const id = EMP.length + 1
    EMP.push({ id, parentId, first: e.first, last: e.last, position: e.position, ext: String(e.ext), open: e.children.length > 0 && !e.closed })
    walk(e.children, id)
  }
})(TREE, null)

/* ───────────── columns ───────────── */
const COLS = [
  { key: "first", title: "First Name", field: "First" },
  { key: "last", title: "Last Name", field: "Last" },
  { key: "position", title: "Position", field: "Position" },
  { key: "ext", title: "Ext", field: "Ext" },
]
const columns = COLS.map((c) => ({ title: c.title, data: c.field }))
const treeOptions = { searching: false, reload: false, paging: false, info: false, isScroll: false, scrollY: null }

/* ───────────── sorting (siblings only, keeps the tree intact) ───────────── */
const sort = reactive({ key: "", dir: "" })
const setSort = (key, dir) => { sort.key = dir ? key : ""; sort.dir = dir; openMenu.value = null }

const rows = computed(() => {
  const kids = new Map()
  for (const e of EMP) {
    const k = kids.get(e.parentId) ?? []
    k.push(e)
    kids.set(e.parentId, k)
  }
  const { key, dir } = sort
  const cmp = (a, b) => String(a[key]).localeCompare(String(b[key]), undefined, { numeric: true, sensitivity: "base" })
  const out = []
  const walk = (list = []) => {
    const sorted = key && dir ? [...list].sort((a, b) => (dir === "asc" ? cmp(a, b) : cmp(b, a))) : list
    for (const e of sorted) {
      out.push({ Id: e.id, ParentId: e.parentId ?? 0, First: e.first, Last: e.last, Position: e.position, Ext: e.ext })
      walk(kids.get(e.id))
    }
  }
  walk(kids.get(null))
  return out
})

/* ───────────── initial expansion (the table has no "initially collapsed" option) ───────────── */
const rootEl = ref(null)
const treeRef = ref(null)
const OPEN_IDS = EMP.filter((e) => e.open).map((e) => e.id) // parents come before children

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()))
async function waitFor(fn, tries = 60) {
  for (let i = 0; i < tries; i++) {
    const v = fn()
    if (v) return v
    await nextFrame()
  }
  return null
}

async function applyInitialExpansion() {
  await nextTick()
  if (!(await waitFor(() => rootEl.value?.querySelector("[data-tt-id]")))) return
  treeRef.value?.collapseAll()
  await nextFrame()
  for (const id of OPEN_IDS) {
    const a = await waitFor(() => rootEl.value?.querySelector(`[data-tt-id="${id}"] .indenter a`), 20)
    if (a?.title === "Expand") a.click()
    await nextFrame()
  }
}

// the table is remounted on every sort change (fresh state), so the layout is re-applied
const tableKey = computed(() => `${sort.key}|${sort.dir}`)
onMounted(applyInitialExpansion)
watch(tableKey, () => nextTick(applyInitialExpansion))

/* ───────────── column menu ───────────── */
const openMenu = ref(null)
const closeMenu = () => (openMenu.value = null)
onMounted(() => document.addEventListener("click", closeMenu))
onBeforeUnmount(() => document.removeEventListener("click", closeMenu))
</script>

<template>
  <div ref="rootEl" class="tg">
    <div class="tg-card">
      <!-- Header bar: same column widths as the table below -->
      <div class="tg-head" role="row">
        <div v-for="c in COLS" :key="c.key" class="tg-hcell" role="columnheader" @click.stop>
          <button type="button" class="tg-title" @click="setSort(c.key, sort.key === c.key && sort.dir === 'asc' ? 'desc' : 'asc')">
            {{ c.title }}
            <i v-if="sort.key === c.key" :class="sort.dir === 'asc' ? 'ri-arrow-up-line' : 'ri-arrow-down-line'" />
          </button>

          <button type="button" class="tg-kebab" :class="{ on: openMenu === c.key }" :aria-label="`${c.title} menu`"
            @click="openMenu = openMenu === c.key ? null : c.key">
            <i class="ri-more-2-fill" />
          </button>

          <ul v-if="openMenu === c.key" class="tg-menu" role="menu">
            <li role="menuitem" :class="{ on: sort.key === c.key && sort.dir === 'asc' }" @click="setSort(c.key, 'asc')">
              <i class="ri-sort-asc" /> Sort Ascending
            </li>
            <li role="menuitem" :class="{ on: sort.key === c.key && sort.dir === 'desc' }" @click="setSort(c.key, 'desc')">
              <i class="ri-sort-desc" /> Sort Descending
            </li>
            <li v-if="sort.key === c.key" role="menuitem" @click="setSort(c.key, '')">
              <i class="ri-close-line" /> Clear Sort
            </li>
          </ul>
        </div>
      </div>

      <RTableTankTree
        ref="treeRef"
        :key="tableKey"
        class="tg-tree"
        pk="Id"
        parent-id="ParentId"
        :options="treeOptions"
        :columns="columns"
        :local-data="rows"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.tg {
  --tg-line: var(--c-border, rgba(127, 127, 127, 0.22));
  --tg-muted: var(--c-muted, #6b7280);
  --tg-cols: 250px repeat(3, minmax(0, 1fr));
  padding: 24px;
}

.tg-card {
  overflow: hidden;
  border: 1px solid var(--tg-line);
  border-radius: 12px;
  background: var(--bg-content, #fff);
}

/* header bar */
.tg-head {
  display: grid;
  grid-template-columns: var(--tg-cols);
  overflow: visible;
  background: color-mix(in srgb, var(--tg-muted) 6%, transparent);
  border-bottom: 1px solid var(--tg-line);
  padding-inline-end: 15px;           // same width as the body's scrollbar (scrollbar-gutter below)
}

.tg-hcell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 46px;
  padding-inline: 10px 12px;
}

.tg-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  background: none;
  border: 0;
  cursor: pointer;
  i { font-size: 0.9375rem; }
}

.tg-kebab {
  display: inline-flex;
  padding: 4px;
  font-size: 1rem;
  color: var(--tg-muted);
  background: none;
  border: 0;
  border-radius: 4px;
  cursor: pointer;
  &:hover, &.on { background: color-mix(in srgb, var(--tg-muted) 16%, transparent); }
}

.tg-menu {
  position: absolute;
  top: calc(100% - 4px);
  inset-inline-end: 8px;
  z-index: 20;
  min-width: 190px;
  margin: 0;
  padding: 6px;
  list-style: none;
  background: var(--bg-content, #fff);
  border: 1px solid var(--tg-line);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    font-size: 0.8125rem;
    border-radius: 6px;
    cursor: pointer;
    &:hover { background: color-mix(in srgb, var(--tg-muted) 12%, transparent); }
    &.on { font-weight: 700; }
    i { font-size: 1rem; color: var(--tg-muted); }
  }
}

/* RTableTankTree skin (the root element receives .tg-tree) */
.tg-tree {
  :deep([class~="mb-2.5"]) { display: none; }          // table's own (empty) header bar
  :deep(thead) { display: none; }                      // the header bar above replaces it
  :deep(.overflow-x-auto) {
    max-height: 560px;
    padding: 0;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-gutter: stable;
    border-radius: 0;
    background: transparent;
  }

  :deep(table.tree-table) { width: 100%; table-layout: fixed; border-collapse: collapse; }
  :deep(table.tree-table td) {
    height: 47px;
    padding: 0 12px 0 10px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.875rem;
    border-bottom: 1px solid var(--tg-line);
  }

  :deep(td:nth-child(1)) { width: 250px; }             // same as the header's first column
  :deep(tbody tr:last-child > td) { border-bottom: 0; }
  :deep(tbody tr:hover) { background: transparent; }
  :deep(tbody tr:hover > td) { background: color-mix(in srgb, var(--tg-muted) 10%, transparent); }
}
</style>
