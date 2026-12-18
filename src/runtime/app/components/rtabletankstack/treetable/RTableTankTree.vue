<template>
    <!-- RTableTankTree -->
    <div class="rty-wrapper-tree-table relative">
        <div class="mb-2.5">
            <RTableHeader :options="options" @search-table="searchTable" @clear-search="clearSearch" @reload="reload">
                <template v-for="slotName in slotHeader" #[slotName] :key="slotName">
                    <slot :name="slotName" v-if="$slots[slotName]" />
                </template>
            </RTableHeader>
        </div>

        <div class="relative">
            <div ref="refContainerTable" class="p-2.5 overflow-x-auto max-w-full rty-rounded color-bg-content relative">
                <div v-if="showBar" class="rt-progress" :style="{ '--rt-head-h': `${headH}px` }" aria-hidden="true">
                    <UProgress size="xs" animation="carousel" />
                </div>
                <table class="tree-table" :class="{ measuring }">
                    <thead v-if="!options.hideColumnHeader">
                        <tr v-for="hg in table.getHeaderGroups()" :key="hg.id">
                            <th v-for="header in hg.headers" :key="header.id" :data-col="header.column.id"
                                :class="[header.column.columnDef.meta?.className]">
                                {{ header.column.columnDef.header }}
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        <!-- Root rows only: RRowTreeTable renders its own children recursively -->
                        <template v-if="!loading && !noData">
                            <RRowTreeTable v-for="row in rootRows" :key="row.id" :row="row" :option="options"
                                :collapsed="collapsed" :detail-ids="detailOpen" :colspan="colspan"
                                :expanded="row.getIsExpanded()" @toggle-detail="toggleDetail"
                                @fn-row-on-click="(e, d, tr) => emits('fnRowOnClick', e, d, tr)"
                                @fn-row-on-hover="(e, d, tr) => emits('fnRowOnHover', e, d, tr)"
                                @fn-row-on-leave="(e, d, tr) => emits('fnRowOnLeave', e, d, tr)"
                                @fn-column-on-click="(e, d, tr, title) => emits('fnColumnOnClick', e, d, tr, title)">
                                <template v-for="col in renderCols" :key="col.title" #[renderTemplate(col)]="p">
                                    <slot :name="renderTemplate(col)" v-bind="p" />
                                </template>
                            </RRowTreeTable>
                        </template>

                        <tr v-if="!loading && noData" style="background-color: transparent;">
                            <td colspan="100%" class="text-center r-tree-table-no-data">
                                <div class="flex flex-col items-center">
                                    <RMessage :color="isEmpty(searching) ? 'red' : 'orange'"
                                        :icon="isEmpty(searching) ? 'ri-database-2-fill' : 'ri-search-2-line'"
                                        :message="isEmpty(searching) ? $t('data_not_found') : `${$t('no_results_for')}: ${searching}`" />
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="rty-loading-tree-table rty-rounded" v-if="waitTreeTableInit || loadingLocal"></div>

            <!-- <div class="transition-all absolute top-[1px] left-0 z-10 w-full px-1"
                v-if="waitTreeTableInit || loadingLocal">
                <UProgress size="xs" animation="carousel" />
            </div> -->

            <div class="rty-wait-tree-table-init" :class="options.hideColumnHeader ? 'hidden-header-column' : ''"
                v-if="waitTreeTableInit || loadingLocal"></div>
        </div>

        <div v-if="$slots.ShowDetailAfterTableOne">
            <slot name="ShowDetailAfterTableOne" />
        </div>

        <RTableFooter :options="options" :total="resultData?.length" :loading="loading"
            v-if="options.info || options.paging" />
    </div>
</template>

<script setup>
import { useTable, tableFeatures, rowExpandingFeature, createExpandedRowModel,
    columnVisibilityFeature
} from '@tanstack/vue-table'

const { t } = useI18n()
const toast = useToast()
const slots = useSlots()

const props = defineProps(['options', 'columns', 'localData', 'api', 'pk', 'parentId', 'keySearch', 'searchLocal'])
const emits = defineEmits(['mapData', 'fnRowOnClick', 'fnColumnOnClick', 'fnRowOnHover', 'fnRowOnLeave',
// 'reload'
])
const loading = defineModel('loading', { default: false })

