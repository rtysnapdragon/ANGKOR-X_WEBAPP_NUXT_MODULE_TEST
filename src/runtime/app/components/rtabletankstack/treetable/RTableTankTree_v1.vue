<template>
    <!-- RTableTankTree -->
    <div class="ocs-wrapper-tree-table relative">
        <div class="mb-2.5">
            <RTableHeader :options="options" @search-table="searchTable" @clear-search="clearSearch" @reload="reload">
                <template v-for="slotName in slotHeader" #[slotName] :key="slotName">
                    <slot :name="slotName" v-if="$slots[slotName]" />
                </template>
            </RTableHeader>
        </div>

        <div class="relative">
            <div ref="refContainerTable" class="p-2.5 overflow-x-auto max-w-full ocs-rounded color-bg-content relative">
                <table class="tree-table">
                    <thead v-if="!options.hideColumnHeader">
                        <tr v-for="hg in table.getHeaderGroups()" :key="hg.id">
                            <th v-for="header in hg.headers" :key="header.id"
                                :class="[header.column.columnDef.meta?.className]">
                                {{ header.column.columnDef.header }}
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        <template v-if="!loading && !noData">
                            <tr v-for="row in table.getRowModel().rows" :key="row.id"
                                :class="{ branch: row.getCanExpand() }" :data-tt-id="row.id" :data-tt-depth="row.depth"
                                @click="(e) => handleRowClick(e, row.original.data)"
                                @mouseover="(e) => handleRowHover(e, row.original.data)"
                                @mouseleave="(e) => handleRowLeave(e, row.original.data)">
                                <td v-for="(cell, ci) in row.getAllCells()" :key="cell.id"
                                    :class="[cell.column.columnDef.meta?.className, options.hideColumnHeader ? '!px-0' : '']"
                                    @click.stop="(e) => handleColumnClick(e, row.original.data, cell.column.columnDef.meta?.title)">
                                    <div class="flex items-center">
                                        <!-- Indenter (first column only) -->
                                        <div v-if="ci === 0" class="indenter shrink-0"
                                            :style="{ marginLeft: `${row.depth * 22}px` }">
                                            <a v-if="row.getCanExpand()" href="#"
                                                :title="row.getIsExpanded() ? 'Collapse' : 'Expand'"
                                                @click.prevent.stop="row.toggleExpanded()" />
                                        </div>

                                        <slot v-if="cell.column.columnDef.meta?.render"
                                            :name="renderTemplate(cell.column.columnDef.meta)"
                                            :cellData="cell.getValue()" :rowData="row.original.data"
                                            :row="row" :fnRowOnClick="handleRowClick"
                                            :fnColumnOnClick="handleColumnClick" :fnRowOnHover="handleRowHover"
                                            :fnRowOnLeave="handleRowLeave" />
                                        <span v-else>{{ cell.getValue() }}</span>
                                    </div>
                                </td>
                            </tr>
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

            <div class="ocs-loading-tree-table ocs-rounded" v-if="waitTreeTableInit || loadingLocal"></div>

            <div class="transition-all absolute top-[1px] left-0 z-10 w-full px-1"
                v-if="waitTreeTableInit || loadingLocal">
                <UProgress size="xs" animation="carousel" />
            </div>

            <div class="ocs-wait-tree-table-init" :class="options.hideColumnHeader ? 'hidden-header-column' : ''"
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
    columnVisibilityFeature ///<td v-for="(cell, ci) in row.getVisibleCells()" :key="cell.id">
} from '@tanstack/vue-table'

const { t } = useI18n()
const toast = useToast()
const slots = useSlots()

const props = defineProps(['options', 'columns', 'localData', 'api', 'pk', 'parentId', 'keySearch', 'searchLocal'])
const emits = defineEmits(['mapData', 'fnRowOnClick', 'fnColumnOnClick', 'fnRowOnHover', 'fnRowOnLeave'])
const loading = defineModel('loading', { default: false })

const refContainerTable = ref(null)
const slotHeader = ['headerLeft', 'headerCenter', 'headerApplyFilter', 'headerRight']

// ---------- Options / props (same as OC) ----------
const options = computed(() => ({
    isScroll: true,
    reload: true,
    searching: true,
    paging: false,
    info: true,
    hideColumnHeader: false,
    scrollY: 400,
    ...props.options
}))

const columns = computed(() => {
    const actionBTNs = [{ title: t('action'), data: null, className: 'min-width all', render: '#actions' }]
    return props.columns.concat(slots.actions ? actionBTNs : [])
})

