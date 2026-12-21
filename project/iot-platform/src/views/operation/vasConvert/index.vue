<template>
  <hmContainer>
    <!-- 搜索区域 -->
    <a-card variant="borderless" class="mb-12">
      <a-form layout="inline" @submit.prevent>
        <!-- 策略名称搜索 -->
        <a-form-item>
          <a-input
            v-model:value="searchForm.strategyName"
            placeholder="请输入策略名称"
            allow-clear
            style="width: 200px"
            @press-enter="handleSearch"
          />
        </a-form-item>

        <!-- 策略ID搜索 -->
        <a-form-item>
          <a-input
            v-model:value="searchForm.strategyId"
            placeholder="请输入策略ID"
            allow-clear
            style="width: 200px"
            @press-enter="handleSearch"
          />
        </a-form-item>

        <!-- 应用搜索：参考分润配置页「分润app」，调用 listAppWithPlatforms 拉取数据 -->
        <a-form-item>
          <a-select
            v-model:value="searchForm.appIdentifier"
            show-search
            allow-clear
            :loading="appLoading"
            :options="appOptions"
            :option-filter-prop="['label', 'value']"
            placeholder="请选择应用App"
            style="width: 320px"
          />
        </a-form-item>

        <!-- 产品搜索 -->
        <a-form-item>
          <div class="flex items-center" style="width: 320px">
            <a-select v-model:value="searchForm.productSearchType" style="width: 100px" class="shrink-0"
              :options="productTypeOptions" @change="onProductTypeChange" />
            <a-select
              v-if="searchForm.productSearchType === 1"
              v-model:value="searchForm.productId"
              allow-clear
              show-search
              :filter-option="false"
              :options="productOptions"
              :loading="productLoading"
              placeholder="请输入产品名称"
              @search="filterProduct"
              class="flex-1 min-w-0"
            />
            <a-input
              v-else
              v-model:value="searchForm.productId"
              placeholder="请输入产品ID"
              class="flex-1 min-w-0"
              allow-clear
              @press-enter="handleSearch"
            />
          </div>
        </a-form-item>

        <!-- 状态 -->
        <a-form-item>
          <a-select v-model:value="searchForm.status" placeholder="状态" allow-clear style="width: 120px"
            :options="statusOptions" />
        </a-form-item>

        <!-- 操作按钮 -->
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 表格 -->
    <a-card variant="borderless">
      <div class="flex justify-between items-center mb-12">
        <div />
        <a-button v-hasPermi="'operation:vasConvert:trialStrategy:add'" type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>新增策略</a-button>
      </div>
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" :scroll="{ x: 1450 }" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <!-- 序号 -->
          <template v-if="column.key === 'index'">
            {{ (tablePagination.current - 1) * tablePagination.pageSize + index + 1 }}
          </template>
          <!-- 策略名称 -->
          <template v-else-if="column.key === 'title'">
            <div class="cell-title" :title="record.title">{{ record.title }}</div>
            <div class="cell-sub" :title="record.serialNumber">{{ record.serialNumber }}</div>
          </template>
          <!-- 转化服务类型 -->
          <template v-else-if="column.key === 'serviceName'">
            <a-tag color="blue">{{ record.serviceName || '-' }}</a-tag>
          </template>
          <!-- 免费回看时长 -->
          <template v-else-if="column.key === 'freeReviewDuration'">
            {{ record.freeReviewDuration ?? 0 }} 秒
          </template>
          <!-- 单次解锁定价 -->
          <template v-else-if="column.key === 'unlockPrice'">
            <div>¥ {{ fenToYuan(record.unlockPriceCny) }}</div>
            <div>$ {{ fenToYuan(record.unlockPriceUsd) }}</div>
          </template>
          <!-- 适用App -->
          <template v-else-if="column.key === 'appDetail'">
            <a-tooltip placement="top" :title="tooltipLines(record.appDetail)">
              <span class="cell-count">{{ record.appCount }} 个App</span>
            </a-tooltip>
          </template>
          <!-- 绑定产品 -->
          <template v-else-if="column.key === 'products'">
            <a-tooltip placement="top" :title="productTooltipLines(record.products)">
              <span class="cell-count">{{ record.productCount }} 个产品</span>
            </a-tooltip>
          </template>
          <!-- 状态 -->
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.status === 1 ? 'green' : 'default'">{{ record.status === 1 ? '启用' : '禁用' }}</a-tag>
          </template>
          <!-- 创建时间 -->
          <template v-else-if="column.key === 'createdAt'">
            {{ fmtUnix(record.createdAt) }}
          </template>
          <!-- 操作 -->
          <template v-else-if="column.key === 'action'">
            <a-space size="small">
              <a-button v-hasPermi="'operation:vasConvert:trialStrategy:edit'" type="link" size="small" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button type="link" size="small"
                :danger="record.status === 1" @click="handleToggle(record)">
                <template #icon><PoweroffOutlined /></template>{{ record.status === 1 ? '禁用' : '启用' }}
              </a-button>
              <a-button v-hasPermi="'operation:vasConvert:trialStrategy:delete'" type="link" size="small" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText><a-empty description="暂无数据" /></template>
      </a-table>
    </a-card>

    <StrategyFormDrawer ref="formRef" @success="getList" />
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, EditOutlined, PoweroffOutlined, DeleteOutlined } from '@antdv-next/icons'
import { fmtUnix } from '@/utils/index.js'
import { listVasConvertStrategy, deleteVasConvertStrategy, updateVasConvertStrategyStatus } from '@/api/operation/vasConvert.js'
import { getProductListAPI } from '@/api/productManage/product.js'
import { getAllAppWithPlatforms } from '@/api/app'
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'
import StrategyFormDrawer from './components/StrategyFormDrawer.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const formRef = ref(null)

