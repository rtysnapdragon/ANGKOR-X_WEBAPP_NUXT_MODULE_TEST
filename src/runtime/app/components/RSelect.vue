<template>
        <!-- :search-input="props.localData?.keySearch" -->

  <div ref="refOCSelect" class="r-custom-select"
    :class="[variant, props.disabled ? 'disabled' : '', (multiple && selected?.length > 0) ? 'have-selected-value' : '']">
    <USelectMenu ref="refSelctMenu" v-model="selected"  v-model:open="isOpen" v-model:search-term="query" :ui="ui" trailingIcon="ri-arrow-down-s-line" class="r-select-menu-base" :arrow="arrow"
      :loading="isLoading" :placeholder="props.placeholder ? props.placeholder : $t('select')" :items="items" :virtualize="virtualize" :ignore-filter="isApi" :filter-fields="filterFields" @update:open="onOpen" 
      :search-input="props.searchInput ?? true" 
        :clear-search-on-close="true" trailing :required="true" :leadingIcon="leadingIcon"
      size="md" :disabled="props.disabled ?? false" :multiple="multiple" :by="pk" @update:modelValue="fnSelect" :class="fullWidth ? 'w-full' : 'w-[11/12]'">
      <template #default="{ modelValue,open,ui }" v-if="!multiple">
            {{ console.log("fnName(modelValue) ---------------- ",fnName(modelValue)) }}

        <slot name="iconLeading" v-if="$slots.iconLeading" />
        <slot v-if="$slots.leading && isNotEmpty(modelValue) && !modelValue.isDefault" name="leading" :data="modelValue" />
        
        <RTruncatedText :text="fnName(modelValue)" class="truncated-select text-[13px] flex-1 w-full text-left"
          v-else-if="isNotEmpty(modelValue) && !modelValue.isDefault && isEmpty(templateLeading?.labelKey || templateLeading?.labelKeyEn)" />
        <!-- <div v-else-if="isNotEmpty(modelValue) && !modelValue.isDefault && isEmpty(templateLeading?.labelKey || templateLeading?.labelKeyEn)"  class="flex-1 min-w-0">
          <RTruncatedText :text="$tBy({ en: modelValue.NameEnglish, km: modelValue.Name })" class="text-[13px] color-w-b-1" />
          </div> -->
        <RProfileInfo size="2xs" border="s" :src="modelValue[templateLeading.imagePath]"
          :errorType="templateLeading.imageType" :gender="modelValue[templateLeading?.gender]"
          v-else-if="isNotEmpty(modelValue) && !modelValue.isDefault && isNotEmpty(templateLeading) && isNotEmpty(templateLeading?.imagePath)">
          <template #title>
            <RTruncatedText :text="fnGenerateTextLabel(modelValue, templateLeading)" />
          </template>
        </RProfileInfo>

        <RViewInfo
          v-else-if="isNotEmpty(modelValue) && !modelValue.isDefault && isNotEmpty(templateLeading) && isEmpty(templateLeading?.imagePath)">
          <template #title>
            <RTruncatedText :text="fnGenerateTextLabel(modelValue, templateLeading)" />
          </template>
        </RViewInfo>

        <div v-else :class="[colorPlaceholder ? 'text-[--color-primary]' : 'opacity-[0.6] text-[12px]', 'line-clamp-1']">
          {{ placeholder ? placeholder : $t("please_select") }}
        </div>
      </template>

      <template #default="{ modelValue }" v-else>
        <slot name="iconLeading" v-if="$slots.iconLeading"></slot>
        <div v-if="selected?.length" class="nav-multiple-select">
          <div class="item" v-for="(item, index) in generateSelect(modelValue)" :key="index">
          <!-- <div class="item" v-for="(item, index) in generateSelect(modelValue?.selected)" :key="index"> -->

            <span v-if="$slots.leading && !(item?.isSelectAll || item?.isDefault)">
              <slot name="leading" :data="item"></slot>
            </span>
            <RTruncatedText :text="fnName(item)" class="text-[13px] color-w-b-1"
              v-else-if="!$slots.leading && isEmpty(templateLeading?.labelKey || templateLeading?.labelKeyEn)" />

            <RProfileInfo size="2xs" border="s" :src="item[templateLeading.imagePath]"
              :errorType="templateLeading.imageType" :gender="item[templateLeading?.gender]"
              v-else-if="!$slots.leading && isNotEmpty(templateLeading) && isNotEmpty(templateLeading?.imagePath)">
              <template #title>
                <RTruncatedText :text="fnGenerateTextLabel(item, templateLeading)" />
              </template>
              <!-- <template #subTitle><RTruncatedText :text="fnGenerateTextSubLabel(item, templateOption)" /></template> -->
            </RProfileInfo>

            <RViewInfo
              v-else-if="!$slots.leading && isNotEmpty(templateLeading) && isEmpty(templateLeading?.imagePath)">
              <template #title>
                <RTruncatedText :text="fnGenerateTextLabel(item, templateLeading)" />
              </template>
              <!-- <template #subTitle><RTruncatedText :text="fnGenerateTextSubLabel(item, templateOption)" /></template> -->
            </RViewInfo>

            <i v-if="!(item?.isSelectAll || item?.isDefault)" class="ri-close-circle-fill"
              @click.stop="fnRemoveMultiple(item)"></i>
          </div>
        </div>
        <div v-else :class="[colorPlaceholder ? 'text-[--color-primary]' : 'opacity-[0.6] text-[12px] ', 'line-clamp-1']">
          {{ placeholder ? placeholder : $t("please_select") }}
        </div>
      </template>

      <template #item="{ item,selected,index,ui }">
        <div v-if="item?.isSkeleton" class="r-select-skeleton">
          <USkeleton v-if="isNotEmpty(templateOption?.imagePath)" class="r-select-skeleton__avatar" />
          <div class="r-select-skeleton__lines">
            <USkeleton class="r-select-skeleton__line" :style="{ width: `${55 + ((index * 17) % 35)}%` }" />
            <USkeleton v-if="isNotEmpty(templateOption?.subLabelKey || templateOption?.subLabelKeyEn)"
              class="r-select-skeleton__line r-select-skeleton__line--sm" />
          </div>
        </div>
        <template v-else>
          <div v-if="multiple && item?.isSelectAll" class="select-clear-container">
            {{ labels.selectAll }}
          </div>

          <div v-if="multiple && item?.isDefault" class="select-clear-container">
            {{ labels.clear }}
          </div>

          <div v-if="!multiple && item?.isDefault"
            :class="[colorPlaceholder ? '' : 'opacity-[0.6] text-[12px]', 'flex items-center py-2 px-3.5 !w-full']">
            <span v-if="colorPlaceholder" class="p-3">{{ labels.all }}</span>
            <span v-else-if="clearSelect">{{ labels.clear }}</span>
          </div>

          <div v-if="$slots.option && !(item?.isDefault || item?.isSelectAll)"
            class="flex items-center py-2 px-3.5 !w-full">
            <slot name="option" :data="item"></slot>
          </div>

          <!-- <div v-else-if="!$slots.option && isEmpty(templateOption?.labelKey || templateOption?.labelKeyEn)"
            class="text-[13px] color-w-b-1 py-2 px-3.5">
            {{ fnName(item) }}
          </div> -->

          <div v-else-if="!$slots.option && isEmpty(templateOption?.labelKey || templateOption?.labelKeyEn)"
            class="r-select-row text-[13px] color-w-b-1 py-2 px-3.5">
            <RTruncatedText :text="fnName(item)" />
          </div>
          <div v-else-if="!$slots.option && isNotEmpty(templateOption) && !item?.isSelectAll && !item?.isDefault"
            class="r-select-row flex items-center py-2 px-3.5 !w-full">
            <RProfileInfo v-if="isNotEmpty(templateOption?.imagePath)" size="2xs" border="s"
              :src="item[templateOption.imagePath]" :errorType="templateOption.imageType"
              :gender="item[templateOption?.gender]">
              <template #title>
                <!-- {{ fnGenerateTextLabel(item, templateOption) }} -->
                <RTruncatedText class="r-select-truncate" :text="fnGenerateTextLabel(item, templateOption)" />
              </template>
              <template v-if="isNotEmpty(fnGenerateTextSubLabel(item, templateOption))" #subTitle>
                <RTruncatedText class="r-select-truncate r-select-sub" :text="fnGenerateTextSubLabel(item, templateOption)" />
              </template>
            </RProfileInfo>

            <RViewInfo v-else>
              <template #title>
                <!-- {{ fnGenerateTextLabel(item, templateOption) }} -->
                <RTruncatedText class="r-select-truncate" :text="fnGenerateTextLabel(item, templateOption)" />
              </template>
              <template v-if="isNotEmpty(fnGenerateTextSubLabel(item, templateOption))" #subTitle>
                <RTruncatedText class="r-select-truncate r-select-sub" :text="fnGenerateTextSubLabel(item, templateOption)" />
              </template>
            </RViewInfo>
          </div>
          <i v-if="!(item?.isDefault || item?.isSelectAll || item?.isSkeleton)"
            class="ri-check-line r-select-check" aria-hidden="true" />
        </template>
      </template>
      <!-- <template #trailing="{ item}">
        <button
          v-if="hasValue && isClearable"
          type="button"
          class="r-select-clear"
          @click.stop="clear"
        >
          <i class="ri-close-circle-line" />
        </button>

        <UIcon
          v-else
          name="ri-arrow-down-s-line"
          :class="[
            'r-select-arrow',
            { 'r-select-arrow--open': isOpen }
          ]"
        />
      </template> -->
      <template #trailing>
        <i v-if="isLoading" class="ri-loader-2-fill r-select-spin" aria-hidden="true" />
        <button v-else-if="hasValue && isClearable" type="button" class="r-select-clear" @click.stop="clear"><i class="ri-close-circle-line" /></button>
        <RIcon v-else name="ri-arrow-down-s-line" :class="['r-select-arrow',{ 'r-select-arrow--open': isOpen }]"/>
      </template>
      <!-- <template #empty>
        <button
          v-if="hasValue"
          type="button"
          class="r-select-clear"
          @click.stop="clear"
        >
          <i class="ri-close-circle-fill" />
        </button>

        <UIcon
          v-else
          name="ri-arrow-down-s-line"
          class="r-select-arrow"
        />
      </template> -->
    </USelectMenu>
  </div>
