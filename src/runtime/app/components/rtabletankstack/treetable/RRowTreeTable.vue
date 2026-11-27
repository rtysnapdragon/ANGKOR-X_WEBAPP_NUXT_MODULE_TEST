<template>
  <!-- RRowTreeTable -->
  <tr ref="refRowTr" :data-tt-id="item[pk]" :data-tt-parent-id="item[parentId] === 0 ? null : item[parentId]"
    @click="(e) => handleRowClick(e, item, refRowTr)"  @mouseover="(e) => handleRowHover(e, item, refRowTr)" @mouseleave="(e) => handleRowLeave(e, item, refRowTr)">
    <template v-for="col in columns" :key="col?.title">
      <td :class="[col?.className, option.hideColumnHeader ? '!px-0' : '']"
        @click.stop="(e) => handleColumnClick(e, item, refRowTr, col?.title)">
        <slot v-if="col?.render" :name="getSlotName(col)" :cellData="isNotEmpty(col?.data) ? item[col.data] : item"
          :rowData="item" :row="refRowTr" :fnRowOnClick="handleRowClick" :fnColumnOnClick="handleColumnClick" :fnRowOnHover="handleRowHover" :fnRowOnLeave="handleRowLeave"/>
        <span v-else>{{ item[col?.data] }}</span>
      </td>
    </template>
  </tr>

  <!-- Recursive rendering of child rows -->
  <template v-for="(child, i) in customData.filter((e) => e[parentId] === item[pk])" :key="`${item[pk]}-${i}`">
    <RRowTreeTable :option="option" :columns="columns" :item="child" :customData="customData" :pk="pk"
      :parent-id="parentId" @fnRowOnClick="(e) => emit('fnRowOnClick', e, child)"
      @fnRowOnHover="(e, rowData, row) => emit('fnRowOnHover', e, rowData, row,)"
      @fnRowOnLeave="(e, rowData, row) => emit('fnRowOnLeave', e, rowData, row,)"
      @fnColumnOnClick="(e, rowData, row, title) => emit('fnColumnOnClick', e, rowData, row, title)">
      <template v-for="col in columns" :key="col?.title" #[getSlotName(col)]="slotProps">
        <slot :name="getSlotName(col)" v-bind="slotProps" />
      </template>
    </RRowTreeTable>
  </template>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  option: Object,
  columns: Array,
  item: Object,
  customData: Array,
  parentId: String,
  pk: String,
  index: Number
});

const emit = defineEmits(['fnRowOnClick', 'fnColumnOnClick','fnRowOnHover','fnRowOnLeave']);

const columns = computed(() => props.columns);
const item = computed(() => props.item);
const customData = computed(() => props.customData);
const index = computed(() => props.index);
const pk = computed(() => isNotEmpty(props.pk) ? props.pk : 'Id');
const parentId = computed(() => isNotEmpty(props.parentId) ? props.parentId : 'ParentId');
const option = computed(() => props.option);

const refRowTr = ref();

// const instance = getCurrentInstance();
function handleRowHover(e, rowItem, row){
  e.preventDefault();
  e.stopPropagation();
  emit('fnRowOnHover',e, rowItem, row)
}

function handleRowLeave(e, rowItem, row){
  e.preventDefault();
  e.stopPropagation();
  emit('fnRowOnLeave',e, rowItem, row)
}

function handleRowClick(e, rowItem, row) {
  e.preventDefault();
  e.stopPropagation();
  const collapse = document.querySelector(".indenter");
  if (collapse && !collapse.contains(e.target)) {
    // Remove the popover if the click is outside it
    // popover.remove();
    // document.removeEventListener("click", handleOutsideClick); // Clean up event listenerS
    // console.log('Clicking row', rowItem?.EnglishName, row);
    emit('fnRowOnClick', e, rowItem, row);
  }
}

function handleColumnClick(e, rowItem, row, title) {
  e.preventDefault();
  e.stopPropagation();
  const collapse = document.querySelector(".indenter");
  if (collapse && !collapse.contains(e.target)) {

    // console.log(title, 'Clicking col', rowItem, row);
    emit('fnColumnOnClick', e, rowItem, row, title);
    // if (!(instance?.vnode?.props?.onFnRowOnClick)) { }
  }
}

function getSlotName(col) {
  return col?.render?.replace(/#/g, '') || '';
}

function isNotEmpty(value) {
  return value !== null && value !== undefined && value !== '';
}
</script>

<style lang="scss"></style>