const searchForm = reactive({
  strategyName: '',
  strategyId: '',
  appIdentifier: '',
  productSearchType: 1,
  productId: '',
  status: undefined,
})

// 产品搜索类型 / 状态 下拉选项
const productTypeOptions = [
  { label: '产品名称', value: 1 },
  { label: '产品ID', value: 2 },
]
const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 2 },
]

// 应用App搜索：调用 listAppWithPlatforms 拉取 App+平台列表，选中后按 system_platform.identifier 精确筛选
const appLoading = ref(false)
const appOptions = ref([])

async function fetchAppOptions() {
  appLoading.value = true
  try {
    const res = await getAllAppWithPlatforms()
    if (res.code === 0 && Array.isArray(res.data)) {
      const options = []
      res.data.forEach(app => {
        const platforms = app.platforms || []
        platforms.forEach(p => {
          options.push({
            label: `${app.appName} - ${platformTypeKV[p.platformType] || '未知'} · ${Ragionkv[p.region] || ''}`,
            value: p.appId ?? p.id,
          })
        })
      })
      appOptions.value = options
    }
  } catch { /* ignore */ }
  finally { appLoading.value = false }
}

// 产品名称搜索：前端加载产品列表，输入时本地过滤，选中后传精确 productId 给后端（后端不做模糊搜索）
const productLoading = ref(false)
const productOptions = ref([])
let allProductOptions = []

function toProductOptions(list) {
  return list.map(item => ({ value: item.productId, label: item.productName }))
}

async function loadProducts() {
  productLoading.value = true
  try {
    const res = await getProductListAPI()
    if (res.code === 0 && Array.isArray(res.data)) {
      allProductOptions = toProductOptions(res.data)
      productOptions.value = allProductOptions
    }
  } catch { /* ignore */ } finally {
    productLoading.value = false
  }
}

// 本地模糊过滤（替代原 fzf 依赖）：按产品名称 / 产品ID 模糊匹配
const filterProduct = useDebounceFn((query) => {
  if (!query) {
    productOptions.value = allProductOptions
    return
  }
  const q = String(query).toLowerCase()
  productOptions.value = allProductOptions.filter(item =>
    String(item.label || '').toLowerCase().includes(q) || String(item.value ?? '').includes(q)
  )
}, 300)

function onProductTypeChange() {
  searchForm.productId = ''
}

function fenToYuan(fen) {
  return (Number(fen || 0) / 100).toFixed(2)
}

async function getList() {
  loading.value = true
  try {
    const res = await listVasConvertStrategy({
      strategyId: searchForm.strategyId,
      strategyName: searchForm.strategyName,
      appId: searchForm.appIdentifier,
      productId: searchForm.productId,
      status: searchForm.status,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code !== 0 && res.code !== 200) return
    const data = res.data || {}
    tableData.value = data.list || []
    total.value = data.page?.totalCount || 0
  } finally {
    loading.value = false
  }
}

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// ── 表格分页 ──
function handleTableChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  getList()
}

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  searchForm.strategyName = ''
  searchForm.strategyId = ''
  searchForm.appIdentifier = ''
  searchForm.productSearchType = 1
  searchForm.productId = ''
  searchForm.status = undefined
  page.value = 1
  getList()
}

function handleAdd() {
  formRef.value?.open()
}

function handleEdit(row) {
  formRef.value?.open(row)
}

function handleToggle(row) {
  const next = row.status === 1 ? 0 : 1
  const actionText = next === 1 ? '启用' : '禁用'
  modal.confirm({
    title: '提示',
    content: `确认${actionText}该策略？`,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      const res = await updateVasConvertStrategyStatus({ id: row.id, status: next })
      if (res.code !== 0 && res.code !== 200) return
      message.success('操作成功')
      getList()
    },
  })
}

function handleDelete(row) {
  modal.confirm({
    title: '提示',
    content: '确认删除该策略？',
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteVasConvertStrategy({ id: row.id })
      if (res.code !== 0 && res.code !== 200) return
      message.success('已删除')
      getList()
    },
  })
}

// tooltip 多行内容（applications / products）
function tooltipLines(list) {
  if (!Array.isArray(list) || list.length === 0) return ''
  return list.map((name) => `${name}`).join('\n')
}
function productTooltipLines(list) {
  if (!Array.isArray(list) || list.length === 0) return ''
  return list.map((p) => `${p.productName || p.productId}(${p.productId})`).join('\n')
}

onMounted(() => {
  getList()
  loadProducts()
  fetchAppOptions()
})

const columns = [
  { key: 'index', title: '序号', width: 60, align: 'center' },
  { key: 'title', title: '策略名称', width: 170 },
  { key: 'serviceName', title: '转化服务类型', width: 130 },
  { key: 'freeReviewDuration', title: '免费回看时长', width: 110, align: 'center' },
  { key: 'unlockPrice', title: '单次解锁定价', width: 150 },
  { key: 'appDetail', title: '适用App', width: 110, align: 'center' },
  { key: 'products', title: '绑定产品', width: 110, align: 'center' },
  { key: 'status', title: '状态', width: 90, align: 'center' },
  { key: 'createdAt', title: '创建时间', width: 170 },
  { key: 'action', title: '操作', width: 200, fixed: 'right', align: 'center' },
]
</script>

<style scoped lang="scss">
.cell-count {
  cursor: pointer;
}
.cell-title {
  font-weight: 600;
  line-height: 1.4;
}
.cell-sub {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}
</style>
