<template>
    <!-- OCTreeTable -->
    <div class="ocs-wrapper-tree-table relative">
        <div class="mb-2.5">
            <OCTableHeader :options="options" @search-table="searchTable" @clear-search="clearSearch" @reload="reload">
                <template v-for="slotName in slotHeader" #[slotName] :key="slotName" v-show="$slots[slotName]">
                    <slot :name="slotName" v-if="$slots[slotName]" />
                </template>
            </OCTableHeader>
        </div>

        <div class="relative">
            <div ref="refContainerTable" class="p-2.5 overflow-x-auto max-w-full ocs-rounded color-bg-content relative">
                <table ref="refTableJquery" class="tree-table">
                    <thead v-if="!options.hideColumnHeader">
                        <tr>
                            <template v-for="col in columns">
                                <th :class="[col?.className]">{{ col?.title }}</th>
                            </template>
                        </tr>
                    </thead>
                    <tbody>
                        <OCRowTreeTable v-if="!loading && !noData"
                            v-for="(item, i) in resultData?.filter(e => e[parentId] === 0)" :key="item[pk]"
                            :option="options" :columns="columns" :item="item" :customData="resultData" :pk="pk"
                            :parent-id="parentId" :index="index"
                            @fnRowOnClick="(e, rowData, row, title) => emits('fnRowOnClick', e, rowData, row, title)"
                            @fnRowOnHover="(e, rowData, row, title) => emits('fnRowOnHover', e, rowData, row, title)"
                            @fnRowOnLeave="(e, rowData, row, title) => emits('fnRowOnLeave', e, rowData, row, title)"
                            @fnColumnOnClick="(e, rowData, row, title) => emits('fnColumnOnClick', e, rowData, row, title)">
                            <template v-for="col in columns" :key="col?.title" #[renderTemplate(col)]="slotProps">
                                <slot :name="renderTemplate(col)" v-bind="slotProps" />
                            </template>
                        </OCRowTreeTable>

                        <tr v-if="!loading && noData" style="background-color: transparent ;">
                            <td colspan="100%" class="text-center oc-tree-table-no-data">
                                <div class="flex flex-col items-center">
                                    <OCMessage :color="isEmpty(searching) ? 'red' : 'orange'"
                                        :icon="isEmpty(searching) ? 'ri-database-2-fill' : 'ri-search-2-line'"
                                        :message="isEmpty(searching) ? $t('data_not_found') : `${$t('no_results_for')}: ${searching}`" />
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="ocs-loading-tree-table ocs-rounded" v-if="waitTreeTableInit || loadingLocal">
                <!-- <OCLoading :loading="true" /> -->
            </div>

            <div class="transition-all absolute top-[1px] left-0 z-10 w-full px-1"
                v-if="waitTreeTableInit || loadingLocal">
                <UProgress size="xs" animation="carousel" />
            </div>


            <div class="ocs-wait-tree-table-init" :class="options.hideColumnHeader ? 'hidden-header-column' : ''"
                v-if="waitTreeTableInit || loadingLocal"></div>

        </div>
        <div ref="refShowDetailAfterTBL1" v-if="$slots.ShowDetailAfterTableOne">
            <slot name="ShowDetailAfterTableOne" />
        </div>
        <OCTableFooter :options="options" :total="resultData?.length" :loading="loading"
            v-if="options.info || options.paging" />

    </div>
</template>

<script setup>
const { t } = useI18n();
const toast = useToast()

const props = defineProps(['options', 'columns', 'localData', 'api', 'pk', 'parentId', 'keySearch', 'searchLocal'])
const emits = defineEmits(['mapData', 'fnRowOnClick', 'fnRowOnHover', 'fnRowOnLeave'])
const loading = defineModel('loading', { default: false })

// Refs for DOM elements
const refContainerTable = ref(null)
const refTableJquery = ref(null)
const slotHeader = ['headerLeft', 'headerCenter', 'headerApplyFilter', 'headerRight']

// Computed Options
const searchLocal = computed(() => isNotEmpty(props.searchLocal))
const options = computed(() => {
    let defaultOption = {
        isScroll: true,
        reload: true,
        searching: true,
        paging: false,
        info: true,
        hideColumnHeader: false,
        scrollY: 400
    }
    return { ...defaultOption, ...props.options };
})

