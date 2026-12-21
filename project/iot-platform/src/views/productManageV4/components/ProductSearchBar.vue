<template>
  <a-form layout="inline" class="product-search">
    <a-form-item>
      <a-space-compact>
        <a-select v-model:value="form.checkType" :options="checkTypeOptions" style="width: 100px" />
        <a-input
          v-model:value="form.keyword"
          allow-clear
          :placeholder="form.checkType === '2' ? '请输入产品ID' : '请输入产品名称'"
          style="width: 220px"
          @press-enter="handleSearch"
        />
      </a-space-compact>
    </a-form-item>
    <a-form-item label="产品状态">
      <a-select
        v-model:value="form.productStatus"
        allow-clear
        placeholder="请选择"
        style="width: 160px"
        :options="statusOptions"
      />
    </a-form-item>
    <a-form-item label="产品类目">
      <a-tree-select
        v-model:value="form.categoryId"
        :tree-data="categoryOptions"
        allow-clear
        placeholder="请选择产品类目"
        tree-default-expand-all
        style="width: 200px"
      />
    </a-form-item>
    <a-form-item v-if="showCompany && app.isPlatform" label="所属企业">
      <companySelect v-model="form.companyId" style="width: 220px" />
    </a-form-item>
    <a-form-item label="创建时间">
      <a-range-picker v-model:value="form.createTime" value-format="X" format="YYYY-MM-DD" style="width: 250px" />
    </a-form-item>
    <a-form-item>
      <a-button type="primary" @click="handleSearch">搜索</a-button>
      <a-button class="ml-8" @click="handleReset">重置</a-button>
    </a-form-item>
  </a-form>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import companySelect from '@/components/select/companySelect.vue'
import { v4CategoryTree } from '@/api/thingModelV4'
import { useAppStore } from '@/stores/app'
import { PRODUCT_STATUS_MAP } from '../utils/productStatus'

defineProps({
  // 平台侧展示「所属企业」筛选；企业侧固定看本企业，不展示
  showCompany: { type: Boolean, default: true }
})
const emit = defineEmits(['search'])

const app = useAppStore()
const categoryOptions = ref([])

const checkTypeOptions = [
  { label: '产品名称', value: '1' },
  { label: '产品ID', value: '2' }
]

// 状态口径与旧版 product_status 一致（2 可发布已废弃，不出现在筛选项）
const statusOptions = [1, 3, 4, 5].map(value => ({ value, label: PRODUCT_STATUS_MAP[value] }))

function defaultForm() {
  return {
    checkType: '1',
    keyword: '',
    productStatus: undefined,
    categoryId: undefined,
    companyId: undefined,
    createTime: []
  }
}

const form = ref(defaultForm())

function buildCategoryOptions(nodes) {
  return (nodes || []).map(node => ({
    value: node.id,
    title: node.name,
    children: buildCategoryOptions(node.children)
  }))
}

async function loadCategories() {
  const res = await v4CategoryTree()
  categoryOptions.value = buildCategoryOptions(res.data?.list || [])
}

function handleSearch() {
  const value = form.value
  const params = {
    productId: '',
    productName: '',
    productStatus: value.productStatus || 0,
    categoryId: value.categoryId || 0,
    companyId: value.companyId || '',
    startTime: 0,
    endTime: 0
  }
  const keyword = (value.keyword || '').trim()
  if (keyword) {
    if (value.checkType === '2') params.productId = keyword
    else params.productName = keyword
  }
  if (Array.isArray(value.createTime) && value.createTime.length === 2) {
    params.startTime = Number(value.createTime[0]) || 0
    params.endTime = Number(value.createTime[1]) || 0
  }
  emit('search', params)
}

function handleReset() {
  form.value = defaultForm()
  emit('search', {
    productId: '',
    productName: '',
    productStatus: 0,
    categoryId: 0,
    companyId: '',
    startTime: 0,
    endTime: 0
  })
}

onMounted(loadCategories)
</script>

<style scoped>
.product-search {
  margin-bottom: 0;
}
</style>
