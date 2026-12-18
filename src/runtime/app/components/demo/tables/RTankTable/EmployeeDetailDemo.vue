<script setup>
/* Demo page: master-detail grid built with RTableTankTree (local data only).
 * Tree: employee (depth 0) → "head" row + dessert rows (depth 1).
 * Needs the recursive RRowTreeTable + the latest RTableTankTree. */

/* ───────────── data ───────────── */
const HEADS = ["Dessert", "Commits", "Tasks", "Projects", "Hours", "Wins", "Score", "Tasks"]

// [name, commits, tasks, projects, hours, wins, score, tasks2]
const DESSERTS = [
  ["Bitka Coctail", 112.1, 24, 24, 24000, 9.0, 34.7, 49],
  ["Girl Scout Cookies", 2.1, 37, 9, 8000, 112.1, 2.1, 24],
  ["Nougat", 34.7, 9, 49, 6000, 34.7, 112.1, 9],
  ["Marshmallow", 2.4, 49, 118, 4000, 2.4, 2.4, 37],
  ["Lollipop", 13.8, 32, 4, 2000, 13.8, 3.7, 4],
  ["Frozen Spaghetti", 3.7, 4, 1, 1000, 3.7, 13.8, 1],
  ["Ice Cream", 6.8, 1, 32, 500, 6.8, 6.8, 32],
]

const STATUS = {
  project: { label: "On project", color: "#2563eb" },
  available: { label: "Available", color: "#16a34a" },
  leave: { label: "On leave", color: "#d97706" },
}

const EMPLOYEES = [
  { name: "Anna Cruickshank", email: "manna@mail.com", date: "2020-03-18", rating: 4.0, status: "project", code: "ARB-2560", dept: "Marketing", loc: "New York, NY", pct: 100, num: 32127 },
  { name: "Providenci Alten", email: "Alten@address.com", date: "2020-02-14", rating: 3.5, status: "available", code: "ARB-8947", dept: "Sales", loc: "Chicago, IL", pct: 98, num: 15384 },
  { name: "Fred Oberbrunner", email: "fred@mail.com", date: "2002-05-20", rating: 5.0, status: "available", code: "XYZ-0024", dept: "Design", loc: "New York, NY", pct: 91, num: 19862 },
  { name: "Marta Kuhic", email: "marta@mail.com", date: "2018-11-03", rating: 4.5, status: "project", code: "ARB-1180", dept: "Engineering", loc: "Austin, TX", pct: 76, num: 8420 },
  { name: "Dorian Lang", email: "dorian@mail.com", date: "2021-07-29", rating: 2.5, status: "leave", code: "XYZ-5531", dept: "Support", loc: "Denver, CO", pct: 64, num: 5210 },
  { name: "Neha Singh", email: "neha@mail.com", date: "2019-01-12", rating: 4.0, status: "available", code: "ARB-7002", dept: "Finance", loc: "Seattle, WA", pct: 100, num: 27315 },
].map((e, i) => ({
  ...e,
  id: `e${i + 1}`,
  initials: e.name.split(" ").map((w) => w[0]).join(""),
  color: ["#2563eb", "#db2777", "#059669", "#d97706", "#7c3aed", "#0891b2"][i % 6],
  // each employee gets a slightly different copy of the dessert table, sorted by Hours (desc)
  items: DESSERTS.map((d) => [d[0], d[1], Math.round(d[2] * (1 + i * 0.1)), d[3], Math.round(d[4] * (1 + i * 0.25)), d[5], d[6], d[7]])
    .sort((a, b) => b[4] - a[4]),
}))

/* ───────────── formatting ───────────── */
const dtf = (opts) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts })
const dateLabel = (iso) => dtf({ month: "long", day: "numeric", year: "numeric" }).format(new Date(`${iso}T00:00:00Z`))
const dayLabel = (iso) => dtf({ weekday: "long" }).format(new Date(`${iso}T00:00:00Z`))
const fmt = (v) => (typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: 1 }) : v)