// Columns with Optional Actions
const columns = computed(() => {
    const actionBTNs = [{ title: t('action'), data: null, className: 'min-width all', render: '#actions' }];
    return props.columns.concat(useSlots().actions ? actionBTNs : []);
})

// Local Data or API Data
const localData = computed(() => (props.api ? [] : props.localData));
const api = computed(() => props.api)

// Primary Keys
const pk = computed(() => isNotEmpty(props.pk) ? props.pk : 'Id')
const parentId = computed(() => isNotEmpty(props.parentId) ? props.parentId : 'ParentId')

// State variables
const dataTemp = ref()
const searching = ref()
const resultData = ref()
const noData = ref(false)
const loadingLocal = ref(false)
const waitTreeTableInit = ref(false)
const isInitTable = ref(false)
// const kSearch = computed(() => props.keySearch ?? [])
const keySearch = ref()
// Load Data on Mount

mounted(async () => {
    calcHeight(true)

    resultData.value = isNotEmpty(api.value) ? await getData() : localData.value

    if (!isNotEmpty(api.value)) dataTemp.value = localData.value

    await nextTick();
    // console.log('--->> mounted >>')
    initTreeTable(true)
    window.addEventListener('resize', () => calcHeight());
})

onUnmounted(() => {
    // console.log('--->>> un mounted >>')
    // isInitTable.value = false;
    disableTable(true)
    window.removeEventListener('resize', () => calcHeight());
})

function fnRowOnClick(e, item) {
    emits('fnRowOnClick', e, item)
}

// Watchers
watch(() => api.value?.filter, async (n, o) => {
    // await disableTable()
    if (isNotEmpty(n)) {
        if (loading.value) return
        // if (isInitTable.value) {
        //     disableTable()
        // }
        // calcHeight(true)
        // console.log(n, '--->>> api isInit >>', isInitTable.value)
        resultData.value = await getData()
        //  await initTreeTable()
    }
}, { deep: true })

watch(localData, async (n, o) => {
    // await disableTable()
    if (isNotEmpty(n)) {
        // console.log('--->> local isInit >>', isInitTable.value)
        resultData.value = n
        //  await initTreeTable()
    }

}, { deep: true })

watch(resultData, async (n, o) => {
    setTimeout(async () => {
        if (isNotEmpty(n)) {
            // console.log('1 result isInit >>', isInitTable.value)
            await disableTable()
            noData.value = false
            if (loading.value) return
            // if (isInitTable.value) {
            //     disableTable()
            // }
            await nextTick();
            // console.log('2 result isInit >>', isInitTable.value)
            await initTreeTable()
            calcHeight()

        } else {
            noData.value = true
            calcHeight(true)
        }
    }, 100);

}, { deep: true, immediate: true })

watch(searching, async (n) => {
    // await disableTable()
    if (isNotEmpty(n)) {
        setTimeout(() => {
            const query = n.toLowerCase();
            resultData.value = searchData(query, dataTemp.value, keySearch.value)
            loading.value = false
        }, 100);
    } else {
        setTimeout(() => {
            resultData.value = dataTemp.value
            loading.value = false
        }, 100);
    }
    // if (searchLocal.value) {
    // } else {
    //     setTimeout(async () => {
    //         resultData.value = await getData()
    //     }, 100);
    // }


})
// query, dataTemp.value, keySearch.value
// searchTerm,data, keySearch
function searchData(searchTerm, data, keySearch) {
    // console.log('===>>>', searchTerm, data, keySearch)
    const lowerSearch = searchTerm.toLowerCase();

    // Map items by Id for quick lookup
    const mapById = new Map(data.map(item => [item.Id, item]));

    // Find all matching items
    const matched = data.filter(item =>
        keySearch.some(key => {
            const val = item[key];
            return val !== null && val !== undefined && val.toString().toLowerCase().includes(lowerSearch);
        })
    );

    // To store results including ancestors
    const resultMap = new Map();

    // Add matched items and their ancestors
    function addWithAncestors(item) {
        if (!resultMap.has(item.Id)) {
            resultMap.set(item.Id, item);
            if (item.ParentId && mapById.has(item.ParentId)) {
                addWithAncestors(mapById.get(item.ParentId));
            }
        }
    }

    matched.forEach(item => addWithAncestors(item));

    // Return array of results sorted by OrderNumber (optional)
    return Array.from(resultMap.values()).sort((a, b) => a.OrderNumber - b.OrderNumber);
}






