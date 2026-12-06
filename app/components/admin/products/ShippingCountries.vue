<template>
  <fieldset class="shipping-countries" :disabled="disabled">
    <legend>Shipping Countries</legend>
    <div class="country-search">
      <Search :size="16" aria-hidden="true" />
      <input v-model="query" type="search" class="tw:input" aria-label="Search shipping countries" placeholder="Search by country name or code" autocomplete="off" @keydown.enter.prevent />
    </div>
    <p class="country-summary" role="status">{{ selected.length }} selected · {{ filteredCountries.length }} {{ filteredCountries.length === 1 ? 'country' : 'countries' }}{{ query.trim() ? ' found' : '' }}</p>
    <div class="country-options" role="group" aria-label="Shipping country options">
      <label v-for="country in filteredCountries" :key="country.id" class="country-option">
        <input v-model="selected" class="tw:checkbox tw:checkbox-primary" type="checkbox" :value="country.id" />
        <span>{{ country.name }}<template v-if="country.code"> ({{ country.code }})</template></span>
      </label>
      <p v-if="!filteredCountries.length" class="country-empty">{{ query.trim() ? 'No countries match your search.' : 'No countries available.' }}</p>
    </div>
  </fieldset>
</template>

<script setup>
import { Search } from 'lucide-vue-next'
const props = defineProps({ countries: { type: Array, default: () => [] }, modelValue: { type: Array, default: () => [] }, disabled: Boolean })
const emit = defineEmits(['update:modelValue'])
const query = ref('')
const selected = computed({ get: () => props.modelValue, set: value => emit('update:modelValue', value) })
const filteredCountries = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase()
  return props.countries.filter(country => !keyword || `${country.name} ${country.code || ''}`.toLocaleLowerCase().includes(keyword))
})
</script>

<style scoped>
.shipping-countries { min-width: 0; width: 100%; padding: 0; margin: 0; border: 0; }
.shipping-countries legend { padding: 0; margin-bottom: 10px; color: #80718d; font-size: 14px; font-weight: 500; }
.country-search { position: relative; }
.country-search > svg { position: absolute; top: 50%; left: 12px; transform: translateY(-50%); color: #94849f; pointer-events: none; }
.country-search input { display: block; width: 100%; min-width: 0; padding-left: 36px; font-size: 12px; }
.country-summary { margin: 10px 0; font-size: 11px; color: #94849f; }
.country-options { max-height: 210px; overflow-y: auto; overscroll-behavior: contain; padding-right: 6px; }
.country-option { display: flex; align-items: center; gap: 10px; padding: 6px 0; color: #80718d; font-size: 13px; line-height: 1.5; cursor: pointer; }
.country-option input { flex-shrink: 0; width: 18px; height: 18px; }
.country-option span { min-width: 0; overflow-wrap: anywhere; }
.country-empty { margin: 0; padding: 14px 0; color: #94849f; font-size: 12px; }
</style>
