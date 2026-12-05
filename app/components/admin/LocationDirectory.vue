<template>
  <div class="page-container">
    <div class="page-header"><div><h1 class="title">{{ isZipcodes ? 'Zipcodes' : 'Countries' }}</h1><p class="directory-note">Managed in FGX Logistics. Updates refresh both countries and zipcodes.</p></div><div class="directory-actions"><button type="button" class="tw:btn tw:btn-outline tw:btn-sm" :disabled="loading" @click="load(page)">Refresh view</button><button v-if="can('countries.sync')" type="button" class="tw:btn tw:btn-primary tw:btn-sm" :disabled="startingSync || syncBusy" @click="startSync"><span v-if="startingSync || syncBusy" class="tw:loading tw:loading-spinner tw:loading-xs" aria-hidden="true" />{{ syncBusy ? 'Updating…' : startingSync ? 'Starting…' : 'Update Countries' }}</button></div></div>
    <p class="directory-note">{{ syncedAt ? `Last synchronized: ${new Date(syncedAt).toLocaleString()}` : 'Waiting for the first successful synchronization.' }}</p>
    <section v-if="syncRun" class="sync-panel" :class="`sync-${syncRun.status}`" :role="syncBusy ? 'status' : 'alert'" aria-live="polite" aria-atomic="true">
      <div class="sync-heading"><strong>{{ syncRun.status === 'queued' ? 'Update queued' : syncRun.status === 'running' ? 'Updating from FGX Logistics' : syncRun.status === 'succeeded' ? 'Update completed successfully' : 'Update could not be completed' }}</strong><span v-if="syncRun.status === 'running'">{{ syncRun.percent }}%</span></div>
      <p>{{ syncRun.message }}</p>
      <template v-if="syncBusy">
        <progress v-if="syncRun.status === 'running'" class="tw:progress tw:progress-primary sync-progress" :value="syncRun.percent" max="100" aria-label="Estimated update progress" />
        <p v-if="syncRun.status === 'queued'">The update normally starts within a minute. You can leave this page and return later.</p>
        <p v-else>{{ syncRun.countries_processed }} of {{ syncRun.countries_total }} countries checked · {{ Number(syncRun.zipcodes_processed).toLocaleString() }} zipcode areas fetched</p>
        <p v-if="syncRun.delayed" class="sync-warning">{{ syncRun.status === 'queued' ? 'The update is waiting longer than expected. Check that the server scheduler is running.' : 'This update is taking longer than expected. Progress will resume when the server responds.' }}</p>
        <p v-else-if="syncRun.estimated_remaining_seconds != null" class="sync-estimate">{{ syncRun.status === 'queued' ? 'Estimated processing time' : 'Estimated time remaining' }}: {{ formatDuration(syncRun.estimated_remaining_seconds) }}. This estimate may change.</p>
      </template>
      <p v-else-if="syncRun.status === 'succeeded'">{{ syncRun.countries_processed }} countries and {{ Number(syncRun.zipcodes_processed).toLocaleString() }} zipcode areas synchronized.</p>
    </section>
    <p v-if="syncError" class="tw:alert tw:alert-error" role="alert">{{ syncError }} <button type="button" @click="pollSync">Retry status</button></p>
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
const { can } = useAdminAuth()
const { success, error: toastError } = useAdminToast()
const isZipcodes = computed(() => props.resource === 'zipcodes')
const rows = ref([]), countries = ref([]), pagination = ref(null), syncedAt = ref(null)
const loading = ref(false), error = ref(''), search = ref(''), countryId = ref(null), active = ref(null), page = ref(1)
const columns = computed(() => isZipcodes.value
  ? [{ key: 'country', label: 'Country', slot: 'country' }, { key: 'zipcode', label: 'Zipcode' }, { key: 'area', label: 'Area' }, { key: 'coverage', label: 'Coverage', slot: 'coverage' }, { key: 'status', label: 'Status', slot: 'status' }]
  : [{ key: 'name', label: 'Country' }, { key: 'code', label: 'Code' }, { key: 'logistics_country_id', label: 'Logistics ID' }, { key: 'status', label: 'Status', slot: 'status' }])
let version = 0, timer
const syncRun = ref(null), startingSync = ref(false), syncError = ref('')
const syncBusy = computed(() => ['queued', 'running'].includes(syncRun.value?.status))
let syncTimer, disposed = false, pollVersion = 0
const formatDuration = seconds => seconds < 60 ? 'less than a minute' : `about ${Math.ceil(seconds / 60)} ${Math.ceil(seconds / 60) === 1 ? 'minute' : 'minutes'}`
const applySync = run => {
  const previous = syncRun.value
  syncRun.value = run
  if (previous?.id === run?.id && ['queued', 'running'].includes(previous?.status) && ['succeeded', 'failed'].includes(run?.status)) {
    if (run.status === 'succeeded') { success('Countries and zipcodes updated successfully.'); load(page.value) }
    else toastError(run.message)
  }
}
const schedulePoll = () => {
  clearTimeout(syncTimer)
  if (!disposed) syncTimer = setTimeout(pollSync, syncBusy.value ? 3000 : 15000)
}
const pollSync = async () => {
  const current = ++pollVersion
  try {
    const response = await $adminApi(`/${props.resource}/sync`)
    if (disposed || current !== pollVersion) return
    syncError.value = ''; applySync(response.data)
  } catch {
    if (!disposed && current === pollVersion) syncError.value = 'Unable to check update progress. The background update may still be running.'
  } finally { if (!disposed && current === pollVersion) schedulePoll() }
}
const startSync = async () => {
  if (startingSync.value || syncBusy.value) return
  startingSync.value = true; syncError.value = ''; ++pollVersion; clearTimeout(syncTimer)
  try {
    const response = await $adminApi('/countries/sync', { method: 'POST' })
    if (disposed) return
    applySync(response.data)
  } catch (err) {
    if (!disposed) syncError.value = err.data?.data?.message || err.data?.message || 'Unable to start the update. Please retry.'
  } finally { startingSync.value = false; schedulePoll() }
}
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
onMounted(() => { load(); pollSync() })
onBeforeUnmount(() => { disposed = true; ++version; ++pollVersion; clearTimeout(timer); clearTimeout(syncTimer) })
</script>

<style scoped>
.directory-note { color: #746181; font-size: 13px; margin-block: 12px; }
.directory-filters { display: flex; align-items: end; flex-wrap: wrap; gap: 16px; margin-bottom: 20px; }
.directory-filters > * { flex: 1; min-width: 200px; }
.directory-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.sync-panel { padding: 18px 20px; margin-bottom: 24px; border: 1px solid #d8cbea; border-radius: 14px; background: #f4eefb; color: #493268; }
.sync-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sync-panel p { margin: 9px 0 0; font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; }
.sync-progress { display: block; width: 100%; margin-top: 14px; }
.sync-succeeded { border-color: #b8dbc4; background: #eff9f2; color: #205d3b; }
.sync-failed { border-color: #e5bcc5; background: #fff2f5; color: #90384e; }
.sync-estimate { color: #71558e; }
.sync-warning { color: #946219; }
@media (max-width: 600px) { .directory-actions { width: 100%; } .directory-actions button { flex: 1; } .sync-panel { padding: 16px; } }
</style>
