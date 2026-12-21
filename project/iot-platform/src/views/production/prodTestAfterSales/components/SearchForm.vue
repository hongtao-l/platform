<template>
  <a-form :model="form" layout="inline" class="search-form">
    <a-form-item>
      <a-input v-model:value="form.license" placeholder="请输入License" allow-clear style="width: 200px" @press-enter="handleSearch" />
    </a-form-item>
    <a-form-item>
      <ProductSelect v-model="form.productId" />
    </a-form-item>
    <a-form-item>
      <a-input v-model:value="form.testAccount" placeholder="请输入产测账号" allow-clear style="width: 200px" @press-enter="handleSearch" />
    </a-form-item>
    <a-form-item>
      <a-select v-model:value="form.businessType" placeholder="请选择操作类型" allow-clear style="width: 140px" :options="businessTypeOptions" />
    </a-form-item>
    <a-form-item v-if="isPlatform">
      <CompanySelect v-model="form.companyId" />
    </a-form-item>
    <a-form-item>
      <a-select v-model:value="form.status" placeholder="请选择操作状态" allow-clear style="width: 140px" :options="statusOptions" />
    </a-form-item>
    <a-form-item>
      <a-button type="primary" @click="handleSearch">
        <template #icon><SearchOutlined /></template>
        查询
      </a-button>
      <a-button class="ml-12" @click="handleReset">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
    </a-form-item>
  </a-form>
</template>

<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import ProductSelect from '@/components/searchSelect/productSelect.vue'
import CompanySelect from '@/components/searchSelect/companySelect.vue'

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const emit = defineEmits(['search'])

const form = ref({
  license: '',
  productId: '',
  testAccount: '',
  businessType: 0,
  companyId: '',
  status: 0,
})

const businessTypeOptions = [
  { label: '全部', value: 0 },
  { label: '设备置新', value: 1 },
  { label: '流量置空', value: 2 },
]

const statusOptions = [
  { label: '全部', value: 0 },
  { label: '处理中', value: 1 },
  { label: '失败', value: 2 },
  { label: '成功', value: 3 },
]

function handleSearch() {
  const params = {}
  if (form.value.license) params.license = form.value.license
  if (form.value.productId) params.productId = form.value.productId
  if (form.value.testAccount) params.testAccount = form.value.testAccount
  if (form.value.businessType) params.businessType = form.value.businessType
  if (form.value.status) params.status = form.value.status
  if (isPlatform.value && form.value.companyId) params.companyId = form.value.companyId
  emit('search', params)
}

function handleReset() {
  form.value = { license: '', productId: '', testAccount: '', businessType: 0, companyId: '', status: 0 }
  emit('search', {})
}
</script>

<style scoped>
.search-form {
  display: flex;
  flex-wrap: wrap;
}
</style>
