<template>
  <div class="data-table-container">
    <div class="table-scroll" role="region" aria-label="Table data" tabindex="0">
      <table class="data-table tw:table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key" :style="{ width: col.width }">
              {{ col.label }}
            </th>
            <th v-if="actions" class="actions-header">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td :colspan="columnCount" class="loading-cell">
              Loading data...
            </td>
          </tr>
          <tr v-else-if="data.length === 0">
            <td :colspan="columnCount" class="empty-cell">
              No data available
            </td>
          </tr>
          <tr v-else v-for="(row, rowIndex) in data" :key="rowIndex">
            <td v-for="col in columns" :key="col.key">
              <slot :name="col.slot || col.key" :row="row" :value="row[col.key]">
                {{ row[col.key] }}
              </slot>
            </td>
            <td v-if="actions" class="actions-cell">
              <slot name="actions" :row="row"></slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <TablePagination v-if="pagination" :pagination="pagination" :loading="loading" @page-change="$emit('page-change', $event)" />
  </div>
</template>
<script setup>
import { computed } from 'vue'
import TablePagination from '~/components/admin/ui/TablePagination.vue'
const props = defineProps({
  columns: {
    type: Array,
    required: true,
  },
  data: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  actions: {
    type: Boolean,
    default: false
  },
  pagination: {
    type: Object,
    default: null
    // Expected: { current_page, last_page, total, from, to }
  }
})
defineEmits(['page-change'])
const columnCount = computed(() => {
  return props.columns.length + (props.actions ? 1 : 0)
})
</script>
<style scoped>
.data-table-container {
  width: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.data-table {
  width: 100%;
}
.data-table th, .data-table td {
  text-align: left;
}
.data-table th {
  white-space: nowrap;
}

.loading-cell, .empty-cell {
  text-align: center;
  padding: 3rem;
  color: #80718d;
}

.actions-header, .actions-cell {
  width: 120px;
  text-align: center;
}

.table-scroll { width: 100%; min-width: 0; overflow-x: auto; overscroll-behavior-inline: contain; }
.table-scroll:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px; }
</style>
