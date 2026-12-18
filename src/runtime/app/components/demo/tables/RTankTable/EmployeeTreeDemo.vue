<script setup>
/* Demo page: employee org tree (99 rows, paged by 20) built with RTableTankTree (local data only).
 * The page owns filter / sort / paging; the table only renders the current page's tree.
 * Needs the recursive RRowTreeTable + the latest RTableTankTree. */

/* ───────────── data (deterministic, 99 employees) ───────────── */
// [first, last, position, parentIndex]; the first 17 mirror the screenshots
const SEED = [
  ["Daryl", "Sweeney", "CEO", null],
  ["Nevada", "Hart", "Chief Financial Officer", 0],
  ["Quinlan", "Howe", "Senior Director, Finance", 1],
  ["Zachery", "Shelton", "Corporate Finance Controller", 2],
  ["Quinn", "Dean", "Accountant", 3],
  ["Samantha", "Brady", "Accountant", 3],
  ["Tamara", "Green", "Junior Accountant", 5],
  ["Olympia", "Coleman", "Collections Manager", 3],
  ["Breanna", "Goodwin", "Payroll Specialist", 3],
  ["Cullen", "Freeman", "Treasurer Accountant", 3],
  ["Indira", "Lopez", "ERP Team Lead", 2],
  ["Lareina", "Lara", "ERP Solutions Consultant", 10],
  ["Maxwell", "Wise", "Systems Engineer", 10],
  ["Curran", "Travis", "Finance Controller", 2],
  ["Jana", "Serrano", "Financial Planning & Analysis Manager", 2],
  ["Hunter", "Mcbride", "Senior Director, Tax", 2],
  ["Zena", "Sanford", "VP, Finance", 1],
  ["Anika", "Vega", "Chief Process Officer", 0],
]

const FIRST = ["Ava", "Liam", "Noah", "Emma", "Mia", "Lucas", "Ezra", "Nora", "Felix", "Iris", "Hugo", "Luna", "Owen", "Ruby", "Jude", "Cleo", "Arlo", "Maya", "Theo", "Esme", "Silas", "Wren", "Otis", "Pearl", "Remy", "Sage", "Tobias", "Vera", "Milo", "Zoe"]
const LAST = ["Walsh", "Rowe", "Pruitt", "Nolan", "Mckee", "Lyons", "Kane", "Hobbs", "Gill", "Frye", "Eaton", "Dyer", "Cobb", "Blair", "Avery", "Yates", "Vance", "Tate", "Stone", "Rhodes", "Quincy", "Pace", "Oakes", "Neal"]
const POS = [
  ["CEO"],
  ["Chief Operating Officer", "Chief Technology Officer", "Chief Marketing Officer", "Chief Information Officer"],
  ["VP, Operations", "VP, Engineering", "Senior Director, Marketing", "Senior Director, IT", "Head of Sales"],
  ["Engineering Manager", "Operations Manager", "Product Manager", "Marketing Manager", "Support Manager"],
  ["Software Engineer", "Business Analyst", "Account Executive", "QA Engineer", "Designer"],
  ["Junior Analyst", "Associate Engineer", "Support Specialist", "Sales Associate"],
]
const WORDS = ["Arcu", "Dui", "Ante", "Metus", "Felis", "Enim", "Dictum", "Leo", "Nam", "Sed", "Facilisis", "Neque", "Dolor", "Ultricies", "Rhoncus", "Curae"]

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rnd = mulberry32(7)
const int = (min, max) => min + Math.floor(rnd() * (max - min + 1))
const pickOne = (list) => list[int(0, list.length - 1)]

const phone = () => `(${int(100, 999)}) ${int(100, 999)}-${int(1000, 9999)}`
const address = () => {
  const w = pickOne(WORDS)
  return pickOne([
    `P.O. Box ${int(100, 999)}, ${int(1000, 9999)} ${w}. Rd.`,
    `Ap #${int(100, 999)}-${int(1000, 9999)} ${w} St.`,
    `${int(100, 999)}-${int(1000, 9999)} ${w} Street`,
  ])
}

const COLORS = ["#2563eb", "#db2777", "#059669", "#d97706", "#7c3aed", "#0891b2", "#dc2626", "#4f46e5"]

