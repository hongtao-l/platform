<template>
  <template v-if="!loading">
    <certified
      v-if="loaded && companyData.status"
      :companyData="companyData"
      @reset="loadCompanyData"
    />
    <uncertified v-else-if="loaded" />
  </template>
</template>

<script setup>
import { useAppStore } from '@/stores/app.js'
import { getCompanyInfo } from '@/api/common'
import certified from './components/certified.vue'
import uncertified from './components/uncertified.vue'

const appStore = useAppStore()
const companyData = ref({})
const loading = ref(true)
const loaded = ref(false)

async function loadCompanyData() {
  if (!appStore.companyId) return
  try {
    const res = await getCompanyInfo(appStore.companyId)
    if (res.code === 0) {
      companyData.value = res.data
    }
  } finally {
    loading.value = false
    loaded.value = true
  }
}
loadCompanyData()
</script>
