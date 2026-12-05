<template>
  <div class="page-container">
    <div class="page-header"><div><h1 class="title">{{ isZipcodes ? 'Zipcodes' : 'Countries' }}</h1><p class="directory-note">Managed in FGX Logistics. Changes appear after the next successful synchronization.</p></div><button type="button" class="tw:btn tw:btn-outline tw:btn-sm" :disabled="loading" @click="load(page)">Refresh view</button></div>
    <p class="directory-note">{{ syncedAt ? `Last synchronized: ${new Date(syncedAt).toLocaleString()}` : 'Waiting for the first successful synchronization.' }}</p>
    <div class="directory-filters">
      <input v-model="search" class="tw:input" type="search" :placeholder="isZipcodes ? 'Search zipcode or area' : 'Search country or code'" :aria-label="isZipcodes ? 'Search zipcode or area' : 'Search country or code'" />
      <AppSelect v-if="isZipcodes" v-model="countryId" :options="countries" placeholder="All countries" label="Country" />
      <AppSelect v-if="isZipcodes" v-model="active" :options="[{ id: '1', name: 'Active' }, { id: '0', name: 'Inactive' }]" placeholder="All statuses" label="Status" />
    </div>
    <p v-if="error" class="tw:alert tw:alert-error" role="alert">{{ error }} <button type="button" @click="load(page)">Retry</button></p>
    <div class="tw:card content-card">
      <DataTable :columns="columns" :data="rows" :loading="loading" :pagination="pagination" :actions="false" @page-change="load">
        <template #country="{ row }">{{ row.country?.name }} ({{ row.country?.code }})</template>
        <template #status="{ row }"><span class="tw:badge">{{ (isZipcodes ? row.is_active && row.country?.status : row.status) ? 'Active' : 'Inactive' }}</span></template>
        <template #coverage="{ row }">{{ row.is_metro ? 'Metro' : 'Remote' }}</template>
      </DataTable>
    </div>
  </div>
</template>

<script setup>
import DataTable from '~/components/admin/ui/DataTable.vue'
const props = defineProps({ resource: { type: String, required: true } })
const isZipcodes = computed(() => props.resource === 'zipcodes')
const rows = ref([]), countries = ref([]), pagination = ref(null), syncedAt = ref(null)
const loading = ref(false), error = ref(''), search = ref(''), countryId = ref(null), active = ref(null), page = ref(1)
const columns = computed(() => isZipcodes.value
  ? [{ key: 'country', label: 'Country', slot: 'country' }, { key: 'zipcode', label: 'Zipcode' }, { key: 'area', label: 'Area' }, { key: 'coverage', label: 'Coverage', slot: 'coverage' }, { key: 'status', label: 'Status', slot: 'status' }]
  : [{ key: 'name', label: 'Country' }, { key: 'code', label: 'Code' }, { key: 'logistics_country_id', label: 'Logistics ID' }, { key: 'status', label: 'Status', slot: 'status' }])
let version = 0, timer
const load = async (requestedPage = 1) => {
  const requestVersion = ++version
  page.value = requestedPage; loading.value = true; error.value = ''
  try {
    const query = new URLSearchParams({ page: String(requestedPage), per_page: '25' })
    if (search.value.trim()) query.set('q', search.value.trim())
    if (isZipcodes.value && countryId.value != null) query.set('country_id', String(countryId.value))
    if (isZipcodes.value && active.value != null) query.set('is_active', active.value)
    const response = await $adminApi(`/${props.resource}?${query}`)
    if (requestVersion !== version) return
    rows.value = response.data; syncedAt.value = response.synced_at
    if (response.countries) countries.value = response.countries
    pagination.value = { current_page: response.current_page, last_page: response.last_page, total: response.total, from: response.from, to: response.to }
  } catch { if (requestVersion === version) error.value = 'Unable to load the directory. Please retry.' }
  finally { if (requestVersion === version) loading.value = false }
}
watch([search, countryId, active], () => { ++version; clearTimeout(timer); timer = setTimeout(() => load(1), 250) })
onMounted(() => load())
onBeforeUnmount(() => { ++version; clearTimeout(timer) })
</script>

<style scoped>
.directory-note { color: #746181; font-size: 13px; margin-block: 12px; }
.directory-filters { display: flex; align-items: end; flex-wrap: wrap; gap: 16px; margin-bottom: 20px; }
.directory-filters > * { flex: 1; min-width: 200px; }
</style>
