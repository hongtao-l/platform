<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, EyeOutlined } from '@antdv-next/icons'
import { searchVasOrder } from '@/api/customer/orderQuery.js'
import { useAppStore } from '@/stores/app.js'
import { fmtUnix, fmtUnixUTC } from '@/utils/index.js'
import Detail from './customerDetail.vue'
import { channelKV, platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'

const { message } = App.useApp()

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ==================== 查询参数 ====================
const searchType = ref(1)
const keyword = ref('')

const placeholderMap = {
  1: '请输入订单号',
  2: '请输入设备DID',
  3: '请输入License码',
  4: '请输入用户UID',
  5: '请输入支付单号',
}

const searchTypeOptions = [
  { value: 1, label: '订单号' },
  { value: 2, label: '设备DID' },
  { value: 3, label: 'License' },
  { value: 4, label: '用户UID' },
  { value: 5, label: '支付单号' },
]

function onTypeChange() {
  keyword.value = ''
}

// ==================== 映射表 ====================
const statusMap = {
  1: { label: '已支付', color: 'green' },
  2: { label: '已全额退款', color: 'red' },
  3: { label: '已部分退款', color: 'gold' },
  4: { label: '已作废', color: 'default' },
}

const currencyMap = { CNY: '人民币', USD: '美元' }
const getCurrency = (val) => currencyMap[val] || val || '-'

function getPayChannel(key) {
  return channelKV[key] || '-'
}

function fmtPrice(fen) {
  return fen != null ? (fen / 100).toFixed(2) : '0.00'
}

// ==================== 列表数据 ====================
const loading = ref(false)
const searched = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  getList()
}

async function getList() {
  const kw = keyword.value.trim()
  if (!kw) {
    message.warning('请输入查询关键字')
    return
  }
  if (kw.length > 200) {
    message.warning('输入内容过长，请核对')
    return
  }

  loading.value = true
  searched.value = true
  try {
    const res = await searchVasOrder({
      searchType: searchType.value,
      keyword: kw,
      page: page.value,
      pageSize: pageSize.value,
    })
    tableData.value = res.data?.list || []
    total.value = res.data?.page?.totalCount || 0
    page.value = res.data?.page?.page || 1
  } catch {
    tableData.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '订单编号', key: 'orderId', dataIndex: 'orderId', width: 200, ellipsis: true },
  { title: '订单状态', key: 'status', width: 100 },
  { title: '应用信息', key: 'appInfo', width: 220 },
  { title: '产品信息', key: 'productInfo', width: 180 },
  { title: '所属企业', key: 'company', width: 160 },
  { title: 'License', key: 'license', width: 160, align: 'center' },
  { title: '用户ID', key: 'userId', dataIndex: 'userId', width: 120, ellipsis: true },
  { title: '支付信息', key: 'payInfo', width: 160 },
  { title: '支付单号', key: 'outTradeNo', dataIndex: 'outTradeNo', width: 180, ellipsis: true },
  { title: '套餐信息', key: 'packageInfo', width: 160 },
  { title: '创建时间', key: 'createdAt', width: 200 },
  { title: '操作', key: 'action', fixed: 'right', width: 120, align: 'center' },
]

// ==================== 详情弹窗（复用） ====================
const detailVisible = ref(false)
const detailOrderId = ref('')

function openDetail(orderId) {
  detailOrderId.value = orderId
  detailVisible.value = true
}
</script>

<template>
  <hmContainer>
    <!-- 查询条件区 -->
    <a-card variant="borderless" class="mb-12">
      <div class="flex items-center gap-12">
        <a-space-compact>
          <a-select
            v-model:value="searchType"
            style="width: 120px"
            @change="onTypeChange"
            :options="searchTypeOptions"
          />
          <a-input
            v-model:value="keyword"
            :placeholder="placeholderMap[searchType]"
            style="width: 400px"
            :maxlength="200"
            allow-clear
            @press-enter="handleSearch"
          />
        </a-space-compact>
        <a-button type="primary" :loading="loading" @click="handleSearch">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
      </div>
    </a-card>

    <!-- 查询结果 -->
    <a-card v-if="searched" variant="borderless" :loading="loading">
      <!-- 结果摘要 -->
      <div v-if="total > 0" class="mb-12 c-secondary text-13">
        本次查询匹配 {{ total }} 条记录
      </div>

      <!-- 表格 -->
      <a-table :data-source="tableData" :columns="columns" :scroll="{ x: 2100 }" row-key="orderId" bordered size="middle"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + tableData.indexOf(record) + 1 }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="(statusMap[record.status] || {}).color">{{ (statusMap[record.status] || {}).label || '-' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'appInfo'">
            <div>{{ record.appName || '-' }}</div>
            <div class="c-secondary text-12">
              {{ platformTypeKV[record.appPlatformType] || '' }}{{ record.appPlatformType && record.appPlatformRegion ? ' · ' : '' }}{{ Ragionkv[record.appPlatformRegion] || '' }}
            </div>
            <div class="c-secondary text-12">ID: {{ record.appId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'productInfo'">
            <div>{{ record.productName || '-' }}</div>
            <div class="c-secondary text-12">ID: {{ record.productId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'company'">
            <template v-if="isPlatform">
              <div>{{ record.appCompanyName || '-' }}</div>
              <div class="c-secondary text-12">ID: {{ record.appCompanyId || '-' }}</div>
            </template>
          </template>
          <template v-else-if="column.key === 'license'">{{ record.license || '-' }}</template>
          <template v-else-if="column.key === 'payInfo'">
            <div>{{ getPayChannel(record.paymentChannel) }}</div>
            <div>{{ getCurrency(record.currency) }} · {{ fmtPrice(record.amount) }}</div>
          </template>
          <template v-else-if="column.key === 'packageInfo'">
            <div>{{ record.packageName || '-' }}</div>
            <div class="c-secondary text-12">ID: {{ record.packageId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            <div>{{ fmtUnixUTC(record.createdAt) }} (UTC)</div>
            <div class="c-secondary text-12">{{ fmtUnix(record.createdAt) }} (Local)</div>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="openDetail(record.orderId)">
              <template #icon><EyeOutlined /></template>详情
            </a-button>
          </template>
        </template>
        <template #emptyText><a-empty v-if="!loading" description="未查询到相关订单，请核对查询条件" /></template>
      </a-table>
    </a-card>

    <!-- 首次进入引导 -->
    <a-empty
      v-if="!searched"
      description="请选择查询类型并输入关键字后点击查询"
    />

    <!-- 详情弹窗（复用已有组件） -->
    <Detail v-model="detailVisible" :order-id="detailOrderId" />
  </hmContainer>
</template>
