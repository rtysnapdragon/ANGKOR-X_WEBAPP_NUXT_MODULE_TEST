<!--
  RTab demo page. Drop in as app/pages/demo/rtab.vue (or any page) and open /demo/rtab.
  Self-contained: one file, plain JS <script setup>, Nuxt auto-imports, Sass.
  Needs RTab.vue (with the pill variant) to be auto-registered as <RTab />.
-->
<template>
  <div class="demo">
    <header class="demo__head">
      <div>
        <h1>RTab demo</h1>
        <p>Every prop, mode and slot. Default (no variant) = original mode.</p>
      </div>
      <div class="demo__head-right">
        <code class="demo__query">route.query: {{ JSON.stringify(route.query) }}</code>
        <UButton size="sm" variant="outline" color="neutral" icon="i-lucide-sun-moon" @click="toggleMode">
          {{ colorMode.value }}
        </UButton>
      </div>
    </header>

    <div class="demo__layout">
      <main class="demo__main">
        <!-- 1. VARIANTS -->
        <h2 class="demo__group">1. Variants</h2>

        <RCard class="card">
          <h3>Default (original mode, no variant)</h3>
          <p>No <code>variant</code> passed: original look and behavior.</p>
          <RTab v-model="s.def" :items="items" />
          <pre>{{ code.def }}</pre>
        </RCard>

        <RCard class="card">
          <h3>variant="link"</h3>
          <p>Underline indicator, fit-content list.</p>
          <RTab v-model="s.link" variant="link" :items="items" />
          <RTab v-model="s.linkNoUl" variant="link" :underline="false" :items="items" />
          <pre>{{ code.link }}</pre>
        </RCard>

        <RCard class="card">
          <h3>variant="pill"</h3>
          <p>Segmented control, tinted active tab (follows <code>--color-primary</code>).</p>
          <RTab v-model="s.pill" variant="pill" :items="items" />
          <pre>{{ code.pill }}</pre>
        </RCard>

        <RCard class="card">
          <h3>variant="pill", icon-only and label-only</h3>
          <div class="row">
            <RTab v-model="s.iconOnly" variant="pill" :items="iconOnlyItems" />
            <RTab v-model="s.labelOnly" variant="pill" :items="labelOnlyItems" />
          </div>
          <pre>{{ code.iconOnly }}</pre>
        </RCard>

        <!-- 2. ORIENTATION -->
        <h2 class="demo__group">2. Orientation</h2>

        <RCard class="card">
          <h3>orientation="vertical" (all variants)</h3>
          <p>
            The base classes force <code>flex-col</code> on the root, so vertical needs the
            <code>ui</code> override shown below (root to row, list to column).
          </p>
          <div class="row row--top demo-vertical">
            <RTab
              v-model="s.vDef"
              orientation="vertical"
              :items="items"
              :ui="{ root: 'demo-v-root' }"
            />
            <RTab
              v-model="s.vLink"
              orientation="vertical"
              variant="link"
              :items="items"
              :ui="{ root: 'demo-v-root' }"
            />
            <RTab
              v-model="s.vPill"
              orientation="vertical"
              variant="pill"
              :items="items"
              :ui="{ root: 'demo-v-root' }"
            />
          </div>
          <pre>{{ code.vertical }}</pre>
        </RCard>

        <!-- 3. DATA / EVENTS -->
        <h2 class="demo__group">3. Model and events</h2>

        <RCard class="card">
          <h3>v-model + @on-change (index mode)</h3>
          <p><code>onChange</code> emits the <b>index</b>. Model: <code>{{ s.idx }}</code></p>
          <RTab
            v-model="s.idx"
            variant="pill"
            :items="items"
            @on-change="(i) => log('onChange (index)', i)"
          />
          <pre>{{ code.index }}</pre>
        </RCard>

        <RCard class="card">
          <h3>isObject (object mode)</h3>
          <p><code>onChange</code> emits the whole <b>item object</b>. Model: <code>{{ s.obj }}</code></p>
          <RTab
            v-model="s.obj"
            variant="pill"
            is-object
            :items="items"
            @on-change="(it) => log('onChange (object)', { value: it?.value, label: it?.label })"
          />
          <pre>{{ code.obj }}</pre>
        </RCard>

        <RCard class="card">
          <h3>Uncontrolled (no v-model)</h3>
          <p>Falls back to the first item and keeps its own state.</p>
          <RTab variant="pill" :items="items" @on-change="(i) => log('uncontrolled', i)" />
          <pre>{{ code.uncontrolled }}</pre>
        </RCard>

        <!-- 4. SLOTS -->
        <h2 class="demo__group">4. Slots</h2>

        <RCard class="card">
          <h3>#leading, #default, #trailing, #content, custom item.slot</h3>
          <p>
            All slots are forwarded to UTabs. <code>#item</code> is the legacy alias of
            <code>#content</code>. An item with <code>slot: 'special'</code> renders <code>#special</code>.
          </p>
          <RTab v-model="s.slots" variant="pill" :items="slotItems">
            <template #leading="{ item }">
              <UIcon :name="item.icon" class="size-4" />
            </template>
            <template #default="{ item }">
              <span>{{ item.label }}</span>
            </template>
            <template #trailing="{ item }">
              <UBadge v-if="item.badge" :label="item.badge" size="sm" color="primary" variant="subtle" />
            </template>
            <template #content="{ item }">
              <div class="panel">Content slot: <b>{{ item.label }}</b></div>
            </template>
            <template #special="{ item }">
              <div class="panel panel--special">Custom slot "special" for <b>{{ item.label }}</b></div>
            </template>
          </RTab>
          <pre>{{ code.slots }}</pre>
        </RCard>

        <RCard class="card">
          <h3>Legacy #item slot</h3>
          <RTab v-model="s.legacy" variant="link" :items="items">
            <template #item="{ item }">
              <div class="panel">Legacy #item: <b>{{ item.label }}</b></div>
            </template>
          </RTab>
        </RCard>

        <!-- 5. STYLING -->
        <h2 class="demo__group">5. Styling</h2>

        <RCard class="card">
          <h3>ui override (appended per slot, not replaced)</h3>
          <p>Caller classes are merged after the variant classes.</p>
          <RTab
            v-model="s.ui"
            variant="pill"
            :items="items"
            :ui="{ trigger: 'uppercase tracking-wide', list: 'demo-ui-list' }"
          />
          <pre>{{ code.ui }}</pre>
        </RCard>

        <RCard class="card">
          <h3>Overflow (many tabs, horizontal scroll)</h3>
          <div class="narrow">
            <RTab v-model="s.longDef" :items="longItems" />
            <RTab v-model="s.longPill" variant="pill" :items="longItems" />
          </div>
        </RCard>

        <RCard class="card">
          <h3>Disabled item (native item.disabled) and badges</h3>
          <div class="row">
            <RTab v-model="s.dis" :items="disabledItems" />
            <RTab v-model="s.disPill" variant="pill" :items="disabledItems" />
          </div>
          <pre>{{ code.disabled }}</pre>
        </RCard>

        <!-- 6. EXPOSED API -->
        <h2 class="demo__group">6. Exposed API and route handling</h2>

        <RCard class="card">
          <h3>defineExpose: jumpTo, disabled, RTab</h3>
          <p>
            Model: <code>{{ s.api }}</code>. These items use numeric values (0, 1, 2) because
            <code>jumpTo(index)</code> writes the index straight into the model.
          </p>
          <RTab ref="refApi" v-model="s.api" variant="pill" :items="apiItems" />
          <div class="row row--wrap btns">
            <UButton size="xs" color="neutral" variant="outline" @click="refApi.jumpTo(0)">jumpTo(0)</UButton>
            <UButton size="xs" color="neutral" variant="outline" @click="refApi.jumpTo(2)">jumpTo(2)</UButton>
            <UButton size="xs" color="neutral" variant="outline" @click="refApi.disabled(1, true)">
              disabled(1, true)
            </UButton>
            <UButton size="xs" color="neutral" variant="outline" @click="refApi.disabled(-1, false)">
              enable all
            </UButton>
            <UButton size="xs" color="neutral" variant="outline" @click="logInstance">RTab()</UButton>
          </div>
          <pre>{{ code.api }}</pre>
        </RCard>

        <RCard class="card">
          <h3>NotClearRoute</h3>
          <p>
            Without it, a mounted RTab (and any change of this prop to false) clears the query string.
            Push a query, then toggle the switch.
          </p>
          <div class="row row--wrap btns">
            <UButton size="xs" color="neutral" variant="outline" @click="pushQuery">push ?demo=1</UButton>
            <USwitch v-model="keep" label="NotClearRoute" size="sm" />
          </div>
          <RTab v-model="s.keep" variant="pill" :items="items" :NotClearRoute="keep" />
          <pre>{{ code.keep }}</pre>
        </RCard>
      </main>

      <!-- EVENT LOG -->
      <aside class="demo__log">
        <h3>Event log</h3>
        <p v-if="!logs.length" class="muted">Interact with a tab to see events.</p>
        <ul>
          <li v-for="l in logs" :key="l.id">
            <b>{{ l.name }}</b>
            <code>{{ l.payload }}</code>
          </li>
        </ul>
        <UButton v-if="logs.length" size="xs" color="neutral" variant="ghost" @click="logs = []">clear</UButton>
      </aside>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const router = useRouter()
