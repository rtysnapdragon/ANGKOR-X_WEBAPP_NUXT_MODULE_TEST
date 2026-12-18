<script setup>
/* Demo page: fulfillment list built with RTableTankTree (local data only).
 * Tree: order (depth 0) → "head" row + item rows (depth 1). Needs the recursive
 * RRowTreeTable + the latest RTableTankTree. */
const toast = useToast()

/* ───────────── demo data ───────────── */
const P = {
  cauliflower: { name: "Cauliflower", icon: "🥦" },
  pumpkin: { name: "Pumpkin", icon: "🎃" },
  carrot: { name: "Carrot", icon: "🥕" },
  tomato: { name: "Tomato", icon: "🍅" },
  corn: { name: "Corn", icon: "🌽" },
}
const line = (p, qty = 8, wh = "StorageMerchant") => ({
  ...P[p], sku: "0WAQG58OVX-100", warehouse: wh, bin: "-", qty, stock: qty,
})
const ORDERS = [
  { id: "o1", customer: "Ronald Richards", carriers: ["FedEx"], stage: "new", status: "Confirmed", currency: "USD", payment: "Paid", date: "18/03/2024", items: [line("cauliflower"), line("pumpkin")] },
  { id: "o2", customer: "Esther Howard", carriers: ["DHL", "UPS"], stage: "new", status: "Pending", currency: "USD", payment: "Unpaid", date: "18/03/2024", items: [line("cauliflower"), line("pumpkin")] },
  { id: "o3", customer: "Arlene McCoy", carriers: ["XPO"], stage: "new", status: "Confirmed", currency: "KHR", payment: "Paid", date: "18/03/2024", items: [line("cauliflower"), line("pumpkin"), line("cauliflower"), line("pumpkin")] },
  { id: "o4", customer: "Cody Fisher", carriers: ["FedEx"], stage: "new", status: "Pending", currency: "EUR", payment: "Unpaid", date: "19/03/2024", items: [line("carrot", 12), line("tomato", 4)] },
  { id: "o5", customer: "Kristin Watson", carriers: ["UPS"], stage: "new", status: "Confirmed", currency: "USD", payment: "Paid", date: "19/03/2024", items: [line("corn", 20)] },
  { id: "o6", customer: "Jacob Jones", carriers: ["DHL"], stage: "new", status: "Confirmed", currency: "KHR", payment: "Paid", date: "20/03/2024", items: [line("tomato", 6), line("pumpkin", 3), line("carrot", 9)] },
  { id: "o7", customer: "Jane Cooper", carriers: ["XPO", "FedEx"], stage: "new", status: "Pending", currency: "USD", payment: "Unpaid", date: "20/03/2024", items: [line("cauliflower", 2)] },
  { id: "o8", customer: "Wade Warren", carriers: ["FedEx"], stage: "pick", status: "Confirmed", currency: "USD", payment: "Paid", date: "17/03/2024", items: [line("corn", 5), line("carrot", 5)] },
  { id: "o9", customer: "Leslie Alexander", carriers: ["UPS"], stage: "pick", status: "Confirmed", currency: "EUR", payment: "Paid", date: "17/03/2024", items: [line("pumpkin", 7)] },
  { id: "o10", customer: "Guy Hawkins", carriers: ["DHL"], stage: "pack", status: "Confirmed", currency: "USD", payment: "Paid", date: "16/03/2024", items: [line("tomato", 10)] },
  { id: "o11", customer: "Darlene Robertson", carriers: ["XPO"], stage: "ship", status: "Confirmed", currency: "KHR", payment: "Paid", date: "15/03/2024", items: [line("carrot", 14), line("corn", 2)] },
  { id: "o12", customer: "Savannah Nguyen", carriers: ["FedEx"], stage: "consignment", status: "Confirmed", currency: "USD", payment: "Paid", date: "14/03/2024", items: [line("cauliflower", 11)] },
].map((o) => ({
  ...o,
  invoice: "INV122MI91-170",
  initials: o.customer.split(" ").map((w) => w[0]).join(""),
  color: ["#2563eb", "#db2777", "#059669", "#d97706", "#7c3aed", "#0891b2"][o.id.length + Number(o.id.slice(1)) % 6],
}))
const byId = new Map(ORDERS.map((o) => [o.id, o]))

