<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, PlusOutlined } from '@antdv-next/icons'
import { getMallOpenList, getServiceSkuOptions } from '@/api/serviceMall.js'
import { fmtUnix } from '@/utils/index.js'
import { useAppStore } from '@/stores/app.js'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import OpenDrawer from './components/OpenDrawer.vue'
import OpenDetailDrawer from './components/OpenDetailDrawer.vue'

const appStore = useAppStore()

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const skuOptions = ref([])
const timeRange = ref([])
const searchForm = ref({
  keyword: '',
  companyId: '',
  openType: 0,
  skuId: '',
  status: 0,
})

const openTypeOptions = [
  { label: '全部', value: 0 },
  { label: '订单开通', value: 1 },
  { label: '后台开通', value: 2 },
]
const statusOptions = [
  { label: '全部', value: 0 },
  { label: '开通中', value: 1 },
  { label: '开通成功', value: 2 },
  { label: '开通失败', value: 3 },
  { label: '已关闭', value: 4 },
]

const statusMap = {
  1: { text: '开通中', color: 'processing' },
  2: { text: '开通成功', color: 'green' },
  3: { text: '开通失败', color: 'red' },
  4: { text: '已关闭', color: 'default' },
}

const drawerShow = ref(false)
const retryData = ref(null)
const detailShow = ref(false)
const detailOpenNo = ref('')

async function loadSkuOptions() {
  try {
    const res = await getServiceSkuOptions()
    if (res.code === 0) skuOptions.value = res.data?.list || []
  } catch { /* ignore */ }
}

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (searchForm.value.keyword) params.keyword = searchForm.value.keyword
    if (appStore.isPlatform && searchForm.value.companyId) params.companyId = searchForm.value.companyId
    if (searchForm.value.openType) params.openType = searchForm.value.openType
    if (searchForm.value.skuId) params.skuId = searchForm.value.skuId
    if (searchForm.value.status) params.status = searchForm.value.status
    if (timeRange.value?.length === 2) {
      params.openStartTime = timeRange.value[0].unix()
      params.openEndTime = timeRange.value[1].unix()
    }
    const res = await getMallOpenList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } catch { /* ignore */ } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  searchForm.value = { keyword: '', companyId: '', openType: 0, skuId: '', status: 0 }
  timeRange.value = []
  handleSearch()
}

function handleCreate() {
  retryData.value = null
  drawerShow.value = true
}

function handleRetry(row) {
  retryData.value = { ...row }
  drawerShow.value = true
}

function handleDrawerSuccess() {
  getList()
}

function openDetail(row) {
  detailOpenNo.value = row.openNo
  detailShow.value = true
}

function formatMoney(value, currency) {
  const symbol = currency === 'USD' ? '$' : '¥'
  return symbol + ((Number(value) || 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })
}

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

const columns = computed(() => {
  const base = [{ title: '开通编号', key: 'openNo', width: 190 }]
  if (appStore.isPlatform) base.push({ title: '所属企业', key: 'company', width: 190 })
  base.push(
    { title: '服务规格', key: 'sku', width: 200 },
    { title: '开通方式', key: 'openType', width: 110, align: 'center' },
    { title: '商城订单号', key: 'orderNo', width: 190 },
    { title: '开通时长', key: 'durationDays', width: 100, align: 'center' },
    { title: 'License', key: 'license', width: 170 },
    { title: '设备 ID', key: 'did', width: 170 },
    { title: '平台成本', key: 'platformCost', width: 120, align: 'right' },
    { title: '结算币种', key: 'currency', width: 100, align: 'center' },
    { title: '成本承担', key: 'costType', width: 210 },
    { title: '状态', key: 'status', width: 100, align: 'center' },
    { title: '开通时间', key: 'openedAt', width: 170 },
    { title: '操作', key: 'action', width: 150, align: 'center', fixed: 'right' },
  )
  return base
})

