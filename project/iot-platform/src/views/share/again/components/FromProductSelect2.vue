<template>
  <div class="flex items-center">
    <a-select style="width: 110px" class="min-w-100" v-model:value="productType" :options="productTypeList"
      @change="productId = ''" />
    <a-select
      v-if="productType === '1'"
      v-model:value="productId"
      show-search
      allow-clear
      :option-filter-prop="['label', 'value']"
      :loading="loading"
      :options="displayOptions"
      :virtual="false"
      placeholder="可输入产品名称或产品Id查询"
      style="width: 200px"
    />
    <a-input style="width: 200px" placeholder="请输入产品Id" v-else v-model:value="productId" />
  </div>
</template>

<script setup>
import { getFromCompanyProductList } from '@/api/share/again.js'
import { ref, watch } from 'vue'

const loading = ref(true)
const productId = defineModel()
const props = defineProps({
  disabled: { type: Boolean, default: false },
  productTypeList: { type: Array, default: () => [{ value: '1', label: '产品名称' }, { value: '2', label: '产品Id' }] },
  // 平台代企业操作：按所选企业取搜索条件；企业账号为空时后端用登录企业
  companyId: { type: String, default: '' },
})
const { productTypeList } = props
const productType = ref('1')

const displayOptions = ref([])

function toOptions(list) {
  return list.map(item => ({ value: item.productId, label: item.productName }))
}

async function getProductList() {
  loading.value = true
  try {
    const result = await getFromCompanyProductList(2, props.companyId)
    const list = result.data?.productList
    if (result.code == 0 && Array.isArray(list)) {
      displayOptions.value = toOptions(list)
    }
  } finally {
    loading.value = false
  }
}

watch(() => props.companyId, () => {
  productId.value = ''
  displayOptions.value = []
  getProductList()
})

getProductList()
</script>
