<script setup>
import { AccountBookOutlined, DownloadOutlined, EyeOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'

import { ref, reactive, computed, onMounted, watch } from 'vue'
import { App } from 'antdv-next'
import { getBillList, getBillSearchCondition, getBillTotal } from '@/api/share/adProfit.js'
import BillDetailDrawer from './components/BillDetailDrawer.vue'
import ManualAdjustDrawer from './components/ManualAdjustDrawer.vue'
import ExportMonthlyModal from './components/ExportMonthlyModal.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 平台企业作用域 ──
const scopeCompanyId = ref('')
// 企业下拉数据（含企业名称），用于人工冲账「支出企业」展示
const scopeCompanies = ref([])
const scopeCompanyName = computed(() => {
  const item = scopeCompanies.value.find(i => i.companyId === scopeCompanyId.value)
  return item?.companyName || ''
})
watch(scopeCompanyId, () => {
  page.value = 1
  // 切换企业：所有查询条件置空
  filter.toCompanyId = ''
  filter.dateRange = []
  fetchList()
  fetchSearchCondition()
  fetchTotal()
})

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
// 顶部统计卡片：独立接口返回，不随搜索条件变化
const totalCny = ref(0)
const totalUsd = ref(0)
// 总计：列表接口返回，跟随搜索条件变化
const filterCny = ref(0)
const filterUsd = ref(0)

// 本页小计（前端计算，参考设备分润支出页）
const subtotalCny = computed(() => {
  return tableData.value
    .filter(row => row.currency === 'CNY')
    .reduce((sum, row) => sum + (Number(row.shareAmount) || 0), 0)
})
const subtotalUsd = computed(() => {
  return tableData.value
    .filter(row => row.currency === 'USD')
    .reduce((sum, row) => sum + (Number(row.shareAmount) || 0), 0)
})

const filter = reactive({
  toCompanyId: '',
  dateRange: [],
})

const toCompanyOptions = ref([])

const billDrawerVisible = ref(false)
const billDetailId = ref(0)
const billDetailRow = ref(null)
const manualDrawerVisible = ref(false)
const exportVisible = ref(false)

// 平台账号必须先选择支出企业（平台代该企业冲账）
function openManualAdjust() {
  if (isPlatform.value && !scopeCompanyId.value) {
    message.warning('请先选择支出企业')
    return
  }
  manualDrawerVisible.value = true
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
function handlePageChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  fetchList()
}

async function fetchList() {
  // 平台账号未选择企业时页面为空，不请求后端
  if (isPlatform.value && !scopeCompanyId.value) {
    tableData.value = []
    total.value = 0
    filterCny.value = 0
    filterUsd.value = 0
    return
  }
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value, type: 1 }
    if (isPlatform.value) params.scopeCompanyId = scopeCompanyId.value
    if (filter.toCompanyId) params.companyId = filter.toCompanyId
    if (filter.dateRange && filter.dateRange.length === 2) {
      params.startDate = filter.dateRange[0]
      params.endDate = filter.dateRange[1]
    }
    const res = await getBillList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
      filterCny.value = res.data?.totalCny || 0
      filterUsd.value = res.data?.totalUsd || 0
    }
  } finally {
    loading.value = false
  }
}

// 顶部分润总额：独立接口，不随搜索条件变化
async function fetchTotal() {
  if (isPlatform.value && !scopeCompanyId.value) {
    totalCny.value = 0
    totalUsd.value = 0
    return
  }
  try {
    const res = await getBillTotal({ type: 1, scopeCompanyId: isPlatform.value ? scopeCompanyId.value : undefined })
    if (res.code === 0) {
      totalCny.value = res.data?.totalCny || 0
      totalUsd.value = res.data?.totalUsd || 0
    }
  } catch { /* ignore */ }
}

async function fetchSearchCondition() {
  if (isPlatform.value && !scopeCompanyId.value) {
    toCompanyOptions.value = []
    return
  }
  try {
    const res = await getBillSearchCondition({ type: 1, scopeCompanyId: isPlatform.value ? scopeCompanyId.value : undefined })
    if (res.code === 0) {
      toCompanyOptions.value = (res.data?.list || []).map(it => ({
        label: it.companyName || it.companyId,
        value: it.companyId,
      }))
    }
  } catch { /* ignore */ }
}

function handleSearch() { page.value = 1; fetchList() }
function handleReset() { filter.toCompanyId = ''; filter.dateRange = []; page.value = 1; fetchList() }

function openBillDetail(row) {
  billDetailId.value = row.id
  billDetailRow.value = row
  billDrawerVisible.value = true
}