</template>

<script setup>
import _ from "lodash-es";
import { useInfiniteScroll } from "@vueuse/core";
import RProfileInfo from './RProfileInfo.vue'
import RViewInfo from './RViewInfo.vue'
import RTruncatedText from './RTruncatedText.vue'
function generateSelect(select) {
  if (isNotEmpty(select) || isNotEmpty(selected.value)) {
    const data = isNotEmpty(select) ? select : selected.value
    return data?.filter(e => !(e?.isDefault || e?.isSelectAll))
  }

  return []
}
const { t, locale } = useI18n();

//variable
const selected = defineModel({ default: undefined }); // required : if single select  of object but multiple of array required

const props = defineProps([
  "required",
  "localData",
  "api",
  "isNotAllowClear",
  "defaultSelect",
  "multiple",
  "selectIfOne",
  "searchInput",
  "disabled",
  "specificProp",
  "variant",
  "class",
  "placeholder",
  "selectType",
  "colorPlaceholder",
  "recordCountPropotyName",
  "clearSelect",
  'pk',
  'templateLeading',
  'templateOption',
  'isNotAllowRemoteSelect',
  'leadingIcon',
  'fullWidth',
  'arrow',
  'infiniteScroll', // API mode: load next page when scrolling to bottom (default true)
  'virtualize', // boolean | { estimateSize, overscan } for large lists
  'clear', // show clear button (default true)
  'lazy' // API mode: fetch list on first open (default true)
]);
const emit = defineEmits(["selected", "mapData", "onSearch", "onOpen"]);
const localData = computed(() => props.localData);
const selectType = computed(() => props.selectType || "");
const required = computed(() => props.required === "" || !!props.required);
// const hasSelectAll = computed(() => isNotEmpty(props.hasSelectAll));
const pk = computed(() => isNotEmpty(props.pk) ? props.pk : null);
const variant = computed(() => props.variant ?? "outline"); // Ex: variant = solid,outline,none
const placeholder = computed(() => props.placeholder ?? null);
const colorPlaceholder = computed(() => props.colorPlaceholder ?? false);
const fullWidth = computed(() => props.fullWidth ?? false);
const arrow = computed(() => props.arrow ?? true);
const recordCountPropotyName = computed(
  () => props.recordCountPropotyName ?? false
);
const clearSelect = computed(() => props.clearSelect ?? true);
const isOpen = ref(false)
const listData = ref([]);
const query = ref();
// const isLoading = ref(false);
const isLoading = defineModel("loading", { default: false });
const isLoadingMore = ref(false)            // infinite scroll appending
const SKELETON_ROWS = 5
const _skeletonRows  = (n, tag) =>
  Array.from({ length: n }, (_, i) => ({ isSkeleton: true, disabled: true, __sk: `${tag}${i}` }))
