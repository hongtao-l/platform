<template>
  <a-space-compact>
    <a-select
      v-model:value="productType"
      class="w-110 min-w-100"
      :options="typeList"
      @change="productId = ''"
    />
    <a-select
      v-if="productType === '1'"
      v-model:value="productId"
      style="width: 200px"
      placeholder="可输入产品名称或ID查询"
      allow-clear
      show-search
      :option-filter-prop="['productName', 'productId']"
      :options="displayList"
      :field-names="{ label: 'productName', value: 'productId' }"
      :disabled="props.disabled"
      @change="handleChange"
    />
    <a-input
      v-else
      v-model:value="productId"
      style="width: 200px"
      placeholder="请输入产品ID"
      @change="handleChange"
    />
  </a-space-compact>
</template>

<script setup>
import { ref, watch } from 'vue'
import { getAuthProducts } from '@/api/saas/selfSaas.js'

const props = defineProps({
  saasId: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})

const productId = defineModel()
const emit = defineEmits(['change'])

const productType = ref('1')
const typeList = [
  { value: '1', label: '授权产品' },
  { value: '2', label: '产品ID' }
]

const displayList = ref([])
let sourceList = []

async function loadList() {
  if (!props.saasId) {
    sourceList = []
    displayList.value = []
    return
  }
  const res = await getAuthProducts({ saasId: props.saasId })
  if (res.code === 0 && res.data?.list) {
    sourceList = res.data.list
    displayList.value = sourceList
  }
}

function handleChange(val) {
  const product = sourceList.find(p => p.productId === val)
  emit('change', product || { productId: val })
}

watch(() => props.saasId, () => {
  productId.value = ''
  loadList()
}, { immediate: true })

defineExpose({ loadList })
</script>

<style scoped>
.w-110 { width: 110px; }
.min-w-100 { min-width: 100px; }
.flex { display: flex; }
.items-center { align-items: center; }
</style>