/* ───────────── toolbar state ───────────── */
const TABS = [
  { key: "new", label: "New" },
  { key: "pick", label: "Pick" },
  { key: "pack", label: "Pack" },
  { key: "ship", label: "Ship" },
  { key: "consignment", label: "Consignment" },
]
const tab = ref("new")
const q = ref("")
const fStatus = ref("")
const fCurrency = ref("")
const fPayment = ref("")
const perPage = ref(3)
const page = ref(1)
const tick = ref(0) // bump → remount the table (fresh expand state)

const tabCount = (key) => ORDERS.filter((o) => o.stage === key).length

const filtered = computed(() => {
  const s = q.value.trim().toLowerCase()
  return ORDERS.filter((o) =>
    o.stage === tab.value
    && (!fStatus.value || o.status === fStatus.value)
    && (!fCurrency.value || o.currency === fCurrency.value)
    && (!fPayment.value || o.payment === fPayment.value)
    && (!s || [o.customer, o.invoice, ...o.items.map((i) => i.name)].join(" ").toLowerCase().includes(s)),
  )
})

watch([tab, q, fStatus, fCurrency, fPayment, perPage], () => { page.value = 1 })

/* ───────────── pagination ───────────── */
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / perPage.value)))
const pageOrders = computed(() => filtered.value.slice((page.value - 1) * perPage.value, page.value * perPage.value))
const from = computed(() => (filtered.value.length ? (page.value - 1) * perPage.value + 1 : 0))
const to = computed(() => Math.min(page.value * perPage.value, filtered.value.length))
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

/* ───────────── selection (item ids; order state is derived) ───────────── */
const itemIds = (o) => o.items.map((_, i) => `${o.id}-${i}`)
const sel = ref(new Set(itemIds(byId.get("o1")))) // Ronald is preselected, as in the design

const orderState = (id) => {
  const o = byId.get(id)
  if (!o) return false
  const n = itemIds(o).filter((x) => sel.value.has(x)).length
  return n === 0 ? false : n === o.items.length ? true : "indeterminate"
}
const setMany = (ids, on) => {
  const next = new Set(sel.value)
  ids.forEach((i) => (on ? next.add(i) : next.delete(i)))
  sel.value = next
}
const toggleOrder = (id, on) => setMany(itemIds(byId.get(id)), on)
const toggleItem = (id, on) => setMany([id], on)

const pageIds = computed(() => pageOrders.value.flatMap(itemIds))
const allState = computed(() => {
  const n = pageIds.value.filter((x) => sel.value.has(x)).length
  return !n ? false : n === pageIds.value.length ? true : "indeterminate"
})
const toggleAll = (on) => setMany(pageIds.value, on)

const selectedOrders = computed(() => ORDERS.filter((o) => itemIds(o).some((x) => sel.value.has(x))))

/* ───────────── table wiring ───────────── */
const HEAD = { Name: "Name", Sku: "ID", Warehouse: "Warehouse", Bin: "Bin No", Qty: "Order Quantity", Stock: "Stock Available" }

const rows = computed(() =>
  pageOrders.value.flatMap((o) => [
    { Id: o.id, ParentId: 0, Type: "order", ...o },
    { Id: `${o.id}-h`, ParentId: o.id, Type: "head", ...HEAD },
    ...o.items.map((it, i) => ({
      Id: `${o.id}-${i}`, ParentId: o.id, Type: "item",
      Name: it.name, Icon: it.icon, Sku: it.sku, Warehouse: it.warehouse, Bin: it.bin, Qty: it.qty, Stock: it.stock,
    })),
  ]),
)

const columns = [
  { title: "Select", data: null, render: "#select", className: "min-width" },
  { title: "Name", data: "Name", render: "#name", className: "fh-col-name" },
  { title: "ID", data: "Sku", render: "#cell" },
  { title: "Warehouse", data: "Warehouse", render: "#cell" },
  { title: "Bin No", data: "Bin", render: "#cell" },
  { title: "Order Quantity", data: "Qty", render: "#cell" },
  { title: "Stock Available", data: "Stock", render: "#cell" },
]

const treeOptions = { searching: false, reload: false, paging: false, info: false, isScroll: false, scrollY: null }

const menu = (o) => [
  [
    { label: "View details", icon: "i-lucide-eye", onSelect: () => toast.add({ title: `Details: ${o.customer}` }) },
    { label: "Print label", icon: "i-lucide-printer", onSelect: () => toast.add({ title: `Label printed for ${o.invoice}` }) },
  ],
  [{ label: "Cancel order", icon: "i-lucide-x", color: "error", onSelect: () => toast.add({ color: "warning", title: `Cancelled ${o.invoice}` }) }],
]