const people = SEED.map(([first, last, position, parent], i) => ({ first, last, position, parent, depth: 0, id: i + 1 }))
people.forEach((p) => { p.depth = p.parent == null ? 0 : people[p.parent].depth + 1 })
while (people.length < 99) {
  // prefer shallow parents so the tree stays wide, never deeper than level 5
  const pool = people.filter((p) => p.depth < 5)
  const parent = pool[Math.floor(rnd() * rnd() * pool.length)]
  const depth = parent.depth + 1
  people.push({
    first: pickOne(FIRST), last: pickOne(LAST), position: pickOne(POS[Math.min(depth, POS.length - 1)]),
    parent: people.indexOf(parent), depth, id: people.length + 1,
  })
}
const EMP = people.map((p) => ({
  id: p.id,
  parentId: p.parent == null ? null : p.parent + 1,
  first: p.first, last: p.last, position: p.position,
  phone: phone(), ext: String(int(1000, 9999)), address: address(),
  initials: p.first[0] + p.last[0],
  color: COLORS[(p.first.length + p.last.length) % COLORS.length],
}))

/* ───────────── columns (header bar and table share these widths) ───────────── */
const COLS = [
  { key: "first", title: "First name", width: "280px" },
  { key: "last", title: "Last name", width: "160px" },
  { key: "position", title: "Position", width: "1fr" },
  { key: "phone", title: "Phone", width: "200px" },
  { key: "ext", title: "Extension", width: "140px" },
  { key: "address", title: "Address", width: "1fr" },
]
const gridCols = COLS.map((c) => c.width).join(" ")

const columns = [
  { title: "First name", data: "First", render: "#first" },
  { title: "Last name", data: "Last" },
  { title: "Position", data: "Position" },
  { title: "Phone", data: "Phone" },
  { title: "Extension", data: "Ext" },
  { title: "Address", data: "Address" },
]
const treeOptions = { searching: false, reload: false, paging: false, info: false, isScroll: false, scrollY: null }

/* ───────────── filter / sort / paging ───────────── */
const filters = reactive({ first: "", last: "", position: "", phone: "", ext: "", address: "" })
const sort = reactive({ key: "position", dir: "asc" }) // asc | desc | "" (none)
const perPage = ref(20)
const page = ref(1)
const openFilter = ref(null)

const hasFilter = (key) => filters[key].trim() !== ""
const toggleSort = (key) => {
  if (sort.key !== key) { sort.key = key; sort.dir = "asc" }
  else if (sort.dir === "asc") sort.dir = "desc"
  else if (sort.dir === "desc") { sort.dir = ""; sort.key = "" }
  else sort.dir = "asc"
}

// every employee that matches, plus all of their ancestors (so a hit stays inside its branch)
const visible = computed(() => {
  const active = COLS.filter((c) => hasFilter(c.key))
  if (!active.length) return EMP
  const byId = new Map(EMP.map((e) => [e.id, e]))
  const keep = new Set()
  for (const e of EMP) {
    if (active.every((c) => String(e[c.key]).toLowerCase().includes(filters[c.key].trim().toLowerCase()))) {
      for (let n = e; n && !keep.has(n.id); n = byId.get(n.parentId)) keep.add(n.id)
    }
  }
  return EMP.filter((e) => keep.has(e.id))
})

// depth-first order, siblings sorted
const flat = computed(() => {
  const kids = new Map()
  for (const e of visible.value) {
    const k = kids.get(e.parentId) ?? []
    k.push(e)
    kids.set(e.parentId, k)
  }
  const { key, dir } = sort
  const cmp = (a, b) => String(a[key]).localeCompare(String(b[key]), undefined, { numeric: true, sensitivity: "base" })
  const out = []
  const walk = (list = []) => {
    const sorted = key && dir ? [...list].sort((a, b) => (dir === "asc" ? cmp(a, b) : cmp(b, a))) : list
    for (const e of sorted) { out.push(e); walk(kids.get(e.id)) }
  }
  // roots = no parent, or parent filtered out (cannot happen: ancestors are kept)
  walk(kids.get(null))
  return out
})

watch([filters, () => sort.key, () => sort.dir, perPage], () => { page.value = 1 }, { deep: true })

const total = computed(() => flat.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / perPage.value)))
const pageList = computed(() => flat.value.slice((page.value - 1) * perPage.value, page.value * perPage.value))
const from = computed(() => (total.value ? (page.value - 1) * perPage.value + 1 : 0))
const to = computed(() => Math.min(page.value * perPage.value, total.value))
const pages = computed(() => {
  const n = totalPages.value
  const start = Math.min(Math.max(1, page.value - 2), Math.max(1, n - 4))
  const end = Math.min(n, start + 4)
  const list = []
  for (let i = start; i <= end; i++) list.push(i)
  if (end < n) list.push("…")
  return list
})
const go = (p) => { if (typeof p === "number") page.value = Math.min(Math.max(1, p), totalPages.value) }

