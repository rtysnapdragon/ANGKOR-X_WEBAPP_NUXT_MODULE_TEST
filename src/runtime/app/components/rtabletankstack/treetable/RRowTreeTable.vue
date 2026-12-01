<template>
  <!-- RRowTreeTable: renders one TanStack row, then its own children (recursive) -->
  <tr ref="refRowTr" :class="{ branch: row.getCanExpand() }" :data-tt-id="row.id" :data-tt-depth="row.depth"
    @click="(e) => onRowClick(e)" @mouseover="(e) => onRowHover(e)" @mouseleave="(e) => onRowLeave(e)">
    <td v-for="(cell, ci) in row.getVisibleCells()" :key="cell.id"
      :class="[meta(cell).className, option?.hideColumnHeader ? '!px-0' : '']"
      @click.stop="(e) => onColumnClick(e, meta(cell).title)">
      <div class="flex items-center">
        <!-- Indenter (first column only) -->
        <div v-if="ci === 0" class="indenter shrink-0" :style="{ marginLeft: `${row.depth * 22}px` }">
          <a v-if="row.getCanExpand()" href="#" :title="expanded ? 'Collapse' : 'Expand'"
            @click.prevent.stop="row.toggleExpanded()" />
        </div>

        <!-- Collapsed-columns toggle (responsive) -->
        <button v-if="ci === 0 && collapsed.length" type="button" class="rt-expand" :aria-expanded="detailOpen"
          @click.stop="emit('toggleDetail', row.id)">
          <i :class="detailOpen ? 'ri-arrow-down-s-line' : 'ri-arrow-right-s-line'" />
        </button>

        <slot v-if="meta(cell).render" :name="slotName(meta(cell))" :cellData="cell.getValue()" :rowData="data"
          :row="row" :fnRowOnClick="onRowClick" :fnColumnOnClick="onColumnClick" :fnRowOnHover="onRowHover"
          :fnRowOnLeave="onRowLeave" />
        <span v-else>{{ cell.getValue() }}</span>
      </div>
    </td>
  </tr>

  <!-- Detail row: columns hidden by the responsive pass -->
  <tr v-if="collapsed.length && detailOpen" class="child">
    <td class="child" :colspan="colspan">
      <ul class="dtr-details">
        <li v-for="cell in hiddenCells" :key="cell.id">
          <span class="dtr-title">{{ meta(cell).title }}</span>
          <span class="dtr-colon" aria-hidden="true">:</span>
          <span class="dtr-data">
            <slot v-if="meta(cell).render" :name="slotName(meta(cell))" :cellData="cell.getValue()" :rowData="data"
              :row="row" :fnRowOnClick="onRowClick" :fnColumnOnClick="onColumnClick" :fnRowOnHover="onRowHover"
              :fnRowOnLeave="onRowLeave" />
            <template v-else>{{ cell.getValue() }}</template>
          </span>
        </li>
      </ul>
    </td>
  </tr>

  <!-- Children: only in the DOM while this row is expanded -->
  <template v-if="expanded">
    <RRowTreeTable v-for="child in row.subRows" :key="child.id" :row="child" :option="option" :collapsed="collapsed"
      :detail-ids="detailIds" :colspan="colspan" :expanded="child.getIsExpanded()"
      @toggle-detail="(id) => emit('toggleDetail', id)"
      @fn-row-on-click="(...a) => emit('fnRowOnClick', ...a)"
      @fn-row-on-hover="(...a) => emit('fnRowOnHover', ...a)"
      @fn-row-on-leave="(...a) => emit('fnRowOnLeave', ...a)"
      @fn-column-on-click="(...a) => emit('fnColumnOnClick', ...a)">
      <template v-for="(_, name) in $slots" #[name]="p">
        <slot :name="name" v-bind="p" />
      </template>
    </RRowTreeTable>
  </template>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  row: { type: Object, required: true },          // TanStack row; row.original.data = your item
  option: Object,
  collapsed: { type: Array, default: () => [] },  // column ids hidden by the responsive pass
  detailIds: { type: Object, default: () => new Set() }, // row ids whose detail row is open
  colspan: { type: Number, default: 1 },
  // passed by the parent so this row re-renders when it is expanded / collapsed
  expanded: Boolean,
})

const emit = defineEmits(['fnRowOnClick', 'fnColumnOnClick', 'fnRowOnHover', 'fnRowOnLeave', 'toggleDetail'])

const refRowTr = ref()
const data = computed(() => props.row.original.data)
const detailOpen = computed(() => props.detailIds.has(props.row.id))

const meta = (cell) => cell.column.columnDef.meta ?? {}
const slotName = (m) => m?.render?.replace(/#/g, '') || ''

const hiddenCells = computed(() =>
  props.row.getAllCells().filter((c) => props.collapsed.includes(c.column.id) && meta(c).title)
)

// Never preventDefault: it would cancel native checkbox toggles inside cells.
const INTERACTIVE = 'input,label,button,select,textarea,a,[role="checkbox"],[role="button"]'
const skip = (e) => !!e.target.closest?.('.indenter, ' + INTERACTIVE)

function onRowHover(e) {
  emit('fnRowOnHover', e, data.value, refRowTr.value)
}

function onRowLeave(e) {
  emit('fnRowOnLeave', e, data.value, refRowTr.value)
}

function onRowClick(e) {
  if (skip(e)) return
  emit('fnRowOnClick', e, data.value, refRowTr.value)
}

function onColumnClick(e, title) {
  if (skip(e)) return
  emit('fnColumnOnClick', e, data.value, refRowTr.value, title)
}
</script>