/* ───────────── actions ───────────── */
function createFulfillment() {
  if (!sel.value.size) return
  toast.add({
    color: "success",
    title: "Fulfillment created",
    description: `${sel.value.size} item(s) from ${selectedOrders.value.length} order(s)`,
  })
  sel.value = new Set()
}

function refresh() {
  q.value = ""
  fStatus.value = fCurrency.value = fPayment.value = ""
  tick.value++
  toast.add({ title: "Refreshed" })
}
</script>

<template>
  <div class="fh">
    <div class="fh-card">
      <!-- Tabs -->
      <nav class="fh-tabs" role="tablist">
        <button v-for="t in TABS" :key="t.key" type="button" role="tab" class="fh-tab"
          :class="{ 'is-active': tab === t.key }" :aria-selected="tab === t.key" @click="tab = t.key">
          {{ t.label }}
          <span v-if="tabCount(t.key)" class="fh-tab__n">{{ tabCount(t.key) }}</span>
        </button>
      </nav>

      <!-- Toolbar -->
      <div class="fh-bar">
        <input v-model="q" class="fh-input" type="search" placeholder="Search">

        <label class="fh-select">
          <i class="ri-filter-3-fill" aria-hidden="true" />
          <select v-model="fStatus">
            <option value="">Status: None</option>
            <option>Pending</option>
            <option>Confirmed</option>
          </select>
        </label>

        <label class="fh-select">
          <i class="ri-filter-3-fill" aria-hidden="true" />
          <select v-model="fCurrency">
            <option value="">Currency: None</option>
            <option>USD</option>
            <option>KHR</option>
            <option>EUR</option>
          </select>
        </label>

        <label class="fh-select">
          <select v-model="fPayment">
            <option value="">Payment Status: None</option>
            <option>Paid</option>
            <option>Unpaid</option>
          </select>
        </label>

        <button type="button" class="fh-more" @click="toast.add({ title: 'More filters (demo)' })">
          <i class="ri-filter-3-fill" aria-hidden="true" /> More Filters
        </button>

        <span class="fh-grow" />

        <button type="button" class="fh-primary" :disabled="!sel.size" @click="createFulfillment">
          Create Fulfillment<span v-if="sel.size"> ({{ sel.size }})</span>
        </button>
        <button type="button" class="fh-icon" aria-label="Refresh" @click="refresh">
          <i class="ri-restart-line" />
        </button>
      </div>

      <!-- Header: select-all + "Ship to" (the table's own header is hidden) -->
      <div class="fh-head-bar">
        <RCheckbox :model-value="allState" :disabled="!pageIds.length" aria-label="Select all"
          @update:model-value="(on) => toggleAll(on === true)" />
        <strong>Ship to</strong>
      </div>

      <!-- Table (keyed: a page / tab / refresh change remounts it with a fresh expand state) -->
      <p v-if="!rows.length" class="fh-empty">No fulfillments found</p>
      <RTableTankTree
        v-else
        :key="`${tab}-${page}-${perPage}-${tick}-${rows.length}`"
        class="fh-tree"
        pk="Id"
        parent-id="ParentId"
        :options="treeOptions"
        :columns="columns"
        :local-data="rows"
      >
        <!-- checkbox (+ accent bar for the lines of an order) -->
        <template #select="{ rowData }">
          <RCheckbox v-if="rowData.Type === 'order'" :model-value="orderState(rowData.Id)"
            aria-label="Select order" @update:model-value="(on) => toggleOrder(rowData.Id, on === true)" />
          <template v-else>
            <span class="fh-accent" :class="{ on: orderState(rowData.ParentId) !== false }" />
            <RCheckbox v-if="rowData.Type === 'item'" :model-value="sel.has(rowData.Id)" aria-label="Select line"
              @update:model-value="(on) => toggleItem(rowData.Id, on === true)" />
          </template>
        </template>

        <!-- name: customer block / sub-header / product -->
        <template #name="{ rowData }">
          <template v-if="rowData.Type === 'order'">
            <span class="fh-spacer" />
            <div class="fh-cust">
              <span class="fh-avatar" :style="{ background: rowData.color }">{{ rowData.initials }}</span>
              <div class="fh-cust__text">
                <div class="fh-cust__name">{{ rowData.customer }}</div>
                <div class="fh-cust__meta">
                  <span>{{ rowData.invoice }}</span><i />
                  <span>{{ rowData.date }}</span><i />
                  <a href="#" @click.prevent="toast.add({ title: `Address of ${rowData.customer} (demo)` })">View Address</a>
                </div>
              </div>
            </div>
          </template>
          <span v-else-if="rowData.Type === 'head'" class="fh-th">Name</span>
          <span v-else class="fh-prod"><span class="fh-prod__icon">{{ rowData.Icon }}</span>{{ rowData.Name }}</span>
        </template>

        <!-- ID / Warehouse / Bin / Qty / Stock -->
        <template #cell="{ cellData, rowData }">
          <span v-if="rowData.Type === 'head'" class="fh-th">{{ cellData }}</span>
          <span v-else-if="rowData.Type === 'item'">{{ cellData }}</span>
        </template>

        <!-- carriers + menu (the table appends an "Action" column when this slot exists) -->
        <template #actions="{ rowData }">
          <div v-if="rowData.Type === 'order'" class="fh-end">
            <span v-for="c in rowData.carriers" :key="c" class="fh-carrier" :class="`is-${c.toLowerCase()}`">
              <template v-if="c === 'FedEx'">Fed<b>Ex</b></template>
              <template v-else>{{ c }}</template>
            </span>
            <UDropdownMenu :items="menu(rowData)">
              <button type="button" class="fh-kebab" aria-label="Actions"><i class="ri-more-2-fill" /></button>
            </UDropdownMenu>
          </div>
        </template>
      </RTableTankTree>

      <!-- Pagination -->
      <footer class="fh-foot">
        <div class="fh-pager">
          <button type="button" aria-label="First" :disabled="page === 1" @click="go(1)"><i class="ri-skip-back-mini-fill" /></button>
          <button type="button" aria-label="Previous" :disabled="page === 1" @click="go(page - 1)"><i class="ri-arrow-left-s-fill" /></button>
          <button v-for="(p, i) in pages" :key="`${p}-${i}`" type="button" class="fh-pg"
            :class="{ 'is-active': p === page }" :disabled="p === '…'" @click="go(p)">{{ p }}</button>
          <button type="button" aria-label="Next" :disabled="page === totalPages" @click="go(page + 1)"><i class="ri-arrow-right-s-fill" /></button>
          <button type="button" aria-label="Last" :disabled="page === totalPages" @click="go(totalPages)"><i class="ri-skip-forward-mini-fill" /></button>

          <label class="fh-select fh-select--sm">
            <select v-model.number="perPage">
              <option :value="3">3</option>
              <option :value="5">5</option>
              <option :value="10">10</option>
            </select>
          </label>
          <span class="fh-muted">Items per page</span>
        </div>
        <span class="fh-muted">{{ from }} - {{ to }} of {{ filtered.length }} items</span>
      </footer>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.fh {
  --fh-accent: var(--c-accent, #2563eb);
  --fh-line: var(--c-border, rgba(127, 127, 127, 0.22));
  --fh-muted: var(--c-muted, #6b7280);
  padding: 24px;
}

.fh-card {
  overflow: hidden;
  border: 1px solid var(--fh-line);
  border-radius: 12px;
  background: var(--bg-content, #fff);
}

/* tabs */
.fh-tabs {
  display: flex;
  gap: 4px;
  padding: 0 12px;
  border-bottom: 1px solid var(--fh-line);
  overflow-x: auto;
}

.fh-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 14px 12px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--fh-muted);
  white-space: nowrap;
  background: none;
  border: 0;
  border-bottom: 2px solid transparent;
  cursor: pointer;

  &:hover { color: inherit; }
  &.is-active { color: var(--fh-accent); border-bottom-color: var(--fh-accent); }

  &__n {
    padding: 0 7px;
    border-radius: 999px;
    font-size: 0.6875rem;
    background: color-mix(in srgb, var(--fh-accent) 12%, transparent);
  }
}

/* toolbar */
.fh-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-bottom: 1px solid var(--fh-line);
}

.fh-grow { flex: 1 1 auto; }

.fh-input,
.fh-select {
  height: 36px;
  border: 1px solid var(--fh-line);
  border-radius: 6px;
  background: transparent;
  font-size: 0.8125rem;
}

.fh-input { width: 220px; padding: 0 12px; &:focus { outline: 2px solid color-mix(in srgb, var(--fh-accent) 40%, transparent); } }

.fh-select {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px 0 10px;

  i { font-size: 0.875rem; color: var(--fh-muted); }

  select {
    height: 100%;
    background: transparent;
    border: 0;
    font: inherit;
    cursor: pointer;
    &:focus { outline: none; }
  }

  &--sm { height: 30px; }
}

.fh-more {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 6px;
  font-size: 0.8125rem;
  background: none;
  border: 0;
  cursor: pointer;
  i { font-size: 0.875rem; }
}

.fh-primary {
  height: 36px;
  padding: 0 16px;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #fff;
  background: var(--fh-accent);
  border: 0;
  border-radius: 6px;
  cursor: pointer;

  &:disabled { opacity: 0.45; cursor: not-allowed; }
}

.fh-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  font-size: 1.125rem;
  background: transparent;
  border: 1px solid var(--fh-line);
  border-radius: 6px;
  cursor: pointer;
  &:hover { background: color-mix(in srgb, var(--fh-muted) 10%, transparent); }
}