// rows of the page; a node whose parent is on another page is shown as a root
const rows = computed(() => {
  const here = new Set(pageList.value.map((e) => e.id))
  return pageList.value.map((e) => ({
    Id: e.id,
    ParentId: here.has(e.parentId) ? e.parentId : 0,
    First: e.first, Last: e.last, Position: e.position, Phone: e.phone, Ext: e.ext, Address: e.address,
    Initials: e.initials, Color: e.color,
  }))
})

// remount the table whenever its rows change shape (fresh, fully expanded tree)
const tableKey = computed(() => [page.value, perPage.value, sort.key, sort.dir, total.value, JSON.stringify(filters)].join("|"))

/* ───────────── filter popover ───────────── */
const closePop = () => (openFilter.value = null)
onMounted(() => document.addEventListener("click", closePop))
onBeforeUnmount(() => document.removeEventListener("click", closePop))
</script>

<template>
  <div class="dt" :style="{ '--grid': gridCols }">
    <div class="dt-card">
      <!-- Header bar: shares column widths with the table below -->
      <div class="dt-head" role="row">
        <div v-for="c in COLS" :key="c.key" class="dt-hcell" role="columnheader" @click.stop>
          <button type="button" class="dt-title" @click="toggleSort(c.key)">
            {{ c.title }}
            <i v-if="sort.key === c.key && sort.dir" :class="sort.dir === 'asc' ? 'ri-arrow-up-line' : 'ri-arrow-down-line'" />
          </button>

          <button type="button" class="dt-filter" :class="{ on: hasFilter(c.key) || openFilter === c.key }"
            :aria-label="`Filter ${c.title}`" @click="openFilter = openFilter === c.key ? null : c.key">
            <i class="ri-filter-3-line" />
          </button>

          <div v-if="openFilter === c.key" class="dt-pop" @keydown.esc="closePop">
            <input v-model="filters[c.key]" type="search" :placeholder="`Filter ${c.title.toLowerCase()}…`" autofocus>
            <button v-if="hasFilter(c.key)" type="button" @click="filters[c.key] = ''">Clear</button>
          </div>
        </div>
      </div>

      <p v-if="!rows.length" class="dt-empty">No records found</p>
      <RTableTankTree
        v-else
        :key="tableKey"
        class="dt-tree"
        pk="Id"
        parent-id="ParentId"
        :options="treeOptions"
        :columns="columns"
        :local-data="rows"
      >
        <template #first="{ rowData }">
          <span class="dt-person">
            <span class="dt-avatar" :style="{ background: rowData.Color }">{{ rowData.Initials }}</span>
            {{ rowData.First }}
          </span>
        </template>
      </RTableTankTree>

      <!-- Footer -->
      <footer class="dt-foot">
        <div class="dt-pager">
          <button type="button" aria-label="First" :disabled="page === 1" @click="go(1)"><i class="ri-skip-back-mini-line" /></button>
          <button type="button" aria-label="Previous" :disabled="page === 1" @click="go(page - 1)"><i class="ri-arrow-left-s-line" /></button>
          <button v-for="(p, i) in pages" :key="`${p}-${i}`" type="button" class="dt-pg"
            :class="{ 'is-active': p === page }" :disabled="p === '…'" @click="go(p)">{{ p }}</button>
          <button type="button" aria-label="Next" :disabled="page === totalPages" @click="go(page + 1)"><i class="ri-arrow-right-s-line" /></button>
          <button type="button" aria-label="Last" :disabled="page === totalPages" @click="go(totalPages)"><i class="ri-skip-forward-mini-line" /></button>

          <label class="dt-select">
            <select v-model.number="perPage">
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </label>
          <span class="dt-muted">items per page</span>
        </div>
        <span class="dt-muted">{{ from }} - {{ to }} of {{ total }} items</span>
      </footer>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.dt {
  --dt-accent: var(--c-accent, #ff8c42);
  --dt-line: var(--c-border, rgba(127, 127, 127, 0.22));
  --dt-muted: var(--c-muted, #6b7280);
  --dt-zebra: color-mix(in srgb, var(--dt-muted) 8%, transparent);
  padding: 24px;
}

.dt-card {
  overflow: hidden;
  border: 1px solid var(--dt-line);
  border-radius: 8px;
  background: var(--bg-content, #fff);
}

/* header bar: same grid as the table's fixed layout */
.dt-head {
  display: grid;
  grid-template-columns: var(--grid);
  overflow: hidden;
  scrollbar-gutter: stable;            // reserves the same width as the body's scrollbar
  background: color-mix(in srgb, var(--dt-muted) 6%, transparent);
  border-bottom: 1px solid var(--dt-line);
}

.dt-hcell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  height: 40px;
  padding: 0 10px 0 12px;
  border-inline-end: 1px solid var(--dt-line);

  &:last-child { border-inline-end: 0; }
}

.dt-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 0.8125rem;
  background: none;
  border: 0;
  cursor: pointer;
  i { color: var(--dt-accent); font-size: 0.9375rem; }
}

.dt-filter {
  display: inline-flex;
  padding: 4px;
  font-size: 1rem;
  color: var(--dt-muted);
  background: none;
  border: 0;
  border-radius: 4px;
  cursor: pointer;
  &:hover, &.on { color: var(--dt-accent); background: color-mix(in srgb, var(--dt-accent) 10%, transparent); }
}

.dt-pop {
  position: absolute;
  top: calc(100% + 4px);
  inset-inline-end: 6px;
  z-index: 20;
  display: flex;
  gap: 6px;
  width: 240px;
  padding: 10px;
  background: var(--bg-content, #fff);
  border: 1px solid var(--dt-line);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);

  input {
    flex: 1;
    min-width: 0;
    height: 32px;
    padding: 0 10px;
    font-size: 0.8125rem;
    background: transparent;
    border: 1px solid var(--dt-line);
    border-radius: 6px;
    &:focus { outline: 2px solid color-mix(in srgb, var(--dt-accent) 40%, transparent); }
  }

  button {
    padding: 0 10px;
    font-size: 0.75rem;
    color: var(--dt-accent);
    background: none;
    border: 0;
    cursor: pointer;
  }
}

.dt-empty { margin: 0; padding: 48px; text-align: center; font-style: italic; color: var(--dt-muted); }

/* first-column cell (rendered through the slot) */
.dt-person { display: inline-flex; align-items: center; gap: 8px; }

.dt-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #fff;
}