const refContainerTable = ref(null)
const slotHeader = ['headerLeft', 'headerCenter', 'headerApplyFilter', 'headerRight']

// ---------- Options / props (same as OC) ----------
// responsive: false (default) | 'class' (tokens only) | 'auto' (tokens + collapse by priority on overflow)
const options = computed(() => ({
    isScroll: true,
    reload: true,
    searching: true,
    paging: false,
    info: true,
    hideColumnHeader: false,
    scrollY: 400,
    responsive: false,
    defaultExpanded: false,   // false (collapsed) | true (all open) | ['id1', 'id2'] (only these open)
    ...props.options
}))

const columns = computed(() => {
    const actionBTNs = [{ title: t('action'), data: null, className: 'min-width all', render: '#actions' }]
    return props.columns.concat(slots.actions ? actionBTNs : [])
})
const renderCols = computed(() => columns.value.filter((c) => c?.render))

const _localData = computed(() => (props.api ? [] : props.localData))
const localData = computed(() => props.api ? [] : toRows(props.localData))
const api = computed(() => props.api)
const pk = computed(() => isNotEmpty(props.pk) ? props.pk : 'Id')
const parentId = computed(() => isNotEmpty(props.parentId) ? props.parentId : 'ParentId')

// ---------- State ----------
const dataTemp = ref()
const searching = ref()
const resultData = ref()
const noData = ref(false)
const loadingLocal = ref(false)
const waitTreeTableInit = ref(false)
const keySearch = ref()
// const expanded = ref(true) // true = all expanded (initialState: 'expanded')
const initialExpanded = () => {
    const d = options.value.defaultExpanded
    if (d === true) return true
    if (Array.isArray(d)) return Object.fromEntries(d.map((id) => [String(id), true]))
    return {}
}
const expanded = ref(initialExpanded())

// ---------- Flat list -> tree ({ data, children }) ----------
const treeData = computed(() => {
    // const _list = resultData.value ?? []
    // const _nodes = new Map(list.map(item => [item[pk.value], { data: item, children: [] }]))
    const list = Array.isArray(resultData.value) ? resultData.value : []   // was: resultData.value ?? []
    const nodes = new Map(list.map(item => [item[pk.value], { data: item, children: [] }]))
    const roots = []
    list.forEach(item => {
        const pid = item[parentId.value]
        const node = nodes.get(item[pk.value])
        // same rule as OC: root = parent 0 / empty
        if (!pid) roots.push(node)
        else nodes.get(pid)?.children.push(node)
    })
    return roots
})

const toRows = (v) => {
    if (Array.isArray(v)) return v
    for (const k of ['data', 'Data', 'Items', 'items', 'rows', 'Rows']) {
        if (Array.isArray(v?.[k])) return v[k]
    }
    if (v != null && import.meta.dev) console.warn('[RTableTankTree] expected an array, got:', v)
    return []
}
// ---------- TanStack table ----------
const columnDefs = computed(() => columns.value.map((col, i) => ({
    id: `${col?.title ?? 'col'}-${i}`,
    header: col?.title,
    accessorFn: (row) => isNotEmpty(col?.data) ? row.data[col.data] : row.data,
    meta: col
})))

// v9: features + row models are registered explicitly (core row model is automatic)
const features = tableFeatures({
    rowExpandingFeature,
    columnVisibilityFeature,
    expandedRowModel: createExpandedRowModel(),
})

const table = useTable({
    features,
    autoResetExpanded: false,   // new
    get data() { return treeData.value },
    get columns() { return columnDefs.value },
    state: {
        get expanded() { return expanded.value }
    },
    onExpandedChange: (updater) => {
        expanded.value = typeof updater === 'function' ? updater(expanded.value) : updater
    },
    getRowId: (row) => String(row.data[pk.value]),
    getSubRows: (row) => row.children
})

