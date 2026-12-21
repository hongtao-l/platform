<template>
  <div class="search-bar">
    <a-space-compact class="keyword-group">
      <a-select v-model:value="form.queryType" style="width: 120px" :options="queryTypeOptions" />
      <a-input v-model:value="form.keyword" :placeholder="keywordPlaceholder" allow-clear style="width: 240px"
        @press-enter="handleSearch" />
    </a-space-compact>

    <a-select v-if="isPlatform" v-model:value="form.companyId" placeholder="所属企业" allow-clear show-search
      :option-filter-prop="['name', 'companyId']" :field-names="{ label: 'name', value: 'companyId' }"
      :options="companyList" style="width: 300px" />

    <div class="search-actions">
      <a-button type="primary" @click="handleSearch">
        <template #icon>
          <SearchOutlined />
        </template>
        查询
      </a-button>
      <a-button @click="handleReset">
        <template #icon>
          <ReloadOutlined />
        </template>
        重置
      </a-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getAllCompanies } from '@/api/company.js'

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const emit = defineEmits(['search', 'reset'])

const form = ref({
  queryType: 'uniqueId',
  keyword: '',
  companyId: '',
})

const queryTypeOptions = [
  { label: 'unique_id', value: 'uniqueId' },
  { label: 'License', value: 'license' },
]

const keywordPlaceholder = computed(() =>
  form.value.queryType === 'license' ? '请输入 License 模糊查询' : '请输入 unique_id 模糊查询',
)

const companyList = ref([])

async function getCompanyList() {
  const res = await getAllCompanies()
  if (res.code === 0 && res.data) {
    companyList.value = (res.data.list || []).map((item) => ({
      name: item.companyName,
      companyId: item.companyId,
    }))
  }
}

if (isPlatform.value) {
  getCompanyList()
}

function handleSearch() {
  const params = { queryType: form.value.queryType }
  if (form.value.keyword) params.keyword = form.value.keyword
  if (isPlatform.value && form.value.companyId) params.companyId = form.value.companyId
  emit('search', params)
}

function handleReset() {
  form.value = { queryType: 'uniqueId', keyword: '', companyId: '' }
  emit('reset')
}
</script>

<style scoped>
.search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.search-actions {
  display: flex;
  gap: 8px;
  flex: 0 0 auto;
}
</style>