/* footer */
.dt-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border-top: 1px solid var(--dt-line);
}

.dt-muted { font-size: 0.8125rem; color: inherit; }

.dt-pager {
  display: flex;
  align-items: center;
  gap: 4px;

  button {
    min-width: 30px;
    height: 30px;
    font-size: 0.8125rem;
    color: var(--dt-accent);
    background: none;
    border: 0;
    border-radius: 4px;
    cursor: pointer;
    &:disabled { opacity: 0.4; cursor: default; }
    &:hover:not(:disabled) { background: color-mix(in srgb, var(--dt-accent) 10%, transparent); }
  }

  .dt-pg.is-active { background: color-mix(in srgb, var(--dt-accent) 28%, transparent); }
}

.dt-select {
  display: inline-flex;
  align-items: center;
  height: 30px;
  margin-inline: 12px 6px;
  padding: 0 6px;
  border: 1px solid var(--dt-line);
  border-radius: 4px;

  select { background: transparent; border: 0; font: inherit; font-size: 0.8125rem; cursor: pointer; &:focus { outline: none; } }
}

/* RTableTankTree skin (the root element receives .dt-tree) */
.dt-tree {
  :deep([class~="mb-2.5"]) { display: none; }          // table's own (empty) header bar
  :deep(thead) { display: none; }                      // the header bar above replaces it
  :deep(.overflow-x-auto) {
    max-height: 480px;
    padding: 0;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-gutter: stable;
    border-radius: 0;
    background: transparent;
  }

  :deep(table.tree-table) { width: 100%; table-layout: fixed; border-collapse: collapse; }
  :deep(table.tree-table td) {
    height: 48px;
    padding: 0 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    border-bottom: 0;
    border-inline-end: 1px solid transparent;
  }

  // same widths as the header grid (fixed layout reads the first row)
  :deep(td:nth-child(1)) { width: 280px; }
  :deep(td:nth-child(2)) { width: 160px; }
  :deep(td:nth-child(4)) { width: 200px; }
  :deep(td:nth-child(5)) { width: 140px; }

  :deep(tbody tr:nth-child(even) > td) { background: var(--dt-zebra); }
  :deep(tbody tr:hover > td) { background: color-mix(in srgb, var(--dt-muted) 14%, transparent); }
  :deep(tr:hover) { background: transparent; }
}
</style>