const billTypeMap = { 1: '系统出账', 2: '人工冲账' }
function formatCurrency(val) { return val != null ? (Number(val) / 100).toFixed(2) : '0.00' }

const columns = computed(() => {
  const list = [
    { key: 'date', title: '账单日期', dataIndex: 'date', width: 120 },
    { key: 'toCompany', title: '分润下级', width: 160 },
  ]
  // 平台账号：展示支出企业（顶部所选企业，即分润分出方）
  if (isPlatform.value) {
    list.push({ key: 'expendCompany', title: '支出企业', width: 160 })
  }
  list.push(
    { key: 'app', title: '分润App', width: 140 },
    { key: 'totalIncome', title: '我的总收益', width: 130 },
    { key: 'activeDevice', title: '活跃设备数', width: 120 },
    { key: 'shareRate', title: '分润比例', width: 180 },
    { key: 'currency', title: '币种', width: 80 },
    { key: 'shareAmount', title: '分润金额', width: 130, sorter: (a, b) => (Number(a.shareAmount) || 0) - (Number(b.shareAmount) || 0) },
    { key: 'billType', title: '出账方式', width: 110 },
    { key: 'action', title: '操作', width: 100, fixed: 'right' },
  )
  return list
})

onMounted(() => { fetchList(); fetchSearchCondition(); fetchTotal() })
</script>

<template>
  <div class="ad-profit-expend">
    <div class="page-header">
      <h3>分润支出</h3>
    </div>

    <!-- 平台账号：企业作用域 -->
    <div v-if="isPlatform" class="mb-16">
      <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="adExpend" type="profit"
        placeholder="请选择企业查看广告分润支出" @loaded="scopeCompanies = $event" />
    </div>

    <div class="stat-row">
      <div class="stat-item">
        <span class="stat-label">分润总额（¥）</span>
        <span class="stat-value stat-value-cny">&yen;{{ formatCurrency(totalCny) }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">分润总额（$）</span>
        <span class="stat-value stat-value-usd">${{ formatCurrency(totalUsd) }}</span>
      </div>
    </div>

    <a-card class="search-card" variant="borderless">
      <a-form :model="filter" layout="inline" @submit.prevent>
        <a-form-item>
          <a-select v-model:value="filter.toCompanyId" clearable show-search allow-clear
            :option-filter-prop="['label', 'value']" placeholder="请选择分润下级" style="width: 240px"
            :options="toCompanyOptions" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="filter.dateRange" value-format="YYYY-MM-DD" format="YYYY-MM-DD"
            separator="至" :placeholder="['账单开始日期', '账单结束日期']" allow-clear />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card variant="borderless">
      <div class="toolbar">
        <a-button v-hasPermi="'share:adProfit:expend:export'" type="primary" @click="exportVisible = true"><template #icon><DownloadOutlined /></template>导出月账单</a-button>
        <a-button color="orange" variant="solid" :disabled="isPlatform && !scopeCompanyId" @click="openManualAdjust"><template #icon><AccountBookOutlined /></template>人工冲账</a-button>
      </div>
      <!-- 本页小计 & 搜索总计（小计前端计算，总计随搜索条件） -->
      <div class="stats-bar">
        <span>本页小计：<span class="subtotal">¥ {{ formatCurrency(subtotalCny) }}</span> <span class="subtotal">$ {{
          formatCurrency(subtotalUsd) }}</span></span>
        <span>搜索总计：<span class="total-stat">¥ {{ formatCurrency(filterCny) }}</span> <span class="total-stat">$ {{
          formatCurrency(filterUsd) }}</span></span>
      </div>
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" :scroll="{ x: isPlatform ? 1530 : 1370 }" @change="handlePageChange">
        <template #bodyCell="{ column, record }">
          <!-- 分润企业 -->
          <template v-if="column.key === 'toCompany'">
            <div>{{ record.toCompanyName || record.toCompanyId }}</div>
            <div class="text-gray">{{ record.toCompanyId }}</div>
          </template>
          <!-- 支出企业（平台账号：顶部所选企业，分润分出方） -->
          <template v-else-if="column.key === 'expendCompany'">
            <div>{{ scopeCompanyName || '—' }}</div>
            <div class="text-gray">{{ scopeCompanyId }}</div>
          </template>
          <!-- 分润App -->
          <template v-else-if="column.key === 'app'">
            <div>{{ record.appName || record.appIdentifier || '-' }}</div>
            <div v-if="record.appName && record.appIdentifier" class="text-gray">{{ record.appIdentifier }}</div>
          </template>
          <!-- 我的总收益 -->
          <template v-else-if="column.key === 'totalIncome'">
            <template v-if="record.billType === 2">-</template>
            <template v-else>{{ formatCurrency(record.totalIncome) }}</template>
          </template>
          <!-- 活跃设备数 -->
          <template v-else-if="column.key === 'activeDevice'">
            <template v-if="record.billType === 2">-</template>
            <a-tooltip v-else title="下级活跃 / 设备总活跃">
              <span>{{ record.activeDeviceCount }} / {{ record.totalActiveDeviceCount }}</span>
            </a-tooltip>
          </template>
          <!-- 分润比例 -->
          <template v-else-if="column.key === 'shareRate'">
            <template v-if="record.billType === 2">-</template>
            <template v-else>
              <span>{{ record.shareRate }}%</span>
              <a-tag v-for="(item, i) in record.countryRates" :key="i" class="country-rate-tag">{{ item.countryName ||
                item.country }} {{
                  item.rate }}%</a-tag>
            </template>
          </template>
          <!-- 币种 -->
          <template v-else-if="column.key === 'currency'">
            <a-tag class="currency-tag">{{ record.currency }}</a-tag>
          </template>
          <!-- 分润金额 -->
          <template v-else-if="column.key === 'shareAmount'">
            <span :style="{ color: record.shareAmount < 0 ? '#f56c6c' : '#409eff' }">
              {{ record.currency === 'CNY' ? '¥' : '$' }}{{ formatCurrency(record.shareAmount) }}
            </span>
          </template>
          <!-- 出账方式 -->
          <template v-else-if="column.key === 'billType'">
            <a-tooltip v-if="record.remark" :title="record.remark">
              <a-tag class="bill-type-tag" :class="{ 'bill-type-tag-manual': record.billType === 2 }">{{ billTypeMap[record.billType] || '-' }}</a-tag>
            </a-tooltip>
            <a-tag v-else class="bill-type-tag" :class="{ 'bill-type-tag-manual': record.billType === 2 }">{{ billTypeMap[record.billType] || '-' }}</a-tag>
          </template>
          <!-- 操作 -->
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="openBillDetail(record)"><template #icon><EyeOutlined /></template>查看明细</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <BillDetailDrawer :visible="billDrawerVisible" :bill-id="billDetailId" :bill="billDetailRow"
      @close="billDrawerVisible = false" />
    <ManualAdjustDrawer :visible="manualDrawerVisible"
      :company-id="isPlatform ? scopeCompanyId : ''" :company-name="isPlatform ? scopeCompanyName : ''"
      @close="(r) => { manualDrawerVisible = false; if (r) { fetchList(); fetchTotal() } }" />
    <ExportMonthlyModal :visible="exportVisible" type="expend"
      :scope-company-id="isPlatform ? scopeCompanyId : ''" @close="exportVisible = false" />
  </div>
</template>

<style scoped>
.ad-profit-expend {
  padding: 16px;
}

.page-header {
  margin-bottom: 16px;
}

.stat-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 280px;
  padding: 16px 20px;
  background-color: #ffffff;
  border: 1px solid #ebeef5;
  border-radius: 6px;
}

.stat-label {
  font-size: 13px;
  color: #909399;
}

.stat-value {
  font-size: 22px;
}

.stat-value-cny {
  color: rgb(22, 119, 255);
  font-weight: bold;
}

.stat-value-usd {
  color: rgb(82, 196, 26);
  font-weight: bold;
}

.search-card {
  margin-bottom: 16px;
}

.toolbar {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
}

.stats-bar {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 10px 12px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #606266;
  border: 1px solid #ebeef5;
  border-bottom: none;
}

.stats-bar .subtotal {
  font-weight: 600;
  color: #67c23a;
}

.stats-bar .total-stat {
  font-weight: 600;
  color: #409eff;
}

.stats-bar .subtotal+.subtotal,
.stats-bar .total-stat+.total-stat {
  margin-left: 20px;
}

.text-gray {
  color: #999;
  font-size: 12px;
}

.currency-tag {
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 2px;
  background-color: #f6ffed;
  color: #389e0d;
}

.bill-type-tag {
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 2px;
  background-color: #e6f4ff;
  color: #0958d9;
}

/* 人工冲账标签：橙色系，与系统出账蓝色区分 */
.bill-type-tag-manual {
  background-color: #fff7e6;
  color: #d46b08;
}

.country-rate-tag {
  margin-left: 4px;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 2px;
  background-color: #fff7e6;
  color: #d46b08;
}
</style>