// Root rows only (depth 0 is always present); children are rendered recursively by RRowTreeTable
const rootRows = computed(() => table.getRowModel().rows.filter((r) => r.depth === 0))
const colspan = computed(() => table.getVisibleLeafColumns().length)

// ---------- Responsive columns (same tokens as RTableTank) ----------
// className: all | none | never | min-width | min-/max-/not-<mobile-p|mobile-l|tablet-p|tablet-l|desktop>
// responsivePriority: lower = kept longer (default 10000)
const BP = [['mobile-p', 320], ['mobile-l', 480], ['tablet-p', 768], ['tablet-l', 1024], ['desktop', Infinity]]
const DETAIL_W = 36 // width the detail toggle adds once columns collapse

const collapsed = ref([])           // column ids hidden by the responsive pass
const detailOpen = ref(new Set())   // row ids whose detail row is open
const measuring = ref(false)
let seq = 0
const searchKeys = computed(() =>
    isNotEmpty(props.keySearch) ? props.keySearch : Object.keys(dataTemp.value?.[0] ?? {})
)

const tokens = (d) => String(d.meta?.className ?? '').split(/\s+/).filter(Boolean)
const firstId = computed(() => columnDefs.value[0]?.id)

// `never` and `hidden: true` are always off
const baseVis = computed(() => Object.fromEntries(
    columnDefs.value.filter((d) => d.meta?.hidden || tokens(d).includes('never')).map((d) => [d.id, false])
))

const bpIdx = (name) => BP.map(([n], j) => (n === name || n.startsWith(name + '-') ? j : -1)).filter((j) => j > -1)

async function recalc() {
    const el = refContainerTable.value
    const mode = options.value.responsive
    if (!mode) {
        collapsed.value = []
        table.setColumnVisibility(baseVis.value)
        return
    }
    if (!el?.offsetWidth) return

    const me = ++seq
    measuring.value = true
    collapsed.value = []
    table.setColumnVisibility(baseVis.value)
    await nextTick()
    if (me !== seq) return

    const w = {}
    el.querySelectorAll('thead th[data-col]').forEach((th) => (w[th.dataset.col] = th.offsetWidth))
    const cur = BP.findIndex(([, max]) => el.clientWidth <= max)
    const isAll = (d) => d.id === firstId.value || tokens(d).includes('all') // first column keeps the indenter

    const forced = (d) => tokens(d).some((k) => {
        if (k === 'none') return true
        const [, kind, name] = k.match(/^(min|max|not)-(.+)$/) ?? []
        const idx = kind ? bpIdx(name) : []
        if (!idx.length) return false
        return kind === 'min' ? cur < Math.min(...idx) : kind === 'max' ? cur > Math.max(...idx) : idx.includes(cur)
    })

    const shown = columnDefs.value.filter((d) => baseVis.value[d.id] !== false)
    const hide = new Set(shown.filter((d) => forced(d) && !isAll(d)).map((d) => d.id))

    if (mode === 'auto') {
        let width = shown.filter((d) => !hide.has(d.id)).reduce((s, d) => s + (w[d.id] ?? 0), 0)
        const avail = el.clientWidth - 2
        if (hide.size || width > avail) {
            width += DETAIL_W
            shown.filter((d) => !hide.has(d.id) && !isAll(d))
                .sort((a, b) =>
                    (b.meta?.responsivePriority ?? 1e4) - (a.meta?.responsivePriority ?? 1e4)
                    || columnDefs.value.indexOf(b) - columnDefs.value.indexOf(a))
                .forEach((d) => { if (width > avail) { hide.add(d.id); width -= w[d.id] ?? 0 } })
        }
    }

    collapsed.value = [...hide]
    table.setColumnVisibility({ ...baseVis.value, ...Object.fromEntries([...hide].map((id) => [id, false])) })
    measuring.value = false
}

const toggleDetail = (id) => {
    const s = new Set(detailOpen.value)
    s.has(id) ? s.delete(id) : s.add(id)
    detailOpen.value = s
}

let layoutTimer
const layout = () => {
    clearTimeout(layoutTimer)
    layoutTimer = setTimeout(recalc, 200)
}

