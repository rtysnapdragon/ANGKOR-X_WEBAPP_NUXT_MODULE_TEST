<!--
  pages/demo/rselect.vue  — RSelect usage & test cases (local data + your real APIs)

  RSelect rules this page follows (props are declared as an array, so there is no Boolean casting):
  1. Boolean props are always passed explicitly:  :multiple="true"  :disabled="true"  :full-width="true" ...
     (a bare `multiple` arrives as "" and is falsy for multiple / disabled / colorPlaceholder / fullWidth / isNotAllowClear)
  2. `pk` is required for multiple (chip removal compares by pk) and recommended everywhere.
  3. Both endpoints return `TotalRecord`, but RSelect reads RecordCount / RecordCounts by default
     -> record-count-propoty-name="TotalRecord" is needed for infinite scroll.
  4. Keep `local-data`, `api`, `template-*` objects STABLE (consts / computed). An inline literal in the
     template is a new object on every render and re-triggers RSelect's watchers.
  5. Items from these APIs have no Name / NameEnglish, so template-leading (trigger) + template-option (rows)
     tell RSelect which keys to show.
-->
<template>
  <div class="rs-demo">
    <header class="rs-head">
      <div>
        <h1>RSelect · usage &amp; test cases</h1>
        <p>
          Local data · API (<code>/api/v1/authors/list</code>, <code>api/v1/users/list</code>) ·
          single / multiple · slots · groups · virtualize · exposed methods
        </p>
      </div>
      <div class="rs-seg" role="group" aria-label="Locale">
        <button v-for="l in ['en', 'km', 'zh']" :key="l" type="button" :class="{ on: locale === l }"
          @click="switchLocale(l)">{{ l }}</button>
      </div>
    </header>

    <aside class="rs-log" aria-live="polite">
      <strong>Events</strong>
      <span v-if="!logs.length" class="rs-muted"> interact with any select below…</span>
      <ul v-else>
        <li v-for="e in logs" :key="e.id"><b>{{ e.name }}</b> {{ e.text }}</li>
      </ul>
    </aside>

    <!-- ============================================================ 1. LOCAL SINGLE -->
    <h2>1 · Local data — single</h2>
    <div class="rs-grid">
      <RCard>
        <h3>Basic <span class="rs-muted">not required → clear row</span></h3>
        <code class="rs-props">:local-data · pk · Name / NameEnglish / NameZh by locale</code>
        <RSelect v-model="v.basic" :local-data="lProvinces" pk="Id" @selected="log('basic', $event)" />
        <pre class="rs-out">{{ brief(v.basic) }}</pre>
      </RCard>

      <RCard>
        <h3>Required + default-select</h3>
        <code class="rs-props">:required="true" :default-select="true"</code>
        <RSelect v-model="v.required" :local-data="lProvinces" pk="Id" :required="true" :default-select="true"
          @selected="log('required', $event)" />
        <pre class="rs-out">{{ brief(v.required) }}</pre>
      </RCard>

      <RCard>
        <h3>clear = false</h3>
        <code class="rs-props">:clear="false" (no ✕ button, clear row stays)</code>
        <RSelect v-model="v.noClearBtn" :local-data="lProvinces" pk="Id" :clear="false"
          @selected="log('clear=false', $event)" />
        <pre class="rs-out">{{ brief(v.noClearBtn) }}</pre>
      </RCard>

      <RCard>
        <h3>is-not-allow-clear</h3>
        <code class="rs-props">:is-not-allow-clear="true" (no clear row)</code>
        <RSelect v-model="v.noClearRow" :local-data="lProvinces" pk="Id" :is-not-allow-clear="true"
          @selected="log('no clear row', $event)" />
        <pre class="rs-out">{{ brief(v.noClearRow) }}</pre>
      </RCard>

      <RCard>
        <h3>Filter style</h3>
        <code class="rs-props">:color-placeholder="true" placeholder="All provinces"</code>
        <RSelect v-model="v.filterStyle" :local-data="lProvinces" pk="Id" :color-placeholder="true"
          placeholder="All provinces" @selected="log('filter style', $event)" />
        <pre class="rs-out">{{ brief(v.filterStyle) }}</pre>
      </RCard>

      <RCard>
        <h3>default-select + specific-prop</h3>
        <code class="rs-props">:default-select="true" specific-prop="IsDefault"</code>
        <RSelect v-model="v.specific" :local-data="lProvinces" pk="Id" :default-select="true"
          specific-prop="IsDefault" @selected="log('specific-prop', $event)" />
        <pre class="rs-out">{{ brief(v.specific) }}</pre>
      </RCard>

      <RCard>
        <h3>select-if-one</h3>
        <code class="rs-props">:select-if-one="true" (list has one item)</code>
        <RSelect v-model="v.one" :local-data="lOne" pk="Id" :select-if-one="true" @selected="log('select-if-one', $event)" />
        <pre class="rs-out">{{ brief(v.one) }}</pre>
      </RCard>

      <RCard>
        <h3>Academic year</h3>
        <code class="rs-props">select-type="academicYear" → picks IsCurrent</code>
        <RSelect v-model="v.year" :local-data="lYears" pk="Id" :required="true" :default-select="true"
          select-type="academicYear" @selected="log('academicYear', $event)" />
        <pre class="rs-out">{{ brief(v.year) }}</pre>
      </RCard>

      <RCard>
        <h3>Custom search keys</h3>
        <code class="rs-props">localData.keySearch = ['Code', 'NameEnglish']</code>
        <RSelect v-model="v.keySearch" :local-data="lProvincesKey" pk="Id" @selected="log('keySearch', $event)" />
        <pre class="rs-out">{{ brief(v.keySearch) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 2. LOCAL MULTIPLE -->
    <h2>2 · Local data — multiple</h2>
    <div class="rs-grid">
      <RCard>
        <h3>Multiple <span class="rs-muted">Select All / Clear Selected rows, chips</span></h3>
        <code class="rs-props">:multiple="true" pk="Id"</code>
        <RSelect v-model="v.multi" :local-data="lProvinces" pk="Id" :multiple="true" @selected="log('multi', $event)" />
        <pre class="rs-out">{{ brief(v.multi) }}</pre>
      </RCard>

      <RCard>
        <h3>Multiple + default-select</h3>
        <code class="rs-props">:multiple="true" :default-select="true" (first item)</code>
        <RSelect v-model="v.multiDefault" :local-data="lProvinces" pk="Id" :multiple="true" :default-select="true"
          @selected="log('multi default', $event)" />
        <pre class="rs-out">{{ brief(v.multiDefault) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 3. APPEARANCE -->
    <h2>3 · Appearance &amp; states</h2>
    <div class="rs-grid">
      <RCard class="rs-card rs-card--wide">
        <h3>Variants <code>variant</code></h3>
        <div class="rs-row">
          <div v-for="name in variants" :key="name" class="rs-cell">
            <small class="rs-muted">{{ name }}</small>
            <RSelect v-model="v.variants[name]" :local-data="lProvinces" pk="Id" :variant="name" />
          </div>
        </div>
      </RCard>

      <RCard>
        <h3>Disabled</h3>
        <code class="rs-props">:disabled="true"</code>
        <RSelect v-model="v.disabled" :local-data="lProvinces" pk="Id" :disabled="true" />
        <pre class="rs-out">{{ brief(v.disabled) }}</pre>
      </RCard>

      <RCard>
        <h3>Full width + icon slot + placeholder</h3>
        <code class="rs-props">:full-width="true" placeholder #iconLeading</code>
        <RSelect v-model="v.full" :local-data="lProvinces" pk="Id" :full-width="true" placeholder="Pick a province"
          @selected="log('full', $event)">
          <template #iconLeading><i class="ri-map-pin-2-line rs-icon" /></template>
        </RSelect>
        <pre class="rs-out">{{ brief(v.full) }}</pre>
      </RCard>

      <RCard>
        <h3>arrow = false</h3>
        <code class="rs-props">:arrow="false" (popover arrow)</code>
        <RSelect v-model="v.arrow" :local-data="lProvinces" pk="Id" :arrow="false" />
        <pre class="rs-out">{{ brief(v.arrow) }}</pre>
      </RCard>

      <RCard>
        <h3>No search box</h3>
        <code class="rs-props">:search-input="false"</code>
        <RSelect v-model="v.noSearch" :local-data="lProvinces" pk="Id" :search-input="false" />
        <pre class="rs-out">{{ brief(v.noSearch) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 4. SLOTS -->
    <h2>4 · Slots</h2>
    <div class="rs-grid">
      <RCard>
        <h3>#leading + #option — single</h3>
        <code class="rs-props">slots replace the default label (render the label yourself)</code>
        <RSelect v-model="v.slotSingle" :local-data="lProvinces" pk="Id" @selected="log('slot single', $event)">
          <template #leading="{ data }">
            <span class="rs-slot"><i class="rs-dot" :style="{ background: toneOf(data) }" />{{ data.NameEnglish }}</span>
          </template>
          <template #option="{ data }">
            <span class="rs-slot"><i class="rs-dot" :style="{ background: toneOf(data) }" />
              <span>{{ data.NameEnglish }}</span><small class="rs-code">{{ data.Code }}</small></span>
          </template>
        </RSelect>
        <pre class="rs-out">{{ brief(v.slotSingle) }}</pre>
      </RCard>

      <RCard>
        <h3>#leading + #option — multiple</h3>
        <code class="rs-props">:multiple="true" + slots (chips use #leading)</code>
        <RSelect v-model="v.slotMulti" :local-data="lProvinces" pk="Id" :multiple="true"
          @selected="log('slot multi', $event)">
          <template #leading="{ data }">
            <span class="rs-slot"><i class="rs-dot" :style="{ background: toneOf(data) }" />{{ data.NameEnglish }}</span>
          </template>
          <template #option="{ data }">
            <span class="rs-slot"><i class="rs-dot" :style="{ background: toneOf(data) }" />
              <span>{{ data.NameEnglish }}</span><small class="rs-code">{{ data.Code }}</small></span>
          </template>
        </RSelect>
        <pre class="rs-out">{{ brief(v.slotMulti) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 5. GROUPS -->
    <h2>5 · Grouped / merged items</h2>
    <div class="rs-grid">
      <RCard>
        <h3>Groups T[][] — single</h3>
        <code class="rs-props">data: [[label, …items], [label, …items]] → merged with separators</code>
        <RSelect v-model="v.grouped" :local-data="lGrouped" pk="Id" @selected="log('grouped', $event)" />
        <pre class="rs-out">{{ brief(v.grouped) }}</pre>
      </RCard>

      <RCard>
        <h3>Typed rows — multiple</h3>
        <code class="rs-props">{ type: 'label' } / { type: 'separator' } rows (skipped by Select All)</code>
        <RSelect v-model="v.groupedFlat" :local-data="lFlat" pk="Id" :multiple="true"
          @selected="log('typed rows', $event)" />
        <pre class="rs-out">{{ brief(v.groupedFlat) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 6. VIRTUALIZE -->
    <h2>6 · Virtualize</h2>
    <div class="rs-grid">
      <RCard>
        <h3>5,000 local items</h3>
        <code class="rs-props">:virtualize="{ estimateSize: 40, overscan: 8 }" (or :virtualize="true")</code>
        <RSelect v-model="v.big" :local-data="lBig" pk="Id" :virtualize="{ estimateSize: 40, overscan: 8 }"
          @selected="log('virtualize', $event)" />
        <pre class="rs-out">{{ brief(v.big) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 7. API AUTHORS -->
    <h2>7 · API — authors <span class="rs-muted">/api/v1/authors/list</span></h2>
    <div class="rs-grid">
      <RCard>
        <h3>Single, lazy (default) <span v-if="busy.authors" class="rs-tag">loading…</span></h3>
        <code class="rs-props">:api pk record-count-propoty-name="TotalRecord" template-leading template-option</code>
        <RSelect v-model="v.aBasic" v-model:loading="busy.authors" :api="apiAuthors" pk="Id"
          record-count-propoty-name="TotalRecord" :template-leading="tplAuthorSel" :template-option="tplAuthor"
          @selected="log('authors', $event)" @mapData="onMap('authors', $event)" @onSearch="log('onSearch', $event)"
          @onOpen="log('onOpen', $event)" />
        <small class="rs-muted">Nothing is requested until the first click.</small>
        <pre class="rs-out">{{ brief(v.aBasic) }}</pre>
      </RCard>

      <RCard>
        <h3>Required + default-select <span class="rs-muted">eager</span></h3>
        <code class="rs-props">:required="true" :default-select="true" (needs data at mount → fetches on mount)</code>
        <RSelect v-model="v.aRequired" :api="apiAuthors" v-bind="authorBind" :required="true" :default-select="true"
          @selected="log('authors required', $event)" />
        <pre class="rs-out">{{ brief(v.aRequired) }}</pre>
      </RCard>

      <RCard>
        <h3>Multiple</h3>
        <code class="rs-props">:multiple="true"</code>
        <RSelect v-model="v.aMulti" :api="apiAuthors" v-bind="authorBind" :multiple="true"
          @selected="log('authors multi', $event)" />
        <pre class="rs-out">{{ brief(v.aMulti) }}</pre>
      </RCard>

      <RCard>
        <h3>lazy = false, no search</h3>
        <code class="rs-props">:lazy="false" :search-input="false"</code>
        <RSelect v-model="v.aEager" :api="apiAuthors" v-bind="authorBind" :lazy="false" :search-input="false"
          @selected="log('authors eager', $event)" />
        <pre class="rs-out">{{ brief(v.aEager) }}</pre>
      </RCard>

      <RCard>
        <h3>Text-only template</h3>
        <code class="rs-props">no imagePath → RViewInfo (title + sub label)</code>
        <RSelect v-model="v.aText" :api="apiAuthors" pk="Id" record-count-propoty-name="TotalRecord"
          :template-leading="tplAuthorTextSel" :template-option="tplAuthorText" @selected="log('authors text', $event)" />
        <pre class="rs-out">{{ brief(v.aText) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 8. API USERS -->
    <h2>8 · API — users <span class="rs-muted">api/v1/users/list · 22 records → 3 pages of 10</span></h2>
    <div class="rs-grid">
      <RCard>
        <h3>Infinite scroll (default) + server search <span v-if="busy.users" class="rs-tag">loading…</span></h3>
        <code class="rs-props">scroll to the bottom → next page · type → Search request</code>
        <RSelect v-model="v.uInfinite" v-model:loading="busy.users" :api="apiUsers" v-bind="userBind"
          @selected="log('users', $event)" @mapData="onMap('users', $event)" @onSearch="log('users search', $event)" />
        <pre class="rs-out">{{ brief(v.uInfinite) }}</pre>
      </RCard>

      <RCard>
        <h3>infinite-scroll = false</h3>
        <code class="rs-props">:infinite-scroll="false" (only page 1 → use search)</code>
        <RSelect v-model="v.uNoInfinite" :api="apiUsers" v-bind="userBind" :infinite-scroll="false"
          @selected="log('users no infinite', $event)" />
        <pre class="rs-out">{{ brief(v.uNoInfinite) }}</pre>
      </RCard>

      <RCard>
        <h3>Multiple</h3>
        <code class="rs-props">:multiple="true" (Select All = loaded rows)</code>
        <RSelect v-model="v.uMulti" :api="apiUsers" v-bind="userBind" :multiple="true"
          @selected="log('users multi', $event)" />
        <pre class="rs-out">{{ brief(v.uMulti) }}</pre>
      </RCard>

      <RCard>
        <h3>Reactive filter</h3>
        <code class="rs-props">api.filter changes → list reloads + value resets</code>
        <label class="rs-check"><input v-model="onlyActive" type="checkbox"> Active users only (StatusCode: ACTIVE)</label>
        <RSelect v-model="v.uFilter" :api="apiUsersFiltered" v-bind="userBind" @selected="log('users filter', $event)" />
        <pre class="rs-out">{{ brief(v.uFilter) }}</pre>
      </RCard>

      <RCard>
        <h3>Virtualize + infinite scroll</h3>
        <code class="rs-props">:virtualize="true"</code>
        <RSelect v-model="v.uVirtual" :api="apiUsers" v-bind="userBind" :virtualize="true"
          @selected="log('users virtual', $event)" />
        <pre class="rs-out">{{ brief(v.uVirtual) }}</pre>
      </RCard>
    </div>

    <!-- ============================================================ 9. METHODS -->
    <h2>9 · Exposed methods <span class="rs-muted">remoteSelect · reload · clear · open · close · getSelected · getMenuRef</span></h2>
    <div class="rs-grid">
      <RCard>
        <h3>API single (authors)</h3>
        <RSelect ref="rSingle" v-model="v.mSingle" :api="apiAuthors" v-bind="authorBind"
          @selected="log('method single', $event)" />
        <div class="rs-btns">
          <button type="button" @click="call(rSingle, 'remoteSelect', { Id: 2 })">remoteSelect({ Id: 2 })</button>
          <button type="button" @click="call(rSingle, 'reload')">reload()</button>
          <button type="button" @click="call(rSingle, 'clear')">clear()</button>
          <button type="button" @click="call(rSingle, 'open')">open()</button>
          <button type="button" @click="call(rSingle, 'close')">close()</button>
          <button type="button" @click="call(rSingle, 'getSelected')">getSelected()</button>
          <button type="button" @click="menuState(rSingle)">getMenuRef()</button>
        </div>
        <pre class="rs-out">{{ brief(v.mSingle) }}</pre>
      </RCard>

      <RCard>
        <h3>API multiple (authors)</h3>
        <RSelect ref="rMulti" v-model="v.mMulti" :api="apiAuthors" v-bind="authorBind" :multiple="true"
          @selected="log('method multi', $event)" />
        <div class="rs-btns">
          <button type="button" @click="call(rMulti, 'remoteSelect', { pk: 'Id', Id: [1, 3] })">remoteSelect Id 1, 3</button>
          <button type="button" @click="call(rMulti, 'remoteSelect', { pk: 'Code', Code: ['ATH0001', 'ATH0002'] })">remoteSelect by Code</button>
          <button type="button" @click="call(rMulti, 'clear')">clear()</button>
          <button type="button" @click="call(rMulti, 'getSelected')">getSelected()</button>
        </div>
        <pre class="rs-out">{{ brief(v.mMulti) }}</pre>
      </RCard>

      <RCard>
        <h3>Local single</h3>
        <RSelect ref="rLocal" v-model="v.mLocal" :local-data="lProvinces" pk="Id" @selected="log('method local', $event)" />
        <div class="rs-btns">
          <button type="button" @click="call(rLocal, 'remoteSelect', { pk: 'Code', Code: 'SR' })">remoteSelect Code SR</button>
          <button type="button" @click="call(rLocal, 'clear')">clear()</button>
          <button type="button" @click="call(rLocal, 'getSelected')">getSelected()</button>
        </div>
        <pre class="rs-out">{{ brief(v.mLocal) }}</pre>
      </RCard>

      <RCard>
        <h3>Local multiple</h3>
        <RSelect ref="rLocalMulti" v-model="v.mLocalMulti" :local-data="lProvinces" pk="Id" :multiple="true"
          @selected="log('method local multi', $event)" />
        <div class="rs-btns">
          <button type="button" @click="call(rLocalMulti, 'remoteSelect', { pk: 'Code', Code: ['PP', 'KP'] })">remoteSelect PP, KP</button>
          <button type="button" @click="call(rLocalMulti, 'clear')">clear()</button>
        </div>
        <pre class="rs-out">{{ brief(v.mLocalMulti) }}</pre>
      </RCard>
    </div>
  </div>
</template>

<script setup>
const { locale, setLocale } = useI18n()
const switchLocale = (l) => (typeof setLocale === 'function' ? setLocale(l) : (locale.value = l))

/* ------------------------------------------------------------ bound values */
const v = reactive({
  basic: undefined, required: undefined, noClearBtn: undefined, noClearRow: undefined, filterStyle: undefined,
  specific: undefined, one: undefined, year: undefined, keySearch: undefined,
  multi: [], multiDefault: [],
  variants: {}, disabled: undefined, full: undefined, arrow: undefined, noSearch: undefined,
  slotSingle: undefined, slotMulti: [],
  grouped: undefined, groupedFlat: [],
  big: undefined,
  aBasic: undefined, aRequired: undefined, aMulti: [], aEager: undefined, aText: undefined,
  uInfinite: undefined, uNoInfinite: undefined, uMulti: [], uFilter: undefined, uVirtual: undefined,
  mSingle: undefined, mMulti: [], mLocal: undefined, mLocalMulti: [],
})
const busy = reactive({ authors: false, users: false }) // v-model:loading
const onlyActive = ref(false)

// component refs for the exposed methods
const rSingle = ref()
const rMulti = ref()
const rLocal = ref()
const rLocalMulti = ref()

/* ------------------------------------------------------------ event log + helpers */
const logs = ref([])
let seq = 0
function nameOf(o) {
  if (o == null || o === '') return '—'
  if (typeof o !== 'object') return String(o)
  if (o.isDefault) return '(cleared)'
  if (o.isSelectAll) return '(all)'
  const name = o.NameEnglish ?? o.NameEn ?? o.Name ?? o.Username ?? o.label
  return [name, o.Code].filter(Boolean).join(' · ') || String(o.Id)
}
const brief = (x) => (Array.isArray(x) ? (x.length ? `[${x.map(nameOf).join(', ')}] (${x.length})` : '[]') : nameOf(x))
function log(name, payload) {
  logs.value.unshift({ id: ++seq, name, text: payload === undefined ? '' : brief(payload) })
  if (logs.value.length > 14) logs.value.pop()
}
const onMap = (name, rows) => log(`mapData · ${name}`, `${Array.isArray(rows) ? rows.length : '?'} rows`)

async function call(r, method, ...args) {
  const out = await r.value?.[method]?.(...args)
  log(`${method}()`, out === undefined ? 'done' : out)
}
function menuState(r) {
  log('getMenuRef()', r.value?.getMenuRef()?.viewportRef ? 'viewport mounted (open)' : 'viewport not mounted (closed)')
}

/* ------------------------------------------------------------ local data (stable objects) */
const provinces = [
  { Id: 1, Code: 'PP', Name: 'ភ្នំពេញ', NameEnglish: 'Phnom Penh', NameZh: '金边', IsDefault: true },
  { Id: 2, Code: 'SR', Name: 'សៀមរាប', NameEnglish: 'Siem Reap', NameZh: '暹粒' },
  { Id: 3, Code: 'BB', Name: 'បាត់ដំបង', NameEnglish: 'Battambang', NameZh: '马德望' },
  { Id: 4, Code: 'KP', Name: 'កំពត', NameEnglish: 'Kampot', NameZh: '贡布' },
  { Id: 5, Code: 'KC', Name: 'កំពង់ចាម', NameEnglish: 'Kampong Cham', NameZh: '磅湛' },
  { Id: 6, Code: 'SV', Name: 'ព្រះសីហនុ', NameEnglish: 'Sihanoukville', NameZh: '西哈努克港' },
  { Id: 7, Code: 'KEP', Name: 'កែប', NameEnglish: 'Kep', NameZh: '白马' },
  { Id: 8, Code: 'KT', Name: 'ក្រចេះ', NameEnglish: 'Kratie', NameZh: '桔井' },
]
const lProvinces = { data: provinces }
const lProvincesKey = { data: provinces, keySearch: ['Code', 'NameEnglish'] }
const lOne = { data: [provinces[0]] }
const lYears = {
  data: [
    { Id: 1, Name: '២០២៤-២០២៥', NameEnglish: '2024-2025', NameZh: '2024-2025学年', IsCurrent: false },
    { Id: 2, Name: '២០២៥-២០២៦', NameEnglish: '2025-2026', NameZh: '2025-2026学年', IsCurrent: false },
    { Id: 3, Name: '២០២៦-២០២៧', NameEnglish: '2026-2027', NameZh: '2026-2027学年', IsCurrent: true },
  ],
}

const byIds = (ids) => provinces.filter((p) => ids.includes(p.Id))
const groups = [
  [{ type: 'label', label: 'Central' }, ...byIds([1, 5])],
  [{ type: 'label', label: 'Coast' }, ...byIds([4, 6, 7])],
  [{ type: 'label', label: 'North' }, ...byIds([2, 3, 8])],
]
const lGrouped = { data: groups } // T[][]  → RSelect merges groups with separators
const lFlat = { data: groups.flatMap((g, i) => (i ? [{ type: 'separator' }, ...g] : g)) } // already flat typed rows

const lBig = {
  data: Array.from({ length: 5000 }, (_, i) => ({
    Id: i + 1,
    Code: `ITM${String(i + 1).padStart(4, '0')}`,
    Name: `ធាតុ ${i + 1}`,
    NameEnglish: `Item ${i + 1}`,
    NameZh: `项目 ${i + 1}`,
  })),
}

const variants = ['outline', 'solid', 'solidBackGround', 'solid-content', 'none']
const tones = ['green', 'blue', 'orange', 'red', 'yellow']
const toneOf = (item) => `var(--color-${tones[(item?.Id ?? 0) % tones.length]})`

/* ------------------------------------------------------------ API (stable objects) */
// POST body = { Pages, Records, Search, ...filter }; response = array of rows carrying TotalRecord
const apiAuthors = { url: '/api/v1/authors/list', method: 'POST' }
const apiUsers = { url: 'api/v1/users/list', method: 'POST' }
const apiUsersFiltered = computed(() => ({
  ...apiUsers,
  filter: onlyActive.value ? { StatusCode: 'ACTIVE' } : {},
}))

// templateLeading = what the trigger shows · templateOption = dropdown rows (+ sub label)
const tplAuthorSel = { labelKey: 'Name', labelKeyEn: 'NameEn', labelKeyZh: 'NameEn', imagePath: 'AvatarUrl', imageType: 'user' }
const tplAuthor = { ...tplAuthorSel, subLabelKey: 'Code', subLabelKeyEn: 'Code', subLabelKeyZh: 'Code' }
const tplAuthorTextSel = { labelKey: 'Name', labelKeyEn: 'NameEn', labelKeyZh: 'NameEn' }
const tplAuthorText = { ...tplAuthorTextSel, subLabelKey: 'Code', subLabelKeyEn: 'Code', subLabelKeyZh: 'Code' }

const tplUserSel = {
  labelKey: 'Username', labelKeyEn: 'Username', labelKeyZh: 'Username',
  imagePath: 'AvatarUrl', imageType: 'user', gender: 'Gender',
}
const tplUser = { ...tplUserSel, subLabelKey: 'Email', subLabelKeyEn: 'Email', subLabelKeyZh: 'Email' }

const authorBind = { pk: 'Id', recordCountPropotyName: 'TotalRecord', templateLeading: tplAuthorSel, templateOption: tplAuthor }
const userBind = { pk: 'Id', recordCountPropotyName: 'TotalRecord', templateLeading: tplUserSel, templateOption: tplUser }
</script>

<style lang="scss" scoped>
.rs-demo {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--sp-6) var(--sp-4) var(--sp-16);
  color: var(--c-text);

  h1 { font-size: 22px; margin: 0 0 var(--sp-1); }
  h2 { font-size: 16px; margin: var(--sp-8) 0 var(--sp-3); }
  h3 { font-size: 14px; margin: 0; display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; }
  p { margin: 0; color: var(--c-muted); font-size: 13px; }
  code { font-size: 12px; }
}

.rs-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--sp-4);
}

.rs-seg {
  display: inline-flex;
  border: 1px solid var(--c-border);
  border-radius: var(--r-md);
  overflow: hidden;

  button {
    padding: var(--sp-1) var(--sp-3);
    background: var(--bg-content);
    color: var(--c-text);
    border: 0;
    cursor: pointer;
    text-transform: uppercase;
    font-size: 12px;

    &.on { background: var(--c-accent); color: var(--bg-content); }
  }
}

.rs-log {
  position: sticky;
  top: 0;
  z-index: 20;
  margin-top: var(--sp-4);
  padding: var(--sp-2) var(--sp-3);
  max-height: 132px;
  overflow: auto;
  background: var(--bg-content);
  border: 1px solid var(--c-border);
  border-radius: var(--r-md);
  font-size: 12px;

  ul { list-style: none; margin: var(--sp-1) 0 0; padding: 0; }
  li { padding: 1px 0; }
  b { color: var(--c-accent); font-weight: 600; margin-right: var(--sp-2); }
}

.rs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: var(--sp-4);
}

.rs-card {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  min-width: 0;
  padding: var(--sp-4);
  background: var(--bg-content);
  border: 1px solid var(--c-border);
  border-radius: var(--r-md);

  &--wide { grid-column: 1 / -1; }
}

.rs-props { color: var(--c-muted); line-height: 1.4; }
.rs-muted { color: var(--c-muted); font-weight: 400; font-size: 12px; }

.rs-out {
  margin: 0;
  padding: var(--sp-2) var(--sp-3);
  background: var(--bg-tertiary);
  border-radius: var(--r-sm);
  font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
  white-space: pre-wrap;
  word-break: break-word;
}

.rs-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); gap: var(--sp-3); }
.rs-cell { display: flex; flex-direction: column; gap: var(--sp-1); min-width: 0; }

.rs-tag {
  padding: 0 var(--sp-2);
  border-radius: var(--r-full);
  background: var(--c-accent);
  color: var(--bg-content);
  font-size: 11px;
  font-weight: 400;
}

.rs-check { display: flex; align-items: center; gap: var(--sp-2); font-size: 13px; cursor: pointer; }

.rs-btns {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);

  button {
    padding: var(--sp-1) var(--sp-2);
    background: var(--bg-tertiary);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--r-sm);
    font-size: 12px;
    cursor: pointer;
    transition: border-color var(--t-fast);

    &:hover { border-color: var(--c-accent); }
  }
}

.rs-slot { display: inline-flex; align-items: center; gap: var(--sp-2); font-size: 13px; }
.rs-dot { width: 8px; height: 8px; border-radius: var(--r-full); flex-shrink: 0; }
.rs-code { color: var(--c-muted); }
.rs-icon { font-size: 16px; }
</style>