const skeletonRows = (n, tag) =>
  Array.from({ length: n }, (_, i) => ({ isSkeleton: true, disabled: true, __sk: `${tag}${i}` }));

const refOCSelect = ref();
const refSelctMenu = ref();
const totalRecord = ref();
const pages = ref(1);
const customFilter = computed(() => props.api?.filter ?? {});
// const nClass = computed(() => props?.class ?? "");
const defaultSelect = computed(
  () => props.defaultSelect === "" || (props.defaultSelect ?? false)
);
const selectIfOne = computed(
  () => props.selectIfOne === "" || (props.selectIfOne ?? false)
);
const apiUrl = computed(() => props.api?.url ?? ""); //sinh
const multiple = computed(() => props.multiple)
const templateLeading = computed(() => {
  const defautLeading = {
    valueKey:'',
    labelKey: '',
    labelKeyEn: '',
    labelKeyZh: '',
    imagePath: '',
    imageType: 'user',
    gender: '',
  }
  return { ...defautLeading, ...props.templateLeading }
})
const templateOption = computed(() => {
  const defautOption = {
    labelKey: '',
    labelKeyEn: '',
    labelKeyZh: '',
    subLabelKey: '',
    subLabelKeyEn: '',
    subLabelKeyZh: '',
    imagePath: '',
    imageType: 'user',
    gender: '',
  }
  return { ...defautOption, ...props.templateOption }
})

const isApi = computed(() => isNotEmpty(props.api));
const isClearable = computed(() => props.clear === "" || (props.clear ?? true));
const isInfinite = computed(() => props.infiniteScroll === "" || (props.infiniteScroll ?? true));
// API list is fetched on first open. Eager when lazy=false, or defaultSelect / selectIfOne need data at mount
const _isLazy = computed(() => (props.lazy === "" || (props.lazy ?? true)) && !defaultSelect.value && !selectIfOne.value);
const isLazy = computed(() => props.lazy === "" || (props.lazy ?? true));
const virtualize = computed(() => (props.virtualize === "" ? true : props.virtualize ?? false));
const isZh = computed(() => String(locale.value).startsWith("zh"));
const labels = computed(() =>
  isZh.value
    ? { selectAll: "---全选---", clear: "---清除---", all: "全部" }
    : locale.value == "km"
      ? { selectAll: "---ជ្រើសរើសទាំងអស់---", clear: "---សម្អាត---", all: "ទាំងអស់" }
      : { selectAll: "---Select All---", clear: "---Clear Selected---", all: "All" }
);
// USelectMenu v4 filters by `label` by default, our items use Name / NameEnglish / NameZh (or template keys)
const filterFields = computed(() => {
  if (isNotEmpty(localData.value?.keySearch)) return localData.value.keySearch;
  const t = templateOption.value;
  return ["Name", "NameEnglish", "NameZh", t.labelKey, t.labelKeyEn, t.labelKeyZh].filter(Boolean);
});
const searchResult = ref(null); // API search result, shown instead of listData while searching
const _items = computed(() => searchResult.value ?? listData.value);
// replaces: const items = computed(() => searchResult.value ?? listData.value)
const __items = computed(() => {
  const base = searchResult.value ?? listData.value
  if (!isApi.value || !isLoading.value) return base          // local mode untouched
  return isLoadingMore.value
    ? [...base, ...skeletonRows (2, 'more')]                     // keep rows, add 2 at the bottom
    : skeletonRows (SKELETON_ROWS, 'first')                      // first open / search / reload
})
// replaces: const items = computed(() => searchResult.value ?? listData.value)
const items = computed(() => {
  const base = searchResult.value ?? listData.value;
  // list is at the top here, so a new array is fine
  return isApi.value && isLoading.value && !isLoadingMore.value ? skeletonRows(SKELETON_ROWS, "first") : base;
});

function fnRemoveSkeletons() {
  const list = listData.value;
  for (let i = list.length - 1; i >= 0; i--) if (list[i]?.isSkeleton) list.splice(i, 1);
}

const isNotAllowRemoteSelect = computed(() => isNotEmpty(props.isNotAllowRemoteSelect))
// const multiple = computed(
//   () => props.multiple === "" || (props.multiple ?? false)
// );

onBeforeMount(() => {
  if (!multiple.value && typeof selected.value === 'object' && isEmpty(selected.value)) {
    // console.log(multiple.value, typeof selected.value, '===>>>', selected.value)
    selected.value = undefined
  }
})

// * props
//  - api = {
//            url:'',
//            method:'',
//            where:'', if data from api of obj. but we need from where property ex: where:'List'
//            filter:{} this object will do filter in api
//          }
//  - localData = {
//            data:[],
//            keySearch:[], ex: ['Name','NameEnglish']
//          }