// Clear Search and Reload Functions
async function clearSearch(s) {
    calcHeight(true)
    searching.value = s
    loading.value = true
}

async function searchTable(s) {
    calcHeight(true)
    searching.value = s
    loading.value = true
}

async function reload() {
    calcHeight(true)
    if (loading.value) return
    // await disableTable()
    resultData.value = await getData()
}

// get Data
let controller;
async function getData() {
    if (controller) controller.abort();
    try {
        loading.value = true
        waitTreeTableInit.value = true
        noData.value = false

        let dataApi = { ...api.value }

        dataApi.filter.Search = isNotEmpty(searching.value) ? searching.value : ''
        controller = new AbortController();
        console.log('controller >>>', controller)
        const { data, error } = await useHttp(dataApi?.url, {
            method: dataApi?.method,
            signal: controller.signal,
            data: dataApi?.filter ?? {}
        })

        if (error.value) throw error.value

        let result

        if (isNotEmpty(data.value)) {
            if (dataApi?.where) result = data.value[dataApi?.where]
            else result = data.value
        } else result = []

        // custom data everything return of array
        emits('mapData', result)

        if (isNotEmpty(result?.data)) {
            if (!Array.isArray(result.data)) {
                // alert('TreeTable: Data of array only ! Ex: result.data = [object]')
                noData.value = true
                return result = []
            } else {
                result = result.data
            }
        }

        if (!isNotEmpty(result)) {
            noData.value = true
        }
        keySearch.value = isNotEmpty(props.keySearch) ? props.keySearch : isNotEmpty(result) ? Object.keys(result[0]) : []
        dataTemp.value = result

        // console.log('get data >>>', result?.length)
        return result

    } catch (e) {
        toast.add({ title: `${e}`, color: "red" })
        noData.value = true
        return []

    } finally {
        loading.value = false;
        setTimeout(() => {
            waitTreeTableInit.value = false
        }, 255);
    }
}