/* "Ship to" bar */
.fh-head-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 12px;
  font-size: 0.8125rem;
  background: color-mix(in srgb, var(--fh-muted) 8%, transparent);
  border-bottom: 1px solid var(--fh-line);
}

.fh-empty { margin: 0; padding: 40px; text-align: center; font-style: italic; color: var(--fh-muted); }

/* table cells (rendered through slots) */
.fh-spacer { display: block; width: 1px; height: 40px; }

.fh-cust {
  position: absolute; // spills over the (empty) cells to its right
  top: 50%;
  left: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  transform: translateY(-50%);
  white-space: nowrap;

  &__name { font-size: 0.9375rem; font-weight: 600; }

  &__meta {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.8125rem;
    color: var(--fh-muted);

    i { width: 1px; height: 12px; background: var(--fh-line); }
    a { color: inherit; &:hover { color: var(--fh-accent); text-decoration: underline; } }
  }
}

.fh-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #fff;
}

.fh-th { font-size: 0.75rem; font-weight: 600; color: var(--fh-muted); }

.fh-prod {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  &__icon { font-size: 1.25rem; line-height: 1; }
}

.fh-accent {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  width: 3px;
  background: color-mix(in srgb, var(--fh-muted) 25%, transparent);
  &.on { background: var(--fh-accent); }
}