// * Function
// + remoteSelect
// - 1: if select by api this object pass of property which has on model filter in api.
// ex: ref_Element.remoteSelect({Id:1})
// - 2: if select by exist data which we select by property.
// ex: ref_Element.remoteSelect({pk:'Code', Code:'0001'})
// ex: ref_Element.remoteSelect({pk:'Code', Code:['0001','0002']})
// + reload
// - 1: this function for reload list
// ex: ref_Element.reload()

const hasValue = computed(() => {
  if (props.multiple) {
    return Array.isArray(selected.value) && selected.value.length > 0
  }

  return selected.value != null &&
         selected.value !== '' &&
         !selected.value?.isDefault
})

let isDefaultApplied = false;
async function fnApplyDefaults(onlyIfEmpty = false) {
  if (isDefaultApplied || isEmpty(listData.value) || !(defaultSelect.value || selectIfOne.value)) return;
  if (onlyIfEmpty && isNotEmpty(selected.value)) return; // don't override a value set by v-model / remoteSelect
  isDefaultApplied = true;

  // ⬇ the existing "select value default first value" block, moved here unchanged
  // if (defaultSelect.value && isNotEmpty(listData.value)) {
  //   /* … */
  // }
  await fnSelectIfOne();
}

mounted(async () => {
  // console.log(selected.value, 'mounted select >>>', pk.value)
  // console.log('variant : ', variant.value)
  // if(refSelctMenu.value){
  //   console.log('===>>>',refSelctMenu.value)
  //   refSelctMenu.value?.onUpdate((val)=>{
  //     console.log('---->> select >>',val)
  //     emit("selected", selected.value)
  //   })
  // }
  if (isNotEmpty(props.api)) {
    // lazy (default): fetched on first open, see onOpen()
    if (!isLazy.value) await fnLoadFirst();
  } else {
    listData.value = [...fnMergeGroups(localData.value?.data ?? [])];
    emit("mapData", listData.value);

    // add item clear when hes props required
    if (!required.value && !multiple.value) {
      if (!props.isNotAllowClear) listData.value.unshift({ ...{ [pk.value]: "" }, isDefault: true }); // add for first only
    }
  }

  // // select value default first value
  // if (defaultSelect.value && isNotEmpty(listData.value)) {
  //   if (required.value || multiple.value) {
  //     // console.log(listData.value.filter((s) => s.IsCurrent));
  //     selected.value = !multiple.value
  //       ? selectType.value == "academicYear"
  //         ? listData.value.filter((s) => s.IsCurrent).length > 0
  //           ? listData.value.filter((s) => s.IsCurrent)[0]
  //           : listData.value[0]
  //         : listData.value[0]
  //       : [listData.value[0]];
  //   } else {
  //     if (isNotEmpty(props.specificProp)) {
  //       selected.value = listData.value.filter(
  //         (val) => val[props.specificProp]
  //       )[0];
  //     } else {
  //       selected.value = listData.value[1];
  //     }
  //   }
  // }
  await fnApplyDefaults();
  // await fnSelectIfOne();
  // $(".i-heroicons:chevron-down-20-solid").parent().css("padding", "unset"); /// Override drop down style
});

// onUnmounted(()=>{
//   selected.value = undefined
// })
function _onOpen(open) {
  if (open) {
    isLoadMoreEnd = false;
    if (isApi.value) fnLoadFirst(); // no-op when already loaded
  }
  emit('onOpen', selected.value)
}
async function onOpen(open) {
  if (open) {
    isLoadMoreEnd = false;
    if (isApi.value) {
      await fnLoadFirst();            // no-op once loaded
      await fnApplyDefaults(true);    // default-select / select-if-one, applied on first open
    }
  }
  emit('onOpen', selected.value)
}
function fnSetSelected(data) {
  selected.value = copyWith(data)
  // refSelctMenu.value?.onUpdate(copyWith(data))
}

function fnSelect(s) {
  if (isNotEmpty(s) && !_.isEqual(s, selected.value)) {
    emit('selected', s)
    // console.log('===>> selected >>>', copyWith(s))

    if (multiple.value) {

      if (s?.some(e => e.isSelectAll)) {
        // console.log('isSelectAll >>', s?.some(e => e.isSelectAll))
        fnSetSelected(listData.value?.filter(e => !(e.isSelectAll || e.isDefault || fnIsStructural(e))))
      }

      if (s?.some(e => e.isDefault)) {
        fnSetSelected([])
        // console.log([], 'isDefault >>', s?.some(e => e.isDefault))
      }
    } else {
      if (s?.isDefault) selected.value = { ...{ [pk.value]: "" }, isDefault: true }
    }

    // console.log(copyWith(selected.value), '--- fnSelect >>>', copyWith(s))
  }

  if (isEmpty(s)) {
    if (multiple.value) {
      s = []
    } else {
      if (!required.value && !props.isNotAllowClear) {
       s = { ...{ [pk.value]: "" }, isDefault: true }  // add for first only
      }
    }
    // console.log('no data >>>', s)
    emit('selected', s)
  }
}


function fnRemoveMultiple(item) {
  fnSetSelected(selected.value?.filter(e => e[pk.value] != item[pk.value]))
}

// async function fnClearAll(e) {
//   e.preventDefault();
//   e.stopPropagation();
//   // fnSetSelected([])
// }

// async function fnSelectAll(e) {
//   e.preventDefault();
//   e.stopPropagation();
//   // setTimeout(() => {
//   //   console.log('==>>>>>',listData.value?.filter(e => !(e.isSelectAll || e.isDefault)))
//   //   fnSetSelected(listData.value?.filter(e => !(e.isSelectAll || e.isDefault)))
//   // }, 100);
// }

