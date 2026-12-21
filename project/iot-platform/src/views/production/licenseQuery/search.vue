<template>
  <a-form :model="form" layout="inline" class="search-form">
    <a-form-item>
      <a-input
        v-model:value="form.license"
        placeholder="请输入License码"
        allow-clear
        style="width: 180px"
        @press-enter="handleSearch"
      />
    </a-form-item>

    <a-form-item>
      <a-input
        v-model:value="form.did"
        placeholder="请输入设备ID"
        allow-clear
        style="width: 180px"
        @press-enter="handleSearch"
      />
    </a-form-item>

    <a-form-item v-if="isPlatform">
      <companySelect v-model="form.companyValue" />
    </a-form-item>

    <a-form-item>
      <productSelect v-model="form.productValue" />
    </a-form-item>

    <a-form-item>
      <!-- License 查询需覆盖历史迁移设备：历史设备 License 挂在「历史迁移虚拟工单」下，故包含虚拟工单 -->
      <productionOrder v-model="form.orderValue" :product-id="form.productValue" include-virtual />
    </a-form-item>

    <a-form-item>
      <a-select v-model:value="form.activeStatus" placeholder="请选择激活状态" allow-clear style="width: 120px" :options="activeStatusOptions" />
    </a-form-item>

    <a-form-item>
      <a-range-picker
        v-model:value="form.createdAtRange"
        value-format="X"
        :placeholder="['创建开始时间', '创建结束时间']"
        style="width: 260px"
      />
    </a-form-item>

    <a-form-item>
      <a-range-picker
        v-model:value="form.activeTimeRange"
        value-format="X"
        :placeholder="['激活开始时间', '激活结束时间']"
        style="width: 260px"
      />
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
import { ref, computed, onMounted } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getEndTimeStamp } from '@/utils/index.js'
import companySelect from '@/components/searchSelect/companySelect.vue'
import productSelect from '@/components/searchSelect/productSelect.vue'
import productionOrder from '@/components/searchSelect/productionOrder.vue'

const props = defineProps({
  initialLicense: { type: String, default: '' },
})

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const emit = defineEmits(['search', 'reset'])

const form = ref({
  license: props.initialLicense,
  did: '',
  companyValue: '',
  productValue: '',
  orderValue: '',
  activeStatus: 0,
  createdAtRange: null,
  activeTimeRange: null,
})

const activeStatusOptions = [
  { label: '全部', value: 0 },
  { label: '已激活', value: 1 },
  { label: '未激活', value: 2 },
]

onMounted(() => {
  if (props.initialLicense) {
    form.value.license = props.initialLicense
  }
})

// ===== 搜索 =====
function handleSearch() {
  const params = {}
  if (form.value.license) params.license = form.value.license
  if (form.value.did) params.did = form.value.did
  // 产品（公共组件值即产品ID）
  if (form.value.productValue) params.productId = form.value.productValue
  // 工单（公共组件值即工单ID）
  if (form.value.orderValue) params.orderId = form.value.orderValue
  // 企业（公共组件值即企业ID，仅平台）
  if (isPlatform.value && form.value.companyValue) params.companyId = form.value.companyValue
  // 激活状态
  if (form.value.activeStatus !== 0) {
    params.activeStatus = form.value.activeStatus
  }
  // 创建时间区间（value-format="X" 返回秒；截止日期用 getEndTimeStamp 加 24h）
  if (form.value.createdAtRange && form.value.createdAtRange.length === 2) {
    params.createdAtStart = Number(form.value.createdAtRange[0])
    params.createdAtEnd = getEndTimeStamp(Number(form.value.createdAtRange[1]))
  }
  // 激活时间区间
  if (form.value.activeTimeRange && form.value.activeTimeRange.length === 2) {
    params.activeTimeStart = Number(form.value.activeTimeRange[0])
    params.activeTimeEnd = getEndTimeStamp(Number(form.value.activeTimeRange[1]))
  }
  emit('search', params)
}

function handleReset() {
  form.value = {
    license: '',
    did: '',
    companyValue: '',
    productValue: '',
    orderValue: '',
    activeStatus: 0,
    createdAtRange: null,
    activeTimeRange: null,
  }
  emit('reset')
}
</script>

<style scoped>
.search-form {
  display: flex;
  flex-wrap: wrap;
}
</style>
