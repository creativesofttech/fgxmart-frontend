<template>
  <div class="page-container">
    <div class="page-header">
      <div><h1 class="title">Packaging Weight</h1><p class="description">Manage packaging weight for each cart weight range. All weights are in kg.</p></div>
      <button v-if="can('packaging-weights.create')" class="tw:btn tw:btn-primary" @click="openForm()">+ Add Packaging Weight</button>
    </div>
    <div v-if="loadError" class="tw:alert tw:alert-error" role="alert">{{ loadError }}<button class="tw:btn tw:btn-sm" @click="fetchRows()">Retry</button></div>
    <div class="tw:card content-card">
      <DataTable :columns="columns" :data="rows" :loading="loading" :pagination="pagination" :actions="can('packaging-weights.edit') || can('packaging-weights.destroy')" @page-change="fetchRows">
        <template #packaging_weight="{ value }">{{ Number(value) }} kg</template>
        <template #actions="{ row }">
          <div class="actions">
            <button v-if="can('packaging-weights.edit')" class="tw:btn tw:btn-ghost tw:btn-sm tw:btn-square" :aria-label="`Edit ${row.cart_weight}`" @click="openForm(row)"><Edit2 :size="17" /></button>
            <button v-if="can('packaging-weights.destroy')" class="tw:btn tw:btn-ghost tw:btn-sm tw:btn-square" :aria-label="`Delete ${row.cart_weight}`" @click="itemToDelete = row; showDelete = true"><Trash2 :size="17" /></button>
          </div>
        </template>
      </DataTable>
    </div>
    <Modal v-model="showForm" :title="editingId ? 'Edit Packaging Weight' : 'Add Packaging Weight'" width="500px" :close-disabled="saving">
      <form id="packaging-weight-form" class="weight-form" @submit.prevent="save">
        <div v-if="saveError" class="tw:alert tw:alert-error" role="alert">{{ saveError }}</div>
        <label>Cart Weight (kg)<input v-model.trim="form.cart_weight" class="tw:input" required maxlength="100" placeholder="e.g. 6-10 kg" /><span class="hint">Enter the cart weight range.</span></label>
        <label>Packaging Weight (kg)<input v-model="form.packaging_weight" class="tw:input" type="number" min="0.001" max="99999.999" step="0.001" required placeholder="e.g. 1" /></label>
      </form>
      <template #footer><button class="tw:btn tw:btn-ghost" :disabled="saving" @click="showForm = false">Cancel</button><button form="packaging-weight-form" type="submit" class="tw:btn tw:btn-primary" :disabled="saving">{{ saving ? 'Saving...' : 'Save' }}</button></template>
    </Modal>
    <ConfirmModal v-model="showDelete" title="Delete Packaging Weight" :message="`Delete the packaging weight for '${itemToDelete?.cart_weight}'?`" :loading="deleting" @confirm="remove" />
  </div>
</template>

<script setup>
import { Edit2, Trash2 } from 'lucide-vue-next'
import DataTable from '~/components/admin/ui/DataTable.vue'
import Modal from '~/components/admin/ui/Modal.vue'
import ConfirmModal from '~/components/admin/ui/ConfirmModal.vue'

definePageMeta({ layout: 'admin' })
const { can } = useAdminAuth()
const { success, error: toastError } = useAdminToast()
const rows = ref([]), pagination = ref(null), loading = ref(true), loadError = ref('')
const showForm = ref(false), editingId = ref(null), saving = ref(false), saveError = ref('')
const showDelete = ref(false), itemToDelete = ref(null), deleting = ref(false)
const form = reactive({ cart_weight: '', packaging_weight: '' })
const columns = [{ key: 'cart_weight', label: 'Cart Weight (kg)' }, { key: 'packaging_weight', label: 'Packaging Weight (kg)' }]
const errorMessage = err => {
  const data = err.data?.data || err.data || {}
  return Object.values(data.errors || {}).flat().join(' ') || data.message || 'Unable to save changes. Please try again.'
}
async function fetchRows(page = 1) {
  loading.value = true; loadError.value = ''
  try {
    const response = await $adminApi(`/packaging-weights?page=${page}`)
    rows.value = response.data || []
    pagination.value = { current_page: response.current_page, last_page: response.last_page, total: response.total, from: response.from, to: response.to }
    if (!rows.value.length && response.current_page > 1) await fetchRows(response.current_page - 1)
  } catch { loadError.value = 'Unable to load packaging weights.' } finally { loading.value = false }
}
function openForm(row) {
  editingId.value = row?.id || null
  form.cart_weight = row?.cart_weight || ''; form.packaging_weight = row?.packaging_weight ?? ''
  saveError.value = ''; showForm.value = true
}
async function save() {
  if (saving.value) return
  saving.value = true; saveError.value = ''
  try {
    await $adminApi(editingId.value ? `/packaging-weights/${editingId.value}` : '/packaging-weights', { method: editingId.value ? 'PUT' : 'POST', body: { ...form } })
    success(editingId.value ? 'Packaging weight updated.' : 'Packaging weight added.'); showForm.value = false
    await fetchRows(pagination.value?.current_page || 1)
  } catch (err) { saveError.value = errorMessage(err) } finally { saving.value = false }
}
async function remove() {
  if (deleting.value || !itemToDelete.value) return
  deleting.value = true
  try {
    await $adminApi(`/packaging-weights/${itemToDelete.value.id}`, { method: 'DELETE' })
    success('Packaging weight deleted.'); showDelete.value = false
    await fetchRows(pagination.value?.current_page || 1)
  } catch (err) { toastError(errorMessage(err)) } finally { deleting.value = false }
}
onMounted(() => fetchRows())
</script>

<style scoped>
.description { margin-top: 7px; font-size: 13px; color: #82778d; }
.weight-form { display: flex; flex-direction: column; gap: 20px; }
.weight-form label { display: flex; flex-direction: column; gap: 8px; font-size: 13px; font-weight: 600; }
.weight-form input { width: 100%; }
.hint { color: #82778d; font-size: 12px; font-weight: 400; }
.actions { display: flex; gap: 5px; }
</style>