// ---------- Lifecycle ----------
let ro
let lastW = 0
const onResize = () => calcHeight()

onMounted(async () => {
    calcHeight(true)
    resultData.value = isNotEmpty(api.value) ? await getData() : localData.value
    if (!isNotEmpty(api.value)) dataTemp.value = localData.value

    window.addEventListener('resize', onResize)

    // container width only (no height feedback loop)
    if (refContainerTable.value) {
        ro = new ResizeObserver(([e]) => {
            const w = Math.round(e.contentRect.width)
            if (w !== lastW) { lastW = w; layout() }
        })
        ro.observe(refContainerTable.value)
    }
    await nextTick()
    recalc()
})

onUnmounted(() => {
    controller?.abort()
    ro?.disconnect()
    clearTimeout(layoutTimer)
    window.removeEventListener('resize', onResize)
})

// ---------- Watchers ----------
watch(() => api.value?.filter, async (n) => {
    if (isNotEmpty(n)) {
        if (loading.value) return
        resultData.value = await getData()
    }
}, { deep: true })

// watch(localData, (n) => {
//     if (isNotEmpty(n)) {
//         resultData.value = n
//         dataTemp.value = n
//     }
// }, { deep: true })

watch(localData, (n) => {
    if (!isNotEmpty(n)) return
    dataTemp.value = n
    resultData.value = isNotEmpty(searching.value)
        ? searchData(searching.value.toLowerCase(), n, searchKeys.value)
        : n
}, { deep: true })

let firstData = true
watch(resultData, async (n) => {
    let firstData = true   // declare once, above the watcher
    detailOpen.value = new Set()
    if (isNotEmpty(n)) {
        noData.value = false
        // expanded.value = true
        // if (firstData) { expanded.value = true; firstData = false }   // only once
        // inside the watcher, in the isNotEmpty(n) branch:
        if (firstData) { expanded.value = initialExpanded(); firstData = false }
        await nextTick()
        calcHeight()
        recalc()
    } else {
        noData.value = true
        calcHeight(true)
    }
}, { deep: true, immediate: true })

// column structure / responsive mode changed
watch([() => columnDefs.value.map((d) => d.id).join('|'), () => options.value.responsive],
    () => nextTick(recalc))


watch(searching, (n) => {
    setTimeout(() => {
        resultData.value = isNotEmpty(n)
            ? searchData(n.toLowerCase(), dataTemp.value, keySearch.value ?? keySearch.value)
            : dataTemp.value
        expanded.value = isNotEmpty(n) ? true : initialExpanded()   // new
        loading.value = false
    }, 100)
})

// ---------- Search (keeps matched rows + their ancestors) ----------
function searchData(searchTerm, data, keys = []) {
    const mapById = new Map(data.map(item => [item[pk.value], item]))
    const matched = data.filter(item =>
        keys.some(key => item[key]?.toString().toLowerCase().includes(searchTerm))
    )

    const resultMap = new Map()
    const addWithAncestors = (item) => {
        if (resultMap.has(item[pk.value])) return
        resultMap.set(item[pk.value], item)
        const pid = item[parentId.value]
        if (pid && mapById.has(pid)) addWithAncestors(mapById.get(pid))
    }
    matched.forEach(addWithAncestors)

    return Array.from(resultMap.values()).sort((a, b) => a.OrderNumber - b.OrderNumber)
}

function clearSearch(s) {
    calcHeight(true)
    searching.value = s
    loading.value = true
}

function searchTable(s) {
    calcHeight(true)
    searching.value = s
    loading.value = true
}

async function __reload() { // with expose ,no emit
    calcHeight(true)
    if (loading.value) return
    resultData.value = await getData()
}

