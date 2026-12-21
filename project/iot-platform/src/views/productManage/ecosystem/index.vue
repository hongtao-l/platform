<template>
  <div class="ecosystem-page">
    <!-- 统计卡片 -->
    <div class="stats-row mb-12">
      <a-card variant="borderless" class="stat-card"><div class="stat-value">{{ pageTotal }}</div><div class="stat-label">方案总数</div></a-card>
      <a-card variant="borderless" class="stat-card"><div class="stat-value" style="color: #52c41a">{{ adoptedCount }}</div><div class="stat-label">已选用数</div></a-card>
    </div>

    <!-- 搜索栏 -->
    <a-card variant="borderless" class="mb-12">
      <a-form :model="searchForm" layout="inline">
        <a-form-item>
          <a-space-compact>
            <a-select v-model:value="searchForm.checkProductName" style="width: 100px"
              :options="checkProductNameOptions" />
            <a-input v-model:value="searchForm.productName" allow-clear style="width: 220px"
              :placeholder="searchForm.checkProductName === '2' ? '请输入产品ID' : '请输入产品名称'"
              @press-enter="handleSearch" />
          </a-space-compact>
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="searchForm.companyId" allow-clear placeholder="请输入方案商企业名称或ID" style="width: 200px"
            @press-enter="handleSearch" />
        </a-form-item>
        <a-form-item label="产品版本">
          <a-select v-model:value="searchForm.modelVersion" placeholder="全部版本" allow-clear style="width: 120px"
            :options="versionOptions" @change="handleModelVersionChange" />
        </a-form-item>
        <a-form-item label="类目">
          <a-select v-model:value="searchForm.categoryId" placeholder="全部类目" allow-clear style="width: 180px"
            :disabled="!searchForm.modelVersion"
            :options="categoryOptions" :field-names="{ label: 'name', value: 'id' }" />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>搜索</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 列表 -->
    <a-card variant="borderless">
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="solutionId"
        :scroll="{ x: 1250 }" :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ (page - 1) * pageSize + index + 1 }}
          </template>
          <template v-else-if="column.key === 'product'">
            <div>
              <div class="product-name">{{ record.productName }}</div>
              <div class="product-id">
                <a-tag :color="record.modelVersion === 2 ? 'blue' : 'default'" style="margin-right: 6px">
                  {{ record.modelVersion === 2 ? 'V4' : '旧版' }}
                </a-tag>
                {{ record.productId }}
              </div>
            </div>
          </template>
          <template v-else-if="column.key === 'description'">
            <a-tooltip :title="record.description" :open="record.description?.length > 25 ? undefined : false">
              <span class="text-wrap">{{ (record.description || '').slice(0, 25) }}{{ record.description?.length > 25 ? '...' : '' }}</span>
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'hardwarePrice'">
            <span v-if="record.hardwarePrice">¥{{ record.hardwarePrice.toFixed(2) }}</span>
            <span v-else class="text-gray">—</span>
          </template>
          <template v-else-if="column.key === 'openScope'">
            <a-tag v-if="record.openScope === 1" color="success">公开</a-tag>
            <a-tag v-else color="warning">{{ record.targetMode === 2 ? '指定合作企业' : '仅合作企业' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="mr-12" @click="toDetail(record)"><template #icon><EyeOutlined /></template>查看</a-button>
            <template v-if="!isPlatformAdmin && record.canAdopt">
              <a-button type="link" size="small" @click="showAdoptDialog(record)"><template #icon><CheckOutlined /></template>选用此方案</a-button>
            </template>
            <a-tooltip v-else-if="!isPlatformAdmin" :title="record.adoptDisabledReason || '不可选用'">
              <span class="text-gray">选用此方案</span>
            </a-tooltip>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 选用弹窗 -->
    <a-modal v-model:open="adoptVisible" title="选用方案产品" :width="450"
      @after-close="adoptForm.derivedProductName = ''">
      <a-descriptions :items="adoptItems" :column="1" bordered size="small" />
      <a-form class="mt-16" :label-col="{ span: 7 }" :wrapper-col="{ span: 17 }">
        <a-form-item label="派生产品名称" required>
          <a-input v-model:value="adoptForm.derivedProductName" placeholder="请输入派生产品名称" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="adoptVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="adopting" @click="handleAdopt"><template #icon><CheckOutlined /></template>确认选用</a-button>
        </a-space>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import { CheckOutlined, CloseOutlined, EyeOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'

import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { useAppStore } from '@/stores/app.js'
import { getEcosystemSolutionListAPI, adoptEcosystemSolutionAPI } from '@/api/productManage/ecosystem.js'
import { getIotCategoryList } from '@/api/iot/category.js'
import { v4CategoryTree } from '@/api/thingModelV4'

const { message } = App.useApp()
const router = useRouter()
const appStore = useAppStore()
const isPlatformAdmin = computed(() => appStore.isPlatform)
const loading = ref(false), tableData = ref([]), page = ref(1), pageSize = ref(10), pageTotal = ref(0), adoptedCount = ref(0)
const searchForm = reactive({ productName: '', checkProductName: '1', companyId: '', modelVersion: undefined, categoryId: undefined })
const versionOptions = [
  { label: '旧版', value: 1 },
  { label: 'V4', value: 2 },
]
const categoryOptions = ref([])
const adoptVisible = ref(false), adopting = ref(false), adoptRow = ref(null), adoptForm = reactive({ derivedProductName: '' })

// a-table 内置分页（纯配置，翻页事件统一由表格 @change 触发）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: pageTotal.value,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

const checkProductNameOptions = [
  { label: '产品名称', value: '1' },
  { label: '产品ID', value: '2' },
]

const columns = [
  { key: 'index', title: '序号', width: 70, align: 'center' },
  { key: 'product', title: '产品信息', width: 180 },
  { key: 'categoryPath', title: '产品类目', dataIndex: 'categoryPath', width: 150 },
  { key: 'companyName', title: '方案商', dataIndex: 'companyName', width: 150 },
  { key: 'description', title: '方案描述', width: 120 },
  { key: 'firmwareCount', title: '固件版本', dataIndex: 'firmwareCount', width: 90, align: 'center' },
  { key: 'hardwarePrice', title: '硬件定价', width: 100 },
  { key: 'openScope', title: '开放范围', width: 120 },
  { key: 'listedAt', title: '上架时间', dataIndex: 'listedAt', width: 170 },
  { key: 'action', title: '操作', width: 170, fixed: 'right' },
]

const adoptItems = computed(() => [
  { key: 'productName', label: '方案产品', content: adoptRow.value?.productName || '—' },
  { key: 'modelVersion', label: '产品版本', content: adoptRow.value?.modelVersion === 2 ? 'V4' : '旧版' },
  { key: 'companyName', label: '方案商', content: adoptRow.value?.companyName || '—' },
])

onMounted(() => { loadCategories(); getList() })

async function loadCategories() {
  categoryOptions.value = []
  if (!searchForm.modelVersion) return
  if (searchForm.modelVersion === 2) {
    try {
      const res = await v4CategoryTree()
      if (res.code === 0) categoryOptions.value = flattenCategoryTree(res.data?.list || [])
    } catch { /* ignore */ }
    return
  }
  try {
    const res = await getIotCategoryList()
    if (res.code === 0) categoryOptions.value = res.data || []
  } catch { /* ignore */ }
}

function flattenCategoryTree(nodes, prefix = '') {
  const result = []
  for (const node of nodes || []) {
    const name = prefix ? `${prefix} / ${node.name}` : node.name
    result.push({ id: node.id, name })
    if (node.children?.length) result.push(...flattenCategoryTree(node.children, name))
  }
  return result
}

function handleModelVersionChange() {
  searchForm.categoryId = undefined
  loadCategories()
}

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (searchForm.productName) { if (searchForm.checkProductName === '2') params.productId = searchForm.productName; else params.productName = searchForm.productName }
    if (searchForm.companyId) params.companyId = searchForm.companyId
    if (searchForm.modelVersion) params.modelVersion = searchForm.modelVersion
    if (searchForm.categoryId) params.categoryId = searchForm.categoryId
    const res = await getEcosystemSolutionListAPI(params)
    if (res.code === 0) { tableData.value = res.data?.list || []; pageTotal.value = res.data?.page?.totalCount || 0; adoptedCount.value = res.data?.adoptedCount || 0 }
  } finally { loading.value = false }
}
// 分页变化回调（a-table @change，首参为 pager 对象）
function handlePageChange(pager) { page.value = pager.current; pageSize.value = pager.pageSize; getList() }
function handleSearch() { page.value = 1; getList() }
function handleReset() { searchForm.productName = ''; searchForm.checkProductName = '1'; searchForm.companyId = ''; searchForm.modelVersion = undefined; searchForm.categoryId = undefined; page.value = 1; loadCategories(); getList() }
function toDetail(row) { router.push({ path: '/product/ecosystem/detail', query: { solutionId: row.solutionId } }) }
function showAdoptDialog(row) { adoptRow.value = row; adoptForm.derivedProductName = ''; adoptVisible.value = true }
async function handleAdopt() {
  if (!adoptForm.derivedProductName) { message.warning('请输入派生产品名称'); return }
  adopting.value = true
  try {
    const res = await adoptEcosystemSolutionAPI({
      solutionId: adoptRow.value.solutionId,
      derivedProductName: adoptForm.derivedProductName,
      modelVersion: searchForm.modelVersion || adoptRow.value.modelVersion,
    })
    if (res.code === 0) { message.success('选用成功'); adoptVisible.value = false; router.push({ path: '/product' }) }
  } finally { adopting.value = false }
}
</script>

<style scoped>
.ecosystem-page { padding: 16px 0 0 16px; }
.stats-row { display: flex; gap: 12px; }
.stat-card { flex: 1; max-width: 180px; text-align: center; }
.stat-value { font-size: 28px; font-weight: 700; color: #409eff; }
.stat-label { font-size: 13px; color: #909399; margin-top: 4px; }
.product-name { font-size: 14px; font-weight: 500; color: #303133; word-break: break-all; }
.product-id { font-size: 12px; color: #909399; line-height: 20px; word-break: break-all; }
.text-gray { color: #909399; }
</style>