const localData = computed(() => (props.api ? [] : props.localData))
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
const expanded = ref(true) // true = all expanded (initialState: 'expanded')

// ---------- Flat list -> tree ({ data, children }) ----------
const treeData = computed(() => {
    const list = resultData.value ?? []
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
    columnVisibilityFeature, //<td v-for="(cell, ci) in row.getVisibleCells()" :key="cell.id">
    expandedRowModel: createExpandedRowModel(),
})

const table = useTable({
    features,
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

// ---------- Lifecycle ----------
const onResize = () => calcHeight()

onMounted(async () => {
    calcHeight(true)
    resultData.value = isNotEmpty(api.value) ? await getData() : localData.value
    if (!isNotEmpty(api.value)) dataTemp.value = localData.value

    window.addEventListener('resize', onResize)
})

onUnmounted(() => {
    controller?.abort()
    window.removeEventListener('resize', onResize)
})

// ---------- Watchers ----------
watch(() => api.value?.filter, async (n) => {
    if (isNotEmpty(n)) {
        if (loading.value) return
        resultData.value = await getData()
    }
}, { deep: true })

watch(localData, (n) => {
    if (isNotEmpty(n)) {
        resultData.value = n
        dataTemp.value = n
    }
}, { deep: true })

watch(resultData, async (n) => {
    if (isNotEmpty(n)) {
        noData.value = false
        expanded.value = true
        await nextTick()
        calcHeight()
    } else {
        noData.value = true
        calcHeight(true)
    }
}, { deep: true, immediate: true })

watch(searching, (n) => {
    setTimeout(() => {
        resultData.value = isNotEmpty(n)
            ? searchData(n.toLowerCase(), dataTemp.value, keySearch.value)
            : dataTemp.value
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

async function reload() {
    calcHeight(true)
    if (loading.value) return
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

        if (isNotEmpty(result?.data)) {
            if (!Array.isArray(result.data)) {
                noData.value = true
                return []
            }
            result = result.data
        }

        if (!isNotEmpty(result)) noData.value = true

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

// ---------- Events (ignore clicks inside the expand/collapse indenter) ----------
const inIndenter = (e) => !!e.target.closest?.('.indenter')

function _handleRowHover(e, rowItem) {
    e.preventDefault()
    e.stopPropagation()
    emits('fnRowOnHover', e, rowItem, e.currentTarget)
}

function _handleRowLeave(e, rowItem) {
    e.preventDefault()
    e.stopPropagation()
    emits('fnRowOnLeave', e, rowItem, e.currentTarget)
}

function _handleRowClick(e, rowItem) {
    e.preventDefault()
    e.stopPropagation()
    if (inIndenter(e)) return
    emits('fnRowOnClick', e, rowItem, e.currentTarget)
}


const INTERACTIVE = 'input,label,button,select,textarea,a,[role="checkbox"],[role="button"]'
const isInteractive = (e) => !!e.target.closest?.(INTERACTIVE)

function handleRowHover(e, rowItem) {
    emits('fnRowOnHover', e, rowItem, e.currentTarget)
}
function handleRowLeave(e, rowItem) {
    emits('fnRowOnLeave', e, rowItem, e.currentTarget)
}
function handleRowClick(e, rowItem) {
    if (inIndenter(e) || isInteractive(e)) return
    emits('fnRowOnClick', e, rowItem, e.currentTarget)
}
function handleColumnClick(e, rowItem, title) {
    if (inIndenter(e) || isInteractive(e)) return
    emits('fnColumnOnClick', e, rowItem, e.currentTarget?.closest('tr'), title)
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

// ---------- Expose ----------
const expandAll = () => table.toggleAllRowsExpanded(true)
const collapseAll = () => table.toggleAllRowsExpanded(false)
const container = () => refContainerTable.value

defineExpose({ reload, expandAll, collapseAll, calcHeight, container })
</script>

<style lang="scss">
.ocs-wrapper-tree-table {
    &.parent-background {
        table.tree-table tbody tr.branch {
            background-color: #F6F6F6;
        }
    }

    table.tree-table {
        width: 100%;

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
    }

    .ocs-wait-tree-table-init {
        position: absolute;
        top: 52.5px;
        left: 0;
        width: 100%;
        height: calc(100% - 52.5px);
        overflow: hidden;
        z-index: 5;
        background: var(--bg-content);

        &.hidden-header-column {
            top: 0;
            height: 100%;
        }
    }

    .ocs-loading-tree-table {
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
    .ocs-wrapper-tree-table {
        &.parent-background table.tree-table tbody tr.branch {
            background-color: #373737;
        }

        table.tree-table {
            div.indenter a::before {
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