const colorMode = useColorMode()
const toggleMode = () => (colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark')

/* ---------- data ---------- */
const items = [
  { label: 'View List', value: 'list', icon: 'i-lucide-list', content: 'List view content' },
  { label: 'Grid', value: 'grid', icon: 'i-lucide-layout-grid', content: 'Grid view content' },
  { label: 'Board', value: 'board', icon: 'i-lucide-kanban', content: 'Board view content' },
]
const iconOnlyItems = items.map(({ value, icon }) => ({ value, icon }))
const labelOnlyItems = items.map(({ value, label }) => ({ value, label }))

const slotItems = [
  { label: 'Overview', value: 'overview', icon: 'i-lucide-layout-dashboard' },
  { label: 'Inbox', value: 'inbox', icon: 'i-lucide-inbox', badge: 12 },
  { label: 'Custom', value: 'custom', icon: 'i-lucide-sparkles', slot: 'special' },
]

const longItems = Array.from({ length: 14 }, (_, i) => ({ label: `Tab number ${i + 1}`, value: `t${i + 1}` }))

const disabledItems = [
  { label: 'Active', value: 'a', icon: 'i-lucide-check' },
  { label: 'Locked', value: 'b', icon: 'i-lucide-lock', disabled: true },
  { label: 'Other', value: 'c', icon: 'i-lucide-circle' },
]

// mutated by the exposed disabled() method, so it must be reactive
const apiItems = ref([
  { label: 'One', value: 0 },
  { label: 'Two', value: 1 },
  { label: 'Three', value: 2 },
])

/* ---------- state ---------- */
const s = reactive({
  def: 'list', link: 'list', pill: 'list', iconOnly: 'list', labelOnly: 'list',
  vDef: 'list', vLink: 'list', vPill: 'list',
  idx: 'list', obj: 'list', slots: 'overview', legacy: 'list', ui: 'list',
  longDef: 't1', longPill: 't1', dis: 'a', disPill: 'a', api: 0, keep: 'list',
  linkNoUl: 'list'
})

const keep = ref(false)
const refApi = ref()
const pushQuery = () => router.push({ query: { demo: '1' } })

/* ---------- event log ---------- */
const logs = ref([])
const log = (name, payload) => {
  logs.value.unshift({ id: `${Date.now()}-${Math.random()}`, name, payload: JSON.stringify(payload) })
  logs.value = logs.value.slice(0, 8)
}
const logInstance = () => log('RTab()', { hasInstance: !!refApi.value?.RTab() })

/* ---------- code samples shown under each demo ---------- */
const code = {
  def: `<RTab v-model="active" :items="items" />`,
  link: `<RTab v-model="active" variant="link" :items="items" />`,
  pill: `<RTab v-model="active" variant="pill" :items="items" />`,
  iconOnly: `// items without label / without icon
const items = [{ value: 'list', icon: 'i-lucide-list' }, ...]`,
  vertical: `<RTab
  v-model="active"
  orientation="vertical"
  variant="pill"
  :items="items"
  :ui="{ root: 'demo-v-root' }"
/>
/* scoped: .demo-vertical :deep(.demo-v-root) { flex-direction: row }
           .demo-vertical :deep(.r-tabs__list) { flex-direction: column; width: auto } */`,
  index: `<RTab v-model="active" :items="items" @on-change="(index) => ..." />`,
  obj: `<RTab v-model="active" is-object :items="items" @on-change="(item) => ..." />`,
  uncontrolled: `<RTab :items="items" @on-change="..." />`,
  slots: `<RTab v-model="active" variant="pill" :items="items">
  <template #leading="{ item }">...</template>
  <template #default="{ item }">...</template>
  <template #trailing="{ item }">...</template>
  <template #content="{ item }">...</template>
  <template #special="{ item }">...</template> <!-- item.slot = 'special' -->
</RTab>`,
  ui: `<RTab variant="pill" :items="items"
  :ui="{ trigger: 'uppercase tracking-wide', list: 'demo-ui-list' }" />`,
  disabled: `const items = [{ label: 'Locked', value: 'b', disabled: true }, ...]`,
  api: `const refApi = ref()
refApi.value.jumpTo(2)            // model = 2
refApi.value.disabled(1, true)    // disable index 1, enable the rest
refApi.value.disabled(-1, false)  // enable all
refApi.value.RTab()               // underlying UTabs instance`,
  keep: `<RTab v-model="active" :items="items" :NotClearRoute="true" />
<!-- prop is PascalCase: kebab-case "not-clear-route" will NOT bind -->`,
}
</script>

<style lang="scss" scoped>
.demo {
  --d-border: color-mix(in srgb, var(--c-text, #888) 12%, transparent);
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 16px 64px;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 24px;

    h1 { font-size: 24px; font-weight: 700; }
    p { color: var(--c-muted); font-size: 13px; }
  }
  &__head-right { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  &__query { font-size: 12px; padding: 4px 8px; border: 1px solid var(--d-border); border-radius: 6px; }

  &__layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: 24px;
    align-items: start;
    @media (max-width: 960px) { grid-template-columns: 1fr; }
  }
  &__main { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  &__group {
    margin-top: 16px;
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: var(--c-muted);
  }

  &__log {
    position: sticky;
    top: 16px;
    padding: 14px;
    border: 1px solid var(--d-border);
    border-radius: var(--r-md, 8px);
    background: var(--bg-wrapper, transparent);

    h3 { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
    ul { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }
    li { display: flex; flex-direction: column; font-size: 12px; }
    code { color: var(--c-muted); word-break: break-all; }
  }
}

.card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  // padding: 16px;
  border: 1px solid var(--d-border);
  border-radius: var(--r-md, 8px);
  background: var(--bg-wrapper, transparent);
  min-width: 0;

  h3 { font-size: 15px; font-weight: 600; }
  p { font-size: 13px; color: var(--c-muted); }
  pre {
    margin: 0;
    padding: 10px 12px;
    font-size: 12px;
    line-height: 1.5;
    overflow-x: auto;
    border-radius: 6px;
    background: color-mix(in srgb, var(--c-text, #888) 5%, transparent);
  }
}

code { font-size: 12px; }
.muted { color: var(--c-muted); font-size: 12px; }

.row {
  display: flex;
  align-items: center;
  gap: 16px;
  &--top { align-items: flex-start; }
  &--wrap { flex-wrap: wrap; }
}
.btns { gap: 8px; }
.narrow { width: 320px; max-width: 100%; display: flex; flex-direction: column; gap: 12px; }

.panel {
  margin-top: 10px;
  padding: 12px;
  font-size: 13px;
  border-radius: 6px;
  border: 1px dashed var(--d-border);
  &--special { border-color: var(--color-primary); }
}

/* vertical demo: reaches into RTab through the ui slots */
.demo-vertical {
  :deep(.demo-v-root) { flex-direction: row; }
  :deep(.r-tabs__list) {
    flex-direction: column !important;
    align-items: stretch !important;
    width: auto !important;
    overflow: visible;
  }
}

/* ui override demo */
:deep(.demo-ui-list) { gap: 10px; }
</style>