// template render column
function renderTemplate(col) {
    return col?.render?.replace(/#/g, '')
}

// Adjust Height Calculation
function calcHeight(mounted = false) {
    // return
    if (!options.value.isScroll) {
        if (isNotEmpty(options.value.scrollY)) {
            refContainerTable.value?.style?.setProperty("height", `${options.value.scrollY}px`,)
            refContainerTable.value?.style?.setProperty("max-height", `${options.value.scrollY}px`)
            refContainerTable.value?.style?.setProperty("min-height", `${options.value.scrollY}px`);
        }
        return;
    }
    if (refContainerTable.value) {

        refContainerTable.value.style.height = "";
        let offsetTop = refContainerTable.value.getBoundingClientRect().top;
        let heightWhenLoading = window.innerHeight - (offsetTop + (options.value.info ? 67.5 : 20.5)) - (options.value?.hideColumnHeader == true ? 20 : 0); // Adjust for padding/margin if needed

        console.log(window.innerHeight, '===>>>', refContainerTable.value.getBoundingClientRect())
        refContainerTable.value.style.setProperty("height", `${heightWhenLoading}px`,)
        refContainerTable.value.style.setProperty("max-height", `${heightWhenLoading}px`)
        refContainerTable.value.style.setProperty("min-height", `${options.value.scrollY}px`);

    }
}

// Initialize Tree Table
async function initTreeTable() {
    if (!isNotEmpty(resultData.value)) return;

    const loadScriptOnce = (src) => {
        return new Promise((resolve, reject) => {
            if (document.querySelector(`script[src="${src}"]`)) {
                return resolve();
            }
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    };

    const loadStylesheetOnce = (href) => {
        return new Promise((resolve, reject) => {
            if (document.querySelector(`link[href="${href}"]`)) {
                return resolve();
            }
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.onload = resolve;
            link.onerror = reject;
            document.head.appendChild(link);
        });
    };

    const waitForTreeTable = (maxAttempts = 50, intervalMs = 100) => {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const interval = setInterval(() => {
                if (window.jQuery && $.fn.treetable) {
                    clearInterval(interval);
                    resolve();
                } else if (++attempts >= maxAttempts) {
                    clearInterval(interval);
                    reject(new Error('TreeTable plugin not loaded in time'));
                }
            }, intervalMs);
        });
    };

    try {
        await loadStylesheetOnce('https://cdnjs.cloudflare.com/ajax/libs/jquery-treetable/3.2.0/css/jquery.treetable.min.css');

        // Only load jQuery if it doesn't exist
        if (!window.jQuery) {
            await loadScriptOnce('https://code.jquery.com/jquery-3.7.1.min.js');
        }

        await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/jquery-treetable/3.2.0/jquery.treetable.min.js');
        await waitForTreeTable();

        isInitTable.value = true;

        if (!isNotEmpty(resultData.value)) {
            noData.value = true;
            return;
        }

        waitTreeTableInit.value = false

        $(refTableJquery.value).treetable({
            expandable: true,
            initialState: 'expanded',
            onNodeExpand: () => {
                requestAnimationFrame(() => calcHeight());
            },
            onNodeCollapse: () => {
                requestAnimationFrame(() => calcHeight());
            }
        });
        // console.log('--->>>> TreeTable initialized', copyWith(resultData.value)?.length);
    } catch (error) {
        isInitTable.value = false;
        console.error('Error initializing TreeTable:', error);
    }
}


// // Disable Tree Table
// async function disableTable(unMounted) {
//     if (!isNotEmpty(resultData.value)) return
//     if(refTableJquery.value){
// //         console.log(resultData.value,'--->> disabled >>',unMounted)
//         $(refTableJquery.value)?.treetable('destroy');
// //         // console.log('disable', unMounted)

//         // remove script and style cdn
//         if (unMounted) {
//             manageScripts('https://code.jquery.com/jquery-3.7.1.min.js', true);
//             manageScripts('https://cdnjs.cloudflare.com/ajax/libs/jquery-treetable/3.2.0/jquery.treetable.min.js');
//             manageStyles('https://cdnjs.cloudflare.com/ajax/libs/jquery-treetable/3.2.0/css/jquery.treetable.min.css');
//         }

//     }
// }

// Wait utility to ensure treetable is available
function waitUntil(conditionFn, timeout = 3000, interval = 50) {
    return new Promise((resolve, reject) => {
        const startTime = Date.now();
        const check = () => {
            waitTreeTableInit.value = true
            if (conditionFn()) { return resolve() };
            if (Date.now() - startTime > timeout) return reject(new Error("Timeout waiting for condition"));
            setTimeout(check, interval);
        };
        check();
    });
}

// Disable Tree Table
async function disableTable(unMounted) {
    if (!isNotEmpty(resultData.value)) return;

    if (refTableJquery.value) {
        try {
            // waitTreeTableInit.value = true
            // Wait until treetable is loaded
            await waitUntil(() => typeof $(refTableJquery.value).treetable === 'function');

            // console.log('--->> disabled >>', unMounted);
            $(refTableJquery.value).treetable('destroy');

            // Optionally remove scripts/styles if unmounted
            if (unMounted) {
                manageScripts('https://code.jquery.com/jquery-3.7.1.min.js', true);
                manageScripts('https://cdnjs.cloudflare.com/ajax/libs/jquery-treetable/3.2.0/jquery.treetable.min.js');
                manageStyles('https://cdnjs.cloudflare.com/ajax/libs/jquery-treetable/3.2.0/css/jquery.treetable.min.css');
            }

        } catch (error) {
            console.error('Failed to disable treetable:', error.message);
        }
    }
}


// Function to manage script elements: remove all or keep only one instance
function manageScripts(src, keepOne = false) {
    const scripts = document.querySelectorAll(`script[src="${src}"]`);

    if (keepOne && scripts.length > 1) {
        // Keep the first one and remove the rest
        scripts.forEach((script, index) => {
            if (index > 0) {
                script.parentNode.removeChild(script);
            }
        });
    } else if (!keepOne) {
        // Remove all instances
        scripts.forEach(script => script.parentNode.removeChild(script));
    }
}

// Function to manage link elements: remove all or keep only one instance
function manageStyles(href, keepOne = false) {
    const links = document.querySelectorAll(`link[href="${href}"]`);

    if (keepOne && links.length > 1) {
        // Keep the first one and remove the rest
        links.forEach((link, index) => {
            if (index > 0) {
                link.parentNode.removeChild(link);
            }
        });
    } else if (!keepOne) {
        // Remove all instances
        links.forEach(link => link.parentNode.removeChild(link));
    }
}


const expandAll = () => {
    if (isInitTable.value && refTableJquery.value) {
        $(refTableJquery.value).treetable('expandAll');
    }
};

const collapseAll = () => {
    if (isInitTable.value && refTableJquery.value) {
        $(refTableJquery.value).treetable('collapseAll');
    }
};

function container() {
    return refContainerTable.value
}

defineExpose({ reload, expandAll, collapseAll, calcHeight, container })

</script>



<style lang="scss">
.ocs-wrapper-tree-table {
    &.parent-background {
        table.tree-table {
            tbody tr {
                &.branch {
                    background-color: #F6F6F6;
                }
            }
        }
    }

    table.tree-table {
        width: 100%;

        thead {
            tr {
                font-size: 12px;

                th {
                    position: relative;
                    padding: 10px;
                    padding-right: 30px;
                    padding-bottom: 14px;
                    border-bottom: 1px solid var(--color-border-table);
                    text-align: left;
                    white-space: nowrap;
                    transition: 0.5s ease-in-out;
                }
            }
        }

        tbody {
            tr {
                font-size: 13px;

                td {
                    position: relative;
                    padding: 8px 10px;
                    border-bottom: 1px solid var(--border-table);
                    white-space: nowrap;

                    &.oc-tree-table-no-data {
                        border-bottom: 1px solid transparent !important;
                    }
                }
            }
        }

        tbody tr {
            &:hover {
                background-color: rgba(0, 0, 0, 0.025);
            }
        }

        span.indenter,
        div.indenter {
            width: 22px;

            a {
                position: relative;
                width: 22px;

                &::before {
                    height: 100%;
                    width: 100%;
                    position: absolute;
                    top: 50%;
                    left: 0;
                    z-index: 1;
                    font-family: remixicon;
                    color: rgba(0, 0, 0, 0.5019607843);
                    background-color: transparent;
                    box-shadow: unset;
                    font-size: 20px;
                    margin-top: 0px;
                    transform: translate(0, -50%);
                    border: unset;
                    display: block;
                    box-sizing: content-box;
                    text-align: center;
                    text-indent: 0;
                    line-height: 18px;
                }

                &[title='Expand'] {

                    &:before {
                        content: "\ea6d";
                    }

                }

                &[title='Collapse'] {
                    &:before {
                        content: "\ea4d";
                    }
                }


            }
        }
    }

    .ocs-wait-tree-table-init {
        &.hidden-header-column {
            top: 0;
            height: 100%;
        }

        position: absolute;
        top: 52.5px;
        left: 0;
        width: 100%;
        height: calc(100% - 52.5px);
        overflow: hidden;
        z-index: 5;
        transition: show_loading 0.3s ease-in-out;
        background: var(--bg-content);
    }

    .ocs-loading-tree-table {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        z-index: 10;
        animation: show_loading 0.3s ease-in-out;
        background: #00000016;
        display: flex;
        justify-content: center;
        align-items: center;

        @keyframes show_loading {
            from {
                background: #00000000;
            }

            to {
                background: #00000016;
            }
        }

        &.oc-hide-loader {
            pointer-events: none;
            background-color: transparent;
            visibility: hidden;
            z-index: -1;
        }

        &.oc-loader-fullscreen {
            position: fixed;
            width: 100vw;
            height: 100vh;
        }
    }
}


.dark {
    .ocs-wrapper-tree-table {
        &.parent-background {
            table.tree-table {
                tbody tr {
                    &.branch {
                        background-color: #373737;
                    }
                }
            }
        }

        table.tree-table {

            span.indenter,
            div.indenter {
                a {
                    &::before {
                        color: #dee2e6;
                    }
                }
            }

            tbody tr {
                &:hover {
                    background-color: rgba(255, 255, 255, 0.025);
                }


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