export const useTablePagination = (items, pageSize = 25) => {
  const page = ref(1)
  const lastPage = computed(() => Math.max(1, Math.ceil(items.value.length / pageSize)))
  const currentPage = computed(() => Math.min(page.value, lastPage.value))
  const pagination = computed(() => ({
    current_page: currentPage.value,
    last_page: lastPage.value,
    total: items.value.length,
    from: items.value.length ? (currentPage.value - 1) * pageSize + 1 : null,
    to: items.value.length ? Math.min(currentPage.value * pageSize, items.value.length) : null,
  }))
  const rows = computed(() => items.value.slice((currentPage.value - 1) * pageSize, currentPage.value * pageSize))
  const setPage = value => { page.value = Math.max(1, Math.min(lastPage.value, Math.trunc(Number(value) || 1))) }
  watch(lastPage, () => setPage(page.value))
  return { rows, pagination, setPage }
}
