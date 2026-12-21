<template>
  <a-form :model="form" layout="inline" class="search-form">
    <a-form-item>
      <a-range-picker
        v-model:value="form.dateRange"
        value-format="YYYY-MM-DD"
        :placeholder="['开始日期', '结束日期']"
        allow-clear
        style="width: 260px"
      />
    </a-form-item>
    <a-form-item>
      <a-input v-model:value="form.testAccount" placeholder="请输入产测账号" allow-clear style="width: 200px"
        @press-enter="handleSearch" />
    </a-form-item>
    <a-form-item>
      <ProductSelect v-model="form.productId" />
    </a-form-item>
    <a-form-item>
      <a-input v-model:value="form.orderId" placeholder="请输入工单ID" allow-clear style="width: 200px"
        @press-enter="handleSearch" />
    </a-form-item>
    <a-form-item v-if="isPlatform">
      <CompanySelect v-model="form.companyId" />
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

const emptyForm = () => ({
  dateRange: [],
  testAccount: '',
  productId: '',
  orderId: '',
  companyId: '',
})
const form = ref(emptyForm())

// 只上抛非空条件：日期默认不选 = 查询全部（RULE-012）
function handleSearch() {
  const params = {}
  const range = form.value.dateRange || []
  if (range[0]) params.startDate = range[0]
  if (range[1]) params.endDate = range[1]
  if (form.value.testAccount) params.testAccount = form.value.testAccount
  if (form.value.productId) params.productId = form.value.productId
  if (form.value.orderId) params.orderId = form.value.orderId
  // 企业角色不上抛企业条件：后端会强制注入登录企业，前端传了也会被忽略
  if (isPlatform.value && form.value.companyId) params.companyId = form.value.companyId
  emit('search', params)
}

function handleReset() {
  form.value = emptyForm()
  emit('search', {})
}
</script>

<style scoped>
.search-form {
  display: flex;
  flex-wrap: wrap;
}
</style>