async function fnSelectIfOne() {
  // auto select when data one only
  if (selectIfOne.value && isNotEmpty(listData.value)) {
    selected.value =
      !multiple.value && listData.value.length == 2
        ? props.isNotAllowClear
          ? listData.value[0]
          : listData.value[1]
        : listData.value[0];

    // console.log('====>>>', selected.value)
    // if ((required.value || multiple.value) && listData.value.length == 2) {
    //   selected.value = !multiple.value ? listData.value[0] : [listData.value[0]];
    // }
  } else if (listData.value.length == 2 && defaultSelect.value) {
    selected.value = props.isNotAllowClear
      ? listData.value[0]
      : listData.value[1];
    if (selectType.value == "academicYear") {
      var currentAcademicYear = listData.value.filter((s) => s.IsCurrent);
      if (currentAcademicYear.length > 0)
        selected.value = currentAcademicYear[0];
    }
  } else {
    if (
      defaultSelect.value &&
      selectIfOne.value &&
      isNotEmpty(listData.value)
    ) {
      selected.value = listData.value[1];
    }
  }
}

let oldFilter = customFilter.value;
watch(() => customFilter, (newValue, oldValue) => {
  // read time reload api when has filter 
  // EX: :api="{ url: 'api/customer/basic/list', method: 'POST',filter : moreFilter }" (moreFilter of ref)
  if (!deepEqual(oldFilter, customFilter.value)) {
    oldFilter = { ...customFilter.value };
    reload();
    selected.value = !multiple.value ? undefined : [];
  }
}, { deep: true });

// watch(selected, (n, o) => {
//   emit("selected", selected.value);
// }, { deep: true });

watch(apiUrl, (n) => {
  if (n) {
    reload();
    selected.value = !multiple.value ? undefined : [];
  }
});

watch(
  localData,
  (n) => {
    if (!props.api) {
      listData.value = [...fnMergeGroups(n?.data ?? [])];

      if (!required.value && !multiple.value && !n?.defaultSelect) {
        if (!props.isNotAllowClear) {
          listData.value.unshift({
            [pk.value]: '',
            isDefault: true
          });
        }
      }

      emit('mapData', listData.value);
    }
  },
  { deep: true, immediate: true }
);
// watch(localData, (n) => {
//   if (isNotEmpty(n)) {
//     listData.value = [...(n?.data ?? [])];
//     if (!multiple.value && !n.defaultSelect) {
//       if (!props.isNotAllowClear) listData.value.unshift({ ...{ [pk.value]: '' }, isDefault: true });
//     }
//   }
// }, { deep: true });

// const items = ref([])
// watchDebounced(query, async () => {
//     items.value = await search(query.value)
// }, { deep: true })

function deepEqual(obj1, obj2) {
  if (obj1 === obj2) return true;

  if (
    typeof obj1 !== "object" ||
    obj1 === null ||
    typeof obj2 !== "object" ||
    obj2 === null
  ) {
    return false;
  }

  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  if (keys1.length !== keys2.length) return false;

  for (const key of keys1) {
    if (!deepEqual(obj1[key], obj2[key])) return false;
  }

  return true;
}
function clear() {
  selected.value = multiple.value ? [] : undefined
  query.value = ''
}
function open() {
  isOpen.value = true
}
function close() {
  isOpen.value = false
}
function getSelected() {
  console.log('getSelected >>>', selected.value)
  return selected.value
}
function getMenuRef() {
  return refSelctMenu.value // was selectExpose() — same thing, exposed properly now
}

defineExpose({
  remoteSelect,
  reload,
  clear,
  open,
  close,
  getSelected,
  getMenuRef,
});

function selectExpose() {
  return refSelctMenu.value
}

async function remoteSelect(filter) {
  // console.log(filter);
  if (isNotAllowRemoteSelect.value) return
  if (filter.isFilter) filter = { ...filter, ...customFilter.value }; // is has property isFilter it marge filter in init
  const keyRemote = isNotEmpty(filter.pk) ? filter.pk : "Id";
  if (isNotEmpty(props.api)) {
    let listSelect = await getData(filter, true);
    // console.log(listSelect);
    if (isNotEmpty(keyRemote)) {
      // select by client side
      if (isEmpty(listSelect)) return;
      if (!multiple.value) {
        // selected.value = listSelect.find((d) => d[keyRemote] == filter[keyRemote]);
        fnSetSelected(listSelect?.find((d) => d[keyRemote] === filter[keyRemote]))
        // single select
      } else {
        // selected.value = listSelect.filter((d) => filter[keyRemote].includes(d[keyRemote]));
        fnSetSelected(listSelect?.filter((d) => filter[keyRemote]?.includes(d[keyRemote])))
        // multiple select
      }
    } else {
      if (!multiple.value) {
        // selected.value = isNotEmpty(listSelect) ? listSelect[0] : undefined;
        fnSetSelected(isNotEmpty(listSelect) ? listSelect[0] : {})
        // single select
      } else {
        // selected.value = isNotEmpty(listSelect) ? listSelect : []; // multiple select
        fnSetSelected(isNotEmpty(listSelect) ? listSelect : [])
      }
    }
  } else if (isNotEmpty(props.localData?.data)) {
    setTimeout(() => {
      if (isEmpty(listData.value)) return;
      if (!multiple.value) {
        // selected.value = listData.value.find((d) => d[keyRemote] == filter[keyRemote]);
        fnSetSelected(listData.value.find((d) => d[keyRemote] === filter[keyRemote]))
        // single select
      } else {
        // selected.value = listData.value.filter((d) => filter[keyRemote].includes(d[keyRemote]));
        fnSetSelected(listData.value.filter((d) => filter[keyRemote].includes(d[keyRemote])))
        // multiple select
      }
    }, 1000);
  }
}
let isLoaded = false; // first page of API list fetched
let isLoadMoreEnd = false; // infinite scroll: nothing more to load (end / error) until reload or reopen

function fnSetTotalRecord() {
  const last = listData.value[listData.value.length - 1];
  const key = recordCountPropotyName.value;
  totalRecord.value = key
    ? last?.[key]
    : isNotEmpty(last?.RecordCounts)
      ? last?.RecordCounts
      : last?.RecordCount;
}