const stars = (r) => [1, 2, 3, 4, 5].map((n) => (r >= n ? "ri-star-fill" : r >= n - 0.5 ? "ri-star-half-fill" : "ri-star-line"))

/* ───────────── table wiring ───────────── */
const rows = EMPLOYEES.flatMap((e) => [
  { Id: e.id, ParentId: 0, Type: "order", ...e },
  { Id: `${e.id}-h`, ParentId: e.id, Type: "head", D: HEADS },
  ...e.items.map((it, i) => ({ Id: `${e.id}-${i}`, ParentId: e.id, Type: "item", D: it.map(fmt) })),
])

// col 0 = chevron (the table draws the expand arrow in the first column)
// cols 1..8 = employee fields; the same cells show the dessert columns in detail rows
const COLS = [
  { key: "expand", title: "" },
  { key: "name", title: "Name" },
  { key: "date", title: "Date" },
  { key: "rating", title: "Rating" },
  { key: "status", title: "Status" },
  { key: "code", title: "ID" },
  { key: "dept", title: "Department" },
  { key: "loc", title: "Location" },
  { key: "pct", title: "Completion" },
  { key: "num", title: "Total" },
]
const columns = COLS.map((c, i) => ({
  title: c.title,
  data: null,
  render: `#c-${c.key}`,
  className: i === 0 ? "min-width" : "",
}))

const treeOptions = { searching: false, reload: false, paging: false, info: false, isScroll: false, scrollY: null }

/* start with only the 2nd employee open, as in the design */
const treeRef = ref(null)
onMounted(() => {
  setTimeout(() => {
    treeRef.value?.collapseAll()
    nextTick(() => document.querySelector('[data-tt-id="e2"] .indenter a')?.click())
  }, 400)
})
</script>