.fh-end { display: flex; align-items: center; justify-content: flex-end; gap: 14px; }

.fh-carrier {
  font-size: 0.9375rem;
  font-weight: 800;
  &.is-fedex { color: #4d148c; b { color: #ff6600; } }
  &.is-dhl { color: #d40511; font-style: italic; }
  &.is-ups { color: #7a4a1d; }
  &.is-xpo { color: #d40511; }
}

.fh-kebab {
  display: inline-flex;
  padding: 4px;
  font-size: 1.125rem;
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  &:hover { background: color-mix(in srgb, var(--fh-muted) 14%, transparent); }
}

/* footer */
.fh-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  border-top: 1px solid var(--fh-line);
}

.fh-muted { font-size: 0.8125rem; color: var(--fh-muted); }

.fh-pager {
  display: flex;
  align-items: center;
  gap: 4px;

  button {
    min-width: 30px;
    height: 30px;
    font-size: 0.8125rem;
    background: none;
    border: 0;
    border-radius: 4px;
    cursor: pointer;
    &:disabled { opacity: 0.4; cursor: default; }
    &:hover:not(:disabled) { background: color-mix(in srgb, var(--fh-muted) 12%, transparent); }
  }

  .fh-pg.is-active {
    color: var(--fh-accent);
    font-weight: 700;
    background: color-mix(in srgb, var(--fh-accent) 12%, transparent);
  }

  .fh-select { margin-inline-start: 12px; }
}

/* RTableTankTree skin (the root element receives .fh-tree) */
.fh-tree {
  :deep([class~="mb-2.5"]) { display: none; }      // table's own (empty) header bar
  :deep(thead) { display: none; }                  // headers are drawn per order instead
  :deep(.overflow-x-auto) { padding: 0; border-radius: 0; background: transparent; }

  :deep(table.tree-table) { border-collapse: separate; border-spacing: 0; }
  :deep(table.tree-table td) { padding: 10px 12px; border-bottom: 1px solid var(--fh-line); }
  :deep(table.tree-table tr:hover) { background: transparent; }

  // order rows
  :deep(tr[data-tt-depth="0"] > td) { padding-block: 14px; border-top: 1px solid var(--fh-line); background: var(--bg-content, #fff); }
  :deep(tr[data-tt-depth="0"]:first-child > td) { border-top: 0; }
  :deep(tr[data-tt-depth="0"] > td:first-child) { padding-inline-start: 8px; }

  // head + item rows
  :deep(tr[data-tt-depth="1"] > td) { background: color-mix(in srgb, var(--fh-muted) 3%, transparent); }
  :deep(tr[data-tt-depth="1"]:hover > td) { background: color-mix(in srgb, var(--fh-accent) 5%, transparent); }
}
</style>