async function reload() {
    calcHeight(true)
    if (loading.value) return
    const keep = expanded.value
    resultData.value = await getData()
    await nextTick()
    expanded.value = keep

    // local data: re-apply the current localData (and search), nothing else
    if (!isNotEmpty(api.value)) {
        loading.value = true
        dataTemp.value = localData.value
        resultData.value = isNotEmpty(searching.value)
            ? searchData(searching.value.toLowerCase(), localData.value, searchKeys.value)
            : [...localData.value] // new array, so the resultData watcher fires
        setTimeout(() => { loading.value = false }, 150)
        return
    }

    // API data: same as OCTreeTable
    resultData.value = await getData()
}
// ---------- Data ----------
let controller
async function getData() {
    controller?.abort()
    try {
        loading.value = true
        waitTreeTableInit.value = true
        noData.value = false

        const dataApi = { ...api.value }
        dataApi.filter = { ...dataApi.filter, Search: isNotEmpty(searching.value) ? searching.value : '' }
        controller = new AbortController()

        const { data, error } = await useHttp(dataApi?.url, {
            method: dataApi?.method,
            signal: controller.signal,
            data: dataApi.filter
        })
        if (error.value) throw error.value

        let result = []
        if (isNotEmpty(data.value)) {
            result = dataApi?.where ? data.value[dataApi.where] : data.value
        }

        emits('mapData', result)

        // if (isNotEmpty(result?.data)) {
        //     if (!Array.isArray(result.data)) {
        //         noData.value = true
        //         return []
        //     }
        //     result = result.data
        // }

        if (isNotEmpty(result?.data) && !Array.isArray(result.data)) {
            noData.value = true
            return []
        }
        result = toRows(result)

        // if (!isNotEmpty(result)) noData.value = true

        if (!result.length) noData.value = true
        keySearch.value = isNotEmpty(props.keySearch) ? props.keySearch : result.length ? Object.keys(result[0]) : []
        dataTemp.value = result
        return result

        keySearch.value = isNotEmpty(props.keySearch) ? props.keySearch : isNotEmpty(result) ? Object.keys(result[0]) : []
        dataTemp.value = result
        return result
    } catch (e) {
        toast.add({ title: `${e}`, color: 'red' })
        noData.value = true
        return []
    } finally {
        loading.value = false
        setTimeout(() => { waitTreeTableInit.value = false }, 255)
    }
}