<template>
  <div class="dm">
    <div class="dm-card">
      <RTableTankTree
        ref="treeRef"
        class="dm-tree"
        pk="Id"
        parent-id="ParentId"
        :options="treeOptions"
        :columns="columns"
        :local-data="rows"
      >
        <template v-for="(c, i) in COLS" :key="c.key" #[`c-${c.key}`]="{ rowData }">
          <!-- ───── employee row ───── -->
          <template v-if="rowData.Type === 'order'">
            <template v-if="c.key === 'name'">
              <span class="dm-person">
                <span class="dm-avatar" :style="{ background: rowData.color }">{{ rowData.initials }}</span>
                <span class="dm-two">
                  <b>{{ rowData.name }}</b>
                  <small>{{ rowData.email }}</small>
                </span>
              </span>
            </template>

            <span v-else-if="c.key === 'date'" class="dm-two">
              <b>{{ dateLabel(rowData.date) }}</b>
              <small>{{ dayLabel(rowData.date) }}</small>
            </span>

            <span v-else-if="c.key === 'rating'" class="dm-rating">
              <b>{{ rowData.rating.toFixed(1) }}</b>
              <i v-for="(cls, n) in stars(rowData.rating)" :key="n" :class="cls" />
            </span>

            <span v-else-if="c.key === 'status'" class="dm-status" :style="{ color: STATUS[rowData.status].color }">
              <i class="dm-dot" :style="{ background: STATUS[rowData.status].color }" />
              {{ STATUS[rowData.status].label }}
            </span>

            <span v-else-if="c.key === 'code'">{{ rowData.code }}</span>
            <span v-else-if="c.key === 'dept'">{{ rowData.dept }}</span>
            <span v-else-if="c.key === 'loc'">{{ rowData.loc }}</span>

            <span v-else-if="c.key === 'pct'" class="dm-pct" :class="{ 'is-full': rowData.pct === 100 }">
              {{ rowData.pct }}{{ rowData.pct === 100 ? " %" : "%" }}
            </span>

            <span v-else-if="c.key === 'num'">{{ fmt(rowData.num) }}</span>
          </template>

          <!-- ───── detail: sub-header + dessert rows (columns 1..8) ───── -->
          <template v-else-if="i >= 1 && i <= 8">
            <span v-if="rowData.Type === 'head'" class="dm-th" :class="{ 'is-num': i > 1, 'is-sorted': i === 5 }">
              <i v-if="i === 5" class="ri-filter-3-fill" aria-hidden="true" />{{ rowData.D[i - 1] }}
            </span>
            <span v-else class="dm-td" :class="{ 'is-num': i > 1 }">{{ rowData.D[i - 1] }}</span>
          </template>
        </template>
      </RTableTankTree>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.dm {
  --dm-accent: var(--c-accent, #1d4ed8);
  --dm-line: var(--c-border, rgba(127, 127, 127, 0.22));
  --dm-muted: var(--c-muted, #6b7280);
  --dm-open: var(--bg-content)   // expanded employee row
  --dm-detail: #fffbea;    // detail block
  padding: 24px;
}

.dm-card {
  overflow: hidden;
  border: 1px solid var(--dm-line);
  border-radius: 10px;
  background: var(--bg-content, #fff);
}

/* cells (rendered through slots) */
.dm-person { display: inline-flex; align-items: center; gap: 10px; }

.dm-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #fff;
}

.dm-two {
  display: inline-flex;
  flex-direction: column;
  line-height: 1.25;
  b { font-weight: 500; }
  small { font-size: 0.75rem; color: var(--dm-muted); }
}

.dm-rating {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  b { margin-inline-end: 6px; font-weight: 500; }
  i { color: #f5a623; font-size: 0.9375rem; }
  i.ri-star-line { color: var(--dm-muted); }
}

.dm-status { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
.dm-dot { width: 12px; height: 12px; border-radius: 50%; }

.dm-pct {
  position: absolute;          // fills the whole cell, like the green 100 % cell
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-inline: 14px;
  &.is-full { color: #166534; }
}

.dm-th,
.dm-td { display: block; }
.dm-th {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--dm-muted);
  i { margin-inline-end: 6px; font-size: 0.8125rem; color: inherit; }
  &.is-sorted { color: inherit; font-weight: 700; }
}
.dm-td { font-size: 0.875rem; }
.is-num { flex: 1; text-align: end; }

/* RTableTankTree skin (the root element receives .dm-tree) */
.dm-tree {
  :deep([class~="mb-2.5"]) { display: none; }                 // table's own (empty) header bar
  :deep(thead) { display: none; }
  :deep(.overflow-x-auto) { padding: 0; border-radius: 0; background: transparent; }
  :deep(table.tree-table) { border-collapse: separate; border-spacing: 0; }
  :deep(table.tree-table td) { padding: 10px 14px; border-bottom: 1px solid var(--dm-line); }
  :deep(table.tree-table tr:hover) { background: transparent; }

  // employee rows
  :deep(tr[data-tt-depth="0"] > td) { padding-block: 12px; background: var(--bg-content, #fff); }
  :deep(tr[data-tt-depth="0"]:hover > td) { background: var(--bg-content, #fff); }

  // an expanded employee row (the toggle's title flips to "Collapse") is highlighted
  :deep(tr[data-tt-depth="0"]:has(.indenter a[title="Collapse"]) > td) { background: var(--dm-open); }

  // blue chevron button when open
  :deep(div.indenter a[title="Collapse"]) { background: var(--dm-accent); border-radius: 4px; }
  :deep(div.indenter a[title="Collapse"]::before) { color: #fff !important; }

  // detail block
  :deep(tr[data-tt-depth="1"] > td) { padding-block: 12px; background: var(--dm-detail); }
  :deep(tr[data-tt-depth="1"]:hover > td) { background: color-mix(in srgb, var(--dm-accent) 5%, var(--dm-detail)); }

  // the first (chevron) column is narrow; detail rows leave it empty
  :deep(tr[data-tt-depth="1"] > td:first-child) { padding-inline: 0; }
}
</style>