// first page. Called on first open (lazy) or on mount (eager)
async function fnLoadFirst() {
  if (isLoaded || !isApi.value) return;
  isLoaded = true;
  pages.value = 1;
  isLoadMoreEnd = false;
  listData.value = await getData({ Pages: 1, Records: 10 });
  if (isEmpty(listData.value)) isLoaded = false; // failed / empty -> try again on next open
  fnSetTotalRecord();
}

async function reload() {
  pages.value = 1;
  isLoadMoreEnd = false;
  searchResult.value = null;
  // lazy + closed: nothing to refresh now, list is fetched again on next open
  if (isApi.value && isLazy.value && !isOpen.value) {
    isLoaded = false;
    listData.value.splice(0, listData.value.length);
    return;
  }
  setTimeout(async () => {
    if (isNotEmpty(listData.value))
      listData.value.splice(0, listData.value.length); // remove all item. it is can't assign = [] //old code
    listData.value.push(...(await getData({ Pages: 1, Records: 10 }))); // push new data //old
    isLoaded = isNotEmpty(listData.value);
    fnSetTotalRecord();
    await fnSelectIfOne();
  }, 500);
}

// infinite scroll (VueUse) on the USelectMenu viewport, enabled by prop `infiniteScroll` (API mode)
const isSearching = computed(() => !!String(query.value ?? "").trim());
function fnCanLoadMore() {
  return (
    isApi.value && isInfinite.value && isLoaded && !isLoadMoreEnd &&
    !isLoading.value && !isSearching.value && pages.value * 10 < totalRecord.value
  );
}
async function fnLoadMore() {
  if (!fnCanLoadMore()) return;
  pages.value++;
  isLoadingMore.value = true
  let moreData
  // const moreData = await getData({ Pages: pages.value, Records: 10 });
  isLoadingMore.value = true;
  listData.value.push(...skeletonRows(2, "more")); // same array reference → no highlightFirstItem / no scroll jump
  try {
    moreData = await getData({ Pages: pages.value, Records: 10 });
  } finally {
    isLoadingMore.value = false;
    fnRemoveSkeletons(); // remove before the dedupe + push below
  }
  if (!Array.isArray(moreData) || moreData.length === 0) {
    pages.value--;
    isLoadMoreEnd = true;
    return;
  }
  const keyOf = (o) => (isNotEmpty(pk.value) && pk.value in o ? o[pk.value] : JSON.stringify(o));
  const existing = new Set(listData.value.map(keyOf));
  const uniqueNewItems = moreData.filter((item) => !existing?.has(keyOf(item)));
  if (uniqueNewItems.length > 0) listData.value.push(...uniqueNewItems);
  else isLoadMoreEnd = true;
}
useInfiniteScroll(
  computed(() => refSelctMenu.value?.viewportRef),
  fnLoadMore,
  { distance: 40, canLoadMore: fnCanLoadMore }
);

// API search (USelectMenu filter is off in API mode via ignore-filter)
let searchTimer;
watch(query, (val) => {
  if (!isApi.value || !(props.searchInput ?? true)) return;
  emit("onSearch", val);
  clearTimeout(searchTimer);
  const term = String(val ?? "").trim();
  // if (!term) {
  //   searchResult.value = null;
  //   if (!isLoaded) fnLoadFirst();
  //   return;
  // }
  if (!term) { searchResult.value = null; return; }   // list is loaded by onOpen only
  if (!isOpen.value) return;                          // no search request while closed
  searchTimer = setTimeout(async () => {
    const res = await getData({ Search: term });
    if (String(query.value ?? "").trim() === term) searchResult.value = res;
  }, 300);
});

// groups (T[][]) -> one flat list, groups divided by { type: 'separator' } (USelectMenu v4 item types)
function fnMergeGroups(data) {
  if (!Array.isArray(data) || !data.length || !data.every(Array.isArray)) return data;
  return data.flatMap((group, i) => (i ? [{ type: "separator" }, ...group] : group));
}
function _fnIsStructural(e) {
  return e?.type === "label" || e?.type === "separator";
}
// extend the existing helper so Select All never picks skeleton rows
function fnIsStructural(e) {
  return e?.type === "label" || e?.type === "separator" || e?.isSkeleton === true;
}
let api = {
  url: "",
  method: "",
  where: "",
  filter: {},
};
//where is api return list from api as like : { data: [{}] } so where:'data'

const result = ref([]);
let controller;
async function getData(filter, isFromSelect = false) {
  if (isEmpty(apiUrl.value)) return [];
  let filters = { ...filter, ...customFilter.value }; // marge filter init
  isLoading.value = true;
  if (controller) controller.abort();
  controller = new AbortController();
  const current = controller
  const { data, error } = await useHttp(apiUrl.value, {
    method: props.api.method,
    controller: controller,
    data: !isFromSelect ? filters : filter,
  });
  if (error.value || isEmpty(data.value)) {
    // isLoading.value = false
    if (current === controller) isLoading.value = false
    return [];
  }
  if (data.value) {
    if (current === controller) isLoading.value = false
  }
  // let result;

  // mapping data select by where select property
  if (isNotEmpty(props.api?.where)) result.value = data.value[props.api?.where];
  else if (isNotEmpty(props.api?.subChild)) {
    if (data?.value.header.length > 0) {
      result.value = data?.value[props?.api?.subChild?.propFirst][props?.api?.subChild?.index][props?.api?.subChild?.propSecond];
      if (isNotEmpty(props.api.fixObjectValue)) {
        //This object should be the same with name for render to show in select
        result.value.unshift({ ...props.api.fixObjectValue });
      }
    } else result.value = copyWith([]);
  } else result.value = copyWith(data.value) ?? [];

  // custom data everything return of array
  emit("mapData", result.value);

  if (result.value?.data) {
    if (!Array.isArray(result.value?.data)) {
      alert("OCSelect: Data of array only !");
      return (result.value = copyWith([]));
    } else {
      result.value = copyWith(result.value?.data);
    }
  }

  result.value = fnMergeGroups(result.value); // support grouped items (T[][])

  // add item clear when hes props required
  if (!required.value && !isFromSelect && !multiple.value) {
    // console.log(listData.value)
    if (isEmpty(listData.value)) {
      if (!props.isNotAllowClear) result.value.unshift({ ...{ [pk.value]: '' }, isDefault: true }); // add for first only
    }
  }

  if (multiple.value) {
    result.value.unshift({ ...{ [pk.value]: 'clearAll' }, isDefault: true })
    result.value.unshift({ ...{ [pk.value]: 'selectAll' }, isSelectAll: true })
  }
  // console.log('==== get data>>>>',copyWith([...result.value, ...listData.value]))
  return result.value;
}