function renderTemplate(col) {
    return col?.render?.replace(/#/g, '') || ''
}

// ---------- Height ----------
function calcHeight() {
    const el = refContainerTable.value
    if (!el) return

    if (!options.value.isScroll) {
        if (isNotEmpty(options.value.scrollY)) {
            const h = `${options.value.scrollY}px`
            el.style.setProperty('height', h)
            el.style.setProperty('max-height', h)
            el.style.setProperty('min-height', h)
        }
        return
    }

    el.style.height = ''
    const offsetTop = el.getBoundingClientRect().top
    const h = window.innerHeight
        - (offsetTop + (options.value.info ? 67.5 : 20.5))
        - (options.value.hideColumnHeader === true ? 20 : 0)

    el.style.setProperty('height', `${h}px`)
    el.style.setProperty('max-height', `${h}px`)
    el.style.setProperty('min-height', `${options.value.scrollY}px`)
}

//---------- Measure the header and show the bar for local loads too-------
// const headH = ref(0)
// const showBar = computed(() => loading.value || waitTreeTableInit.value || loadingLocal.value)
// const measureHead = () => {
//     headH.value = options.value.hideColumnHeader
//         ? 0
//         : refContainerTable.value?.querySelector('thead')?.offsetHeight ?? 0
// }
// watch(showBar, measureHead, { flush: 'post' })
// onMounted(() => nextTick(measureHead))   // add inside your existing onMounted

// ---------- Expose ----------
const expandAll = () => table.toggleAllRowsExpanded(true)
const collapseAll = () => table.toggleAllRowsExpanded(false)
const container = () => refContainerTable.value

defineExpose({ reload, expandAll, collapseAll, calcHeight, container, responsive: recalc })
</script>

<style lang="scss">
.rty-wrapper-tree-table {
    &.parent-background {
        table.tree-table tbody tr.branch {
            background-color: #F6F6F6;
        }
    }

    .rt-progress {
        position: sticky;      // follows the header while the body scrolls
        top: 0;
        height: 0;             // takes no space, so there is no layout shift
        z-index: 6;            // above the loading overlay (z-index 5)
        pointer-events: none;

        > * {
            position: absolute;
            left: 0;
            right: 0;
            top: var(--rt-head-h, 0px);   // sits directly below the thead
        }
    }

    table.tree-table thead th {           // so the header and bar stay together when scrolling
        position: sticky;
        top: 0;
        z-index: 3;
        background: var(--bg-content);
    }


    table.tree-table {
        width: 100%;

        &.measuring {
            width: auto !important;
        }

        thead tr {
            font-size: 12px;

            th {
                position: relative;
                padding: 10px 30px 14px 10px;
                border-bottom: 1px solid var(--color-border-table);
                text-align: left;
                white-space: nowrap;
                transition: 0.5s ease-in-out;
            }
        }

        tbody tr {
            font-size: 13px;

            &:hover {
                background-color: rgba(0, 0, 0, 0.025);
            }

            td {
                position: relative;
                padding: 8px 10px;
                border-bottom: 1px solid var(--border-table);
                white-space: nowrap;

                &.r-tree-table-no-data {
                    border-bottom: 1px solid transparent !important;
                }
            }
        }

        div.indenter {
            width: 22px;
            height: 20px;
            position: relative;

            a {
                position: absolute;
                inset: 0;
                width: 22px;

                &::before {
                    position: absolute;
                    top: 50%;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    transform: translate(0, -50%);
                    display: block;
                    font-family: remixicon;
                    font-size: 20px;
                    line-height: 18px;
                    text-align: center;
                    color: rgba(0, 0, 0, 0.5);
                }

                &[title='Expand']::before {
                    content: "\ea6d";
                }

                &[title='Collapse']::before {
                    content: "\ea4d";
                }
            }
        }

        // responsive: toggle + detail row
        .rt-expand {
            display: inline-flex;
            align-items: center;
            padding: 0;
            margin-inline-end: 4px;
            border: 0;
            background: transparent;
            color: rgba(0, 0, 0, 0.5);
            font-size: 20px;
            line-height: 14px;
            cursor: pointer;
        }

        tr.child {
            &:hover {
                background-color: transparent;
            }

            td.child {
                padding: 0 10px;
                white-space: normal;
            }
        }

        ul.dtr-details {
            display: grid;
            grid-template-columns: max-content max-content minmax(0, 1fr); // title | colon | data
            column-gap: 10px;
            margin: 0;
            padding: 12px 10px;
            list-style: none;

            li {
                display: grid;
                grid-template-columns: subgrid;
                grid-column: 1 / -1;
                align-items: center;
                padding: 4px 0;
            }

            .dtr-title {
                color: var(--color-w-b-2);
                white-space: nowrap;
            }

            .dtr-colon {
                color: var(--color-w-b-2);
            }

            .dtr-data {
                min-width: 0;
                white-space: normal;
                overflow-wrap: anywhere;
            }
        }
    }

    .rty-wait-tree-table-init {
        position: absolute;
        // top: 52.5px;
        left: 0;
        width: 100%;
        // height: calc(100% - 52.5px);
        top: 56.5px; height: calc(100% - 56.5px); //so the overlay starts below the bar instead of covering it.
        overflow: hidden;
        z-index: 5;
        background: var(--bg-content);

        &.hidden-header-column {
            top: 0;
            height: 100%;
        }
    }

    .rty-loading-tree-table {
        position: absolute;
        inset: 0;
        overflow: hidden;
        z-index: 10;
        animation: show_loading 0.3s ease-in-out;
        background: #00000016;
        display: flex;
        justify-content: center;
        align-items: center;

        @keyframes show_loading {
            from { background: #00000000; }
            to { background: #00000016; }
        }
    }
}

.dark {
    .rty-wrapper-tree-table {
        &.parent-background table.tree-table tbody tr.branch {
            background-color: #373737;
        }

        table.tree-table {
            div.indenter a::before,
            .rt-expand {
                color: #dee2e6;
            }

            tbody tr:hover {
                background-color: rgba(255, 255, 255, 0.025);
            }
        }
    }
}

.min-width,
.minWidth {
    width: 1px;
    white-space: nowrap;
}
</style>