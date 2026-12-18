<template>
  <RTableTank
    ref="tableRef"
    v-model="selected"
    selected-pk="Id"
    :columns="columns"
    :data="employees"
    :options="{
      detailRow: true,            // enables the #detail row, one open at a time
      paging: true,
      searching: true,
      selectionBar: 'text',
      responsive: 'auto',
    }"
  >
    <!-- the trigger button lives in your own slot -->
    <template #actions="{ detailOpen, toggleDetail }">
      <button type="button" class="btn-detail" :class="{ active: detailOpen }"
              :aria-expanded="detailOpen" :aria-label="detailOpen ? 'Hide details' : 'Show details'"
              @click="toggleDetail">
        <i :class="detailOpen ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'"></i>
      </button>
    </template>

    <!-- the panel: any content -->
    <template #detail="{ rowData, close }">
      <div class="detail-head">
        <strong>{{ rowData.Name }}</strong>
        <button type="button" class="detail-close" aria-label="Close" @click="close">
          <i class="ri-close-line"></i>
        </button>
      </div>

      <table class="detail-table">
        <thead>
          <tr><th>Project</th><th>Tasks</th><th>Hours</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in rowData.Projects" :key="p.Name">
            <td>{{ p.Name }}</td><td>{{ p.Tasks }}</td><td>{{ p.Hours }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </RTableTank>

  <button type="button" @click="tableRef.closeDetail()">Close the open panel</button>
</template>

<script setup>
const tableRef = ref(null);
const selected = ref([]);

const columns = [
  { title: "Name",   data: "Name" },
  { title: "Role",   data: "Role" },
  { title: "Status", data: "Status" },
];

const employees = ref([
  { Id: 1, Name: "Anna", Role: "Dev", Status: "Available",
    Projects: [{ Name: "Alpha", Tasks: 24, Hours: 120 }, { Name: "Beta", Tasks: 9, Hours: 48 }] },
  { Id: 2, Name: "Fred", Role: "QA", Status: "On project",
    Projects: [{ Name: "Gamma", Tasks: 37, Hours: 210 }] },
]);
</script>

<style lang="scss" scoped>
.btn-detail {
  display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; cursor: pointer;
  &:hover { background: rgb(128 128 128 / .15); }
  &.active { background: var(--c-accent); color: #fff; }   // like the blue button in your image
}
.detail-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.detail-close { width: 28px; height: 28px; border-radius: 8px; cursor: pointer; &:hover { background: rgb(128 128 128 / .15); } }
.detail-table {
  width: 100%; border-collapse: collapse; font-size: 13px;
  th, td { padding: 8px 10px; text-align: left; border-bottom: 1px solid var(--c-border); }
  th { font-weight: 600; }
}
</style>