loadSkuOptions()
getList()
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="flex items-center justify-between mb-16">
        <div class="text-18 font-600">商城服务开通</div>
        <a-button v-hasPermi="'operation:mallServiceOpen:add'" type="primary" @click="handleCreate">
          <template #icon><PlusOutlined /></template>新增开通
        </a-button>
      </div>

      <a-alert type="info" show-icon :closable="false" class="mb-16"
        message="平台成本 = 每日单价 × 开通天数（跨月不影响），结算币种由 SaaS 按设备用户域返回；开通成功且成本承担为本企业时，按企业「赠送套餐」口径扣服务底价。" />

      <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
        <a-form-item>
          <a-input v-model:value="searchForm.keyword" placeholder="开通编号/订单号/License/DID" allow-clear
            style="width: 260px" />
        </a-form-item>
        <a-form-item v-if="appStore.isPlatform">
          <CompanySelect v-model="searchForm.companyId" :search-width="220" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.openType" style="width: 130px" :options="openTypeOptions" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.skuId" placeholder="服务 SKU" allow-clear show-search
            option-filter-prop="label" style="width: 200px"
            :options="skuOptions.map(s => ({ label: s.name, value: s.id }))" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.status" style="width: 130px" :options="statusOptions" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="timeRange" style="width: 240px" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch">
              <template #icon><SearchOutlined /></template>查询
            </a-button>
            <a-button @click="handleReset">
              <template #icon><ReloadOutlined /></template>重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :loading="loading" bordered :columns="columns" row-key="openNo"
        :pagination="tablePagination" :scroll="{ x: 2300 }" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'openNo'">
            <span class="font-mono">{{ record.openNo }}</span>
          </template>
          <template v-else-if="column.key === 'company'">
            <div>{{ record.companyName }}</div>
            <div class="text-12 color-#999">{{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'sku'">
            <div>{{ record.skuName }}</div>
            <div class="text-12 color-#999 font-mono">{{ record.skuId }}</div>
          </template>
          <template v-else-if="column.key === 'openType'">
            <a-tag :color="record.openType === 1 ? 'blue' : 'purple'">
              {{ record.openType === 1 ? '订单开通' : '后台开通' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'orderNo'">
            <span v-if="record.orderNo" class="font-mono">{{ record.orderNo }}</span>
            <span v-else>—</span>
          </template>
          <template v-else-if="column.key === 'durationDays'">
            {{ record.durationDays }} 天
          </template>
          <template v-else-if="column.key === 'license'">
            {{ record.license || '—' }}
          </template>
          <template v-else-if="column.key === 'did'">
            {{ record.did || '—' }}
          </template>
          <template v-else-if="column.key === 'platformCost'">
            {{ record.status === 2 ? formatMoney(record.platformCost, record.currency) : '—' }}
          </template>
          <template v-else-if="column.key === 'currency'">
            {{ record.status === 2 ? (record.currency || '—') : '—' }}
          </template>
          <template v-else-if="column.key === 'costType'">
            <a-tag v-if="record.costType === 2" color="default">平台承担</a-tag>
            <div v-else>
              <div>本企业</div>
              <div class="text-12 color-#999">
                <template v-if="record.status === 2">折扣 {{ record.discountRate }}%（实扣 ¥{{ formatMoney(record.actualCostCny, 'CNY') }}）</template>
                <template v-else>开通成功后计算折扣与实扣</template>
              </div>
            </div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusMap[record.status]?.color || 'default'">
              {{ statusMap[record.status]?.text || '-' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'openedAt'">
            {{ record.openedAt ? fmtUnix(record.openedAt) : '—' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space size="small">
              <a-button type="link" size="small" class="p-0" @click="openDetail(record)">详情</a-button>
              <a-button v-hasPermi="'operation:mallServiceOpen:retry'" v-if="record.status === 3" type="link" size="small" class="p-0"
                @click="handleRetry(record)">重新发起</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <OpenDrawer v-model:show="drawerShow" :retry-data="retryData" @success="handleDrawerSuccess" />
    <OpenDetailDrawer v-model:show="detailShow" :open-no="detailOpenNo" />
  </hmContainer>
</template>