// const uiMenu = computed(() => {
//   return {
//     option: {
//       container: `flex items-center gap-1.5 min-w-full`,
//       padding: ''
//     },
//   }
// })

const ui = computed(() => {
  const defaultUI = {
    // container: "r-custom-select",
    base: `justify-between ui-select-base w-full color-bg-content rounded-[8px] ${props.multiple ? 'height-btn-select-all' : ''}`,
    // content:'min-w-fit',
    content: 'ui_rselect_content flex-1 min-w-0',
    leading: 'hidden',
    trailing: 'ui_rselect_trailing',
    group:'ui_rselect_group',
    empty:'',
    item:'ui_rselect_item',
    input:'!px-2.5 !py-2.5',
    ring: "",
    rounded: "",
    itemLabel: 'truncate',
    size: {},
    value: 'text-left flex-1',
    itemTrailing: 'ui_rselect_item_trailing', // hide selected check icon (single & multiple)
    itemTrailingIcon: 'ui_rselect_item_trailing',
    option: {
      active: "color-bg-wrapper",
      container: `flex items-center gap-1.5 w-full min-w-full`,
    },
    selectedIcon: {
      base: "!text-red-700",
    },
    leading: 'text-red-500',
    
    // icon: {
    //   base: "",
    //   loading: "!h-4 !w-4 ri-loader-4-line",
    //   leading: {
    //     wrapper: "absolute inset-y-0 start-0 flex items-center pr-custom",
    //   },
    //   trailing: {
    //     wrapper: "absolute inset-y-0 end-0 flex items-center",
    //     padding: {
    //       "2xs": "px-1",
    //       xs: "px-2.5",
    //       sm: "px-2.5",
    //       md: "px-2.5",
    //       lg: "px-3.5",
    //       xl: "px-3.5",
    //     },
    //   },
    // },
    arrow:'ui_rselect_arrow'
    // arrow: [
    //   'ui_rselect_arrow',
    //   { input: "", base:"ri-chevron-down", },
    // ],
  };

  if (isNotEmpty(props.class)) {
    defaultUI.base = `color-bg-content rounded-[8px] ${props.class}`;
    return defaultUI;
  } else return defaultUI;
});

// item name by locale: km -> Name, en -> NameEnglish, zh -> NameZh (falls back to previous behaviour)
function fnName(item) {
  if (isZh.value && isNotEmpty(item?.NameZh)) return item.NameZh
  return tBy({ en: item?.NameEnglish, km: item?.Name })
}
function fnGenerateTextLabel(data, template) {
  if (isZh.value && isNotEmpty(data?.[template.labelKeyZh])) return data[template.labelKeyZh]
  return tBy({ km: data[template.labelKey], en: data[template.labelKeyEn] })
}
function fnGenerateTextSubLabel(data, template) {
  if (isZh.value && isNotEmpty(data?.[template.subLabelKeyZh])) return data[template.subLabelKeyZh]
  return tBy({ km: data[template.subLabelKey], en: data[template.subLabelKeyEn] })
}
</script>

<style lang="scss">
.ui-select-base { // work
  //original
  width: 100%;
  min-width: fit-content !important;
  display: flex;
  justify-content: start;
  align-items: center !important;
  
  // new - auto full width without prop :fullWidth = true
  // width: 100% !important;
  // min-width: 0 !important;
  // max-width: 100%;
  // display: flex;
  // justify-content: start;
  // align-items: center !important;

//  display: flex !important; 
//   flex-direction: row !important;
//   justify-content: start !important;
//   align-items: center !important; 
//   overflow: hidden !important;
}

// .truncated-select{
//   padding-top: 7px !important;
// }

// .ui_rselect_content{
//   background: var(--bg-wrapper);
// }
.ui_rselect_content {
  z-index: 1000000000000000000000001 !important; // above modals
  background: var(--bg-wrapper);
}

.ui_rselect_trailing{
  display: flex !important; 
  flex-direction: row !important;
  justify-content: start !important;
  align-items: center !important; 
  overflow: hidden !important;
}

