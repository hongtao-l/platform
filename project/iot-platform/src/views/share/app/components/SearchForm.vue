<script setup>
import { ref, watch } from 'vue'
import companyDoubleCascader from '@/components/searchSelect/companyDoubleCascader.vue'
import productSelect from './productSelect.vue'
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@antdv-next/icons'

import productionOrder from '@/components/searchSelect/productionOrder.vue'

const emit = defineEmits(['search', 'reset', 'create'])

const props = defineProps({
  // 平台账号：查询条件跟随顶部所选企业
  companyId: { type: String, default: '' },
})

const form = ref({
  productId: '',
  deviceScope: '',
  license: '',
  toCompanyId: '',
  toCompanyType: null,
  produceOrderId: '',
})

const shareMethodOptions = [
  { label: '按生产分润', value: 1 },
  { label: '指定设备分润', value: 2 },
]

function handleSearch() {
  emit('search', { ...form.value })
}

function resetForm() {
  form.value = {
    productId: '',
    deviceScope: '',
    license: '',
    toCompanyId: '',
    toCompanyType: null,
    produceOrderId: '',
  }
}

function handleReset() {
  resetForm()
  emit('reset')
}

defineExpose({ form, resetForm })

watch(() => form.value.productId, () => {
  form.value.produceOrderId = ''
})
</script>

<template>
  <a-form :model="form" layout="inline" class="mb-12" @submit.prevent>
    <a-form-item>
      <productSelect type="1" v-model="form.productId" :company-id="props.companyId" :product-type-list="[
        { value: '1', label: '产品名称' },
        { value: '2', label: '产品Id' },
      ]" />
    </a-form-item>
    <a-form-item>
      <productionOrder type="1" v-model="form.produceOrderId" :product-id="form.productId"
        :company-id="props.companyId" :disabled="!form.productId" />
    </a-form-item>
    <a-form-item>
      <a-select v-model:value="form.deviceScope" placeholder="分润方式" allow-clear :options="shareMethodOptions"
        style="width: 130px" />
    </a-form-item>
    <a-form-item>
      <a-input v-model:value="form.license" placeholder="License" allow-clear style="width: 140px" />
    </a-form-item>
    <a-form-item>
      <companyDoubleCascader type="1" v-model="form.toCompanyId" v-model:company-type="form.toCompanyType"
        :company-id="props.companyId" placeholder="请选择分润下级" type1-label="分润下级" type2-label="企业ID" />
    </a-form-item>
    <a-form-item>
      <a-space size="small">
        <a-button type="primary" @click="handleSearch">
          <template #icon>
            <SearchOutlined />
          </template>查询
        </a-button>
        <a-button @click="handleReset">
          <template #icon>
            <ReloadOutlined />
          </template>重置
        </a-button>
      </a-space>
    </a-form-item>
  </a-form>
</template>
