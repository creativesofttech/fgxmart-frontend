<template>
  <nav class="table-pagination" aria-label="Table pagination" :aria-busy="loading">
    <p class="pagination-info" aria-live="polite">{{ summary }}</p>
    <div v-if="lastPage > 1" class="pagination-controls">
      <button type="button" class="page-btn boundary-page" aria-label="Go to first page" :disabled="loading || currentPage === 1" @click="selectPage(1)"><ChevronsLeft :size="16" aria-hidden="true" /></button>
      <button type="button" class="page-btn direction-page" aria-label="Go to previous page" :disabled="loading || currentPage === 1" @click="selectPage(currentPage - 1)"><ChevronLeft :size="16" aria-hidden="true" /><span class="direction-label">Previous</span></button>
      <div class="page-numbers">
        <template v-for="item in pageItems" :key="item.key">
          <span v-if="item.page == null" class="page-ellipsis" aria-hidden="true">…</span>
          <button v-else type="button" class="page-btn number" :class="{ active: currentPage === item.page }" :aria-label="`Go to page ${item.page}`" :aria-current="currentPage === item.page ? 'page' : undefined" :disabled="loading" @click="selectPage(item.page)">{{ number(item.page) }}</button>
        </template>
      </div>
      <span class="mobile-page-indicator">Page <strong>{{ number(currentPage) }}</strong> of {{ number(lastPage) }}</span>
      <button type="button" class="page-btn direction-page" aria-label="Go to next page" :disabled="loading || currentPage === lastPage" @click="selectPage(currentPage + 1)"><span class="direction-label">Next</span><ChevronRight :size="16" aria-hidden="true" /></button>
      <button type="button" class="page-btn boundary-page" aria-label="Go to last page" :disabled="loading || currentPage === lastPage" @click="selectPage(lastPage)"><ChevronsRight :size="16" aria-hidden="true" /></button>
    </div>
  </nav>
</template>

<script setup>
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-vue-next'
const props = defineProps({ pagination: { type: Object, required: true }, loading: Boolean })
const emit = defineEmits(['page-change'])
const number = value => new Intl.NumberFormat('en-US').format(value)
const lastPage = computed(() => Math.max(1, Math.trunc(Number(props.pagination.last_page) || 1)))
const currentPage = computed(() => Math.min(lastPage.value, Math.max(1, Math.trunc(Number(props.pagination.current_page) || 1))))
const summary = computed(() => {
  const total = Math.max(0, Number(props.pagination.total) || 0)
  if (!total) return 'No entries'
  const { from, to } = props.pagination
  return from != null && to != null
    ? `Showing ${number(from)}–${number(to)} of ${number(total)} entries`
    : `${number(total)} ${total === 1 ? 'entry' : 'entries'}`
})
const pageItems = computed(() => {
  const last = lastPage.value, current = currentPage.value
  if (last <= 7) return Array.from({ length: last }, (_, i) => ({ key: i + 1, page: i + 1 }))
  const start = current <= 3 ? 2 : current >= last - 2 ? last - 3 : current - 1
  const end = current <= 3 ? 4 : current >= last - 2 ? last - 1 : current + 1
  const items = [{ key: 1, page: 1 }]
  if (start > 2) items.push({ key: 'before', page: null })
  for (let page = start; page <= end; page++) items.push({ key: page, page })
  if (end < last - 1) items.push({ key: 'after', page: null })
  items.push({ key: last, page: last })
  return items
})
const selectPage = page => {
  if (!props.loading && Number.isInteger(page) && page >= 1 && page <= lastPage.value && page !== currentPage.value) emit('page-change', page)
}
</script>

<style scoped>
.table-pagination { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px 24px; width: 100%; min-width: 0; padding: 18px 20px; background: var(--color-base-100, white); border-top: 1px solid var(--color-base-300, #e8e1ef); }
.pagination-info { flex: 1 0 auto; margin: 0; font-size: 12px; line-height: 1.5; color: #80718d; white-space: nowrap; font-variant-numeric: tabular-nums; }
.pagination-controls, .page-numbers { display: flex; align-items: center; gap: 4px; min-width: 0; }
.pagination-controls { flex-shrink: 0; margin-left: auto; }
.page-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; flex-shrink: 0; min-width: 34px; height: 34px; padding: 0 10px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: #655176; font-size: 12px; font-weight: 550; font-variant-numeric: tabular-nums; cursor: pointer; transition: background .15s, color .15s; }
.page-btn:hover:not(:disabled):not(.active) { background: #f2ecf8; color: #472580; }
.page-btn.active { background: var(--color-primary, #472580); border-color: var(--color-primary, #472580); color: var(--color-primary-content, white); font-weight: 650; }
.page-btn:focus-visible { outline: 2px solid var(--color-primary, #472580); outline-offset: 2px; }
.page-btn:disabled { opacity: .4; cursor: not-allowed; }
.page-btn.active:disabled { opacity: 1; }
.page-ellipsis { display: grid; place-items: center; width: 22px; color: #94849f; }
.boundary-page, .mobile-page-indicator { display: none; }
@media (max-width: 600px) {
  .table-pagination { flex-direction: column; align-items: stretch; padding: 14px 12px; gap: 12px; }
  .pagination-info { flex: none; text-align: center; font-size: 11px; }
  .pagination-controls { justify-content: center; margin-left: 0; gap: 2px; }
  .page-numbers, .direction-label { display: none; }
  .boundary-page { display: inline-flex; }
  .page-btn { min-width: 32px; width: 32px; height: 34px; padding: 0; }
  .mobile-page-indicator { display: inline; min-width: 0; margin-inline: 4px; font-size: 11px; text-align: center; white-space: nowrap; color: #80718d; font-variant-numeric: tabular-nums; }
  .mobile-page-indicator strong { color: #472580; font-weight: 650; }
}
</style>