// .ui_rselect_item{
//   flex-shrink: 0 !important;
//   padding: 1px 5px !important;
//   border-radius: 5px !important;
// }
.ui_rselect_item {
  .r-select-check {
    display: none;
    position: absolute;            // the item is position: relative
    inset-inline-end: 12px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 16px;
    color: var(--color-primary);
    pointer-events: none;
  }

  &[data-state="checked"] {
    .r-select-check { display: inline-block; }
    > :not(.r-select-check) { padding-inline-end: 32px !important; } // names don't run under the icon
  }
}
// // If you want no highlight even on hover, with selection shown only by the check icon, use this strict version instead. It also removes the keyboard-navigation cue.
// .ui_rselect_item[data-highlighted] { color: var(--ui-text) !important; }
// .ui_rselect_item[data-highlighted]::before { background: transparent !important; }
// no check icon on selected item (single & multiple)
.ui_rselect_item_trailing{
  display: none !important;
}
.r-custom-select {
  &.have-selected-value {
    .height-btn-select-all {
      padding: 3px 40px 3px 2px;
    }

  }

  width: 100%;

  .height-btn-select-all {
    height: 100% !important;
  }

  .max-h-60 {
    max-height: 350px !important;
  }

  &.disabled {
    pointer-events: none !important;
    color: var(--color-w-b-2) !important;
    background: var(--r-b-disabled) !important;
    border-radius: 8px;
  }

  button {
    cursor: pointer;
    height: 38px !important; // This line determines the height
    box-shadow: unset !important;
    border: 1px solid var(--color-w-b-4);
    border-radius: 10px !important;
    
    &:focus {
      border: 1px solid var(--color-primary);
    }

    .pr-custom {
      padding-right: 22px;
    }
  }

  &.outline {
    outline-style: none;

    button {
      background: transparent !important;
    }
  }

  &.solidBackGround {
    outline-style: none;

    button {
      border: 1px solid transparent;
      background: var(--color-w-b-5) !important;
    }
  }

  &.solid {
    button {
      border: 1px solid transparent;

      //background: var(--bg-wrapper) !important;
      &:focus {
        border: 1px solid transparent;
        //background: var(--bg-wrapper) !important;
      }
    }
  }

  &.solid-content {
    button {
      border: 1px solid transparent;
      background: var(--bg-wrapper) !important;

      &:focus {
        border: 1px solid transparent;
        background: var(--bg-wrapper) !important;
      }
    }
  }

  &.none {
    button {
      background: transparent !important;
      border: 1px solid transparent;

      &:focus {
        border: 1px solid transparent;
      }
    }
  }

  ul {
    background: var(--bg-content) !important;
    border-radius: 8px;
    --tw-ring-color: var(--color-w-b-4) !important;
    animation: ani-bottom 0.25s ease-in-out;
    transform: translateY(0px);

    @keyframes ani-bottom {
      from {
        transform: translateY(6px);
        opacity: 0;
      }

      to {
        transform: translateY(0px);
        opacity: 1;
      }
    }

    &::-webkit-scrollbar {
      width: 7px;
      height: 7px;
    }

    &::-webkit-scrollbar-track {
      background: transparent;
      margin: 2px 0px;
    }

    &::-webkit-scrollbar-thumb {
      background-color: transparent;
      border: 2px solid var(--bg-content);
      background-color: var(--color-w-b-4) !important;
      border-radius: 50px;
    }

    // hover
    &::-webkit-scrollbar-thumb:hover {
      background-color: var(--color-w-b-3) !important;
    }

    input {
      background: var(--bg-content) !important;
      padding: 10px 16px;
      border-color: var(--color-w-b-4) !important;

      &:focus {
        border-bottom: 1px solid var(--color-w-b-4) !important;
      }
    }

    li {
      //padding: 8px 14px;
      border-radius: 10px;
      cursor: pointer;

      &.bg-gray-100 {
        background: var(--bg-wrapper) !important;
      }

      &:hover {
        background: blue !important;
        // background: var(--bg-wrapper) !important;
      }

      .select-clear-container {
        display: flex;
        align-items: center;
        opacity: .6;
        padding: 8px 14px;
        width: 100% !important;
      }

      //  flex items-center opacity-[0.6] text-[12px] py-2 px-3.5 !w-full
    }
  }

  .nav-multiple-select {
    display: flex;
    flex-wrap: wrap;
    grid-gap: 6px;
    overflow: auto;
    max-height: 136px;

    .item {
      display: flex;
      grid-gap: 4px;
      border-radius: 8px;
      background: var(--bg-wrapper);
      color: var(--color-w-b-1);
      padding: 2px 5px 2px 8px;
      align-items: center;

      i {
        font-size: 14px;
        cursor: pointer;
        transition: 0.25s ease-in-out;
        color: var(--r-c-red);

        // &:hover {
        //   color: var(--color-primary);
        // }
      }
    }
  }
}

.r-select-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px !important;
  height: 20px !important;
  border: 0 !important;
  // background: var(--color-w-b-5) !important;
  cursor: pointer !important;
  color: var(--color-w-b-2) !important;
  transition: .2s;

  &:hover {
    color: var(--color-error);
  }

  i {
    font-size: 16px !important;
  }
}

.r-select-arrow {
  transition: transform .2s ease;

  &.r-select-arrow--open {
    transform: rotate(180deg);
  }
}

.ui_rselect_arrow{
  fill: var(--bg-wrapper, var(--ui-bg, #fff)) !important;
  stroke: var(--c-border, var(--ui-border, #e4e4e7)) !important;
  polygon { stroke: none; }
}
.r-select-row {
  min-width: 0;
  overflow: hidden;

  .r-profile-info { flex: 1 1 auto; min-width: 0; }
  .r-profile-info > :first-child { flex-shrink: 0; }
  .r-group-view {
    flex: 1 1 auto;
    min-width: 0;
    align-items: stretch !important;
    > * { min-width: 0; max-width: 100%; }   // RTooltip root (title/subtitle wrapper)
  }
  .r-title { min-width: 0; max-width: 100%; overflow: hidden; }
}

.r-select-truncate {
  display: block !important;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  -webkit-line-clamp: unset;
}

// mirrors RViewInfo's .r-sub-title, which doesn't apply to slot content
.r-select-sub {
  font-size: 11px;
  line-height: 11px;
  font-family: var(--font-400);
  color: var(--color-w-b-3);
}
@keyframes r-select-spin { to { transform: rotate(360deg); } }
.r-select-spin { display: inline-block; font-size: 16px; animation: r-select-spin .8s linear infinite; }
.r-select-skeleton {
  display: flex; align-items: center; gap: var(--sp-3); width: 100%; padding: 8px 14px; pointer-events: none;
  &__avatar { width: 24px; height: 24px; border-radius: var(--r-full); flex-shrink: 0; }
  &__lines { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  &__line { height: 10px; width: 70%; border-radius: var(--r-sm); &--sm { height: 8px; width: 40%; } }
}
</style>