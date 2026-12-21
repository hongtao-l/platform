<script setup>
import { DownloadOutlined, SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { ref, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import MetricTable from './components/MetricTable.vue'
import RevenueTrendChart from './components/RevenueTrendChart.vue'
import { getSummary, getTrend, getRecordList, exportRecord } from '@/api/entData/adRevenue.js'
import { saveAs } from '@/utils/download.js'

const { message } = App.useApp()

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const exporting = ref(false)

// 核心指标（后端 /summary 返回，单位分）
const summaryData = ref(null)
// 趋势
const trendData = ref([])
const trendRange = ref(1) // 默认近7天

// 记录筛选：radioValue（快捷）与 dateRange（自定义）互斥
const quickOptions = [
  { label: '近7天', value: 7 },
  { label: '近15天', value: 15 },
  { label: '近30天', value: 30 },
  { label: '本月', value: 'month' },
  { label: '上月', value: 'lastMonth' },
]
const radioValue = ref(7)
const dateRange = ref([])

// a-table 内置分页（后端分页）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 根据快捷项计算 [start, end]（YYYY-MM-DD）
// 统计口径不含当日收益（账单 T+1），故区间上界统一取「昨天」
function calcQuickRange(val) {
  const today = dayjs()
  const yesterday = today.subtract(1, 'day')
  if (val === 'month') {
    const monthStart = today.startOf('month')
    // 月初 1 号时本月尚无完整自然日，下界回退为昨天
    const start = monthStart.isAfter(yesterday) ? yesterday : monthStart
    return [start.format('YYYY-MM-DD'), yesterday.format('YYYY-MM-DD')]
  }
  if (val === 'lastMonth') {
    return [
      today.subtract(1, 'month').startOf('month').format('YYYY-MM-DD'),
      today.subtract(1, 'month').endOf('month').format('YYYY-MM-DD'),
    ]
  }
  return [today.subtract(val, 'day').format('YYYY-MM-DD'), yesterday.format('YYYY-MM-DD')]
}

// 生效筛选参数（快捷或自定义取其一）
function activeDateParams() {
  if (radioValue.value !== null && radioValue.value !== '') return calcQuickRange(radioValue.value)
  if (dateRange.value && dateRange.value.length === 2) {
    return dateRange.value.map((d) => (dayjs.isDayjs(d) ? d.format('YYYY-MM-DD') : d))
  }
  return calcQuickRange(7) // 兜底近7天
}

async function fetchSummary() {
  try {
    const res = await getSummary()
    if (res.code === 0) summaryData.value = res.data
  } catch { /* 拦截器已提示 */ }
}

async function fetchTrend() {
  try {
    const res = await getTrend({ rangeType: trendRange.value })
    if (res.code === 0) trendData.value = res.data?.list || []
  } catch { /* 拦截器已提示 */ }
}

async function fetchList() {
  loading.value = true
  try {
    const [s, e] = activeDateParams()
    const res = await getRecordList({
      page: page.value,
      pageSize: pageSize.value,
      startDate: s,
      endDate: e,
    })
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } catch { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}

function handlePageChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  fetchList()
}

function onRadioChange() {
  if (radioValue.value) dateRange.value = [] // 选快捷清自定义
  page.value = 1
  fetchList()
}
function onRangeChange(dates) {
  radioValue.value = null // 选自定义清快捷
  if (dates && dates.length === 2) {
    page.value = 1
    fetchList()
  }
}
function handleSearch() { page.value = 1; fetchList() }
function handleReset() { radioValue.value = 7; dateRange.value = []; page.value = 1; fetchList() }
function onTrendChange() { fetchTrend() }

async function handleExport() {
  if (total.value === 0) { message.warning('没有可导出的数据'); return }
  exporting.value = true
  try {
    const [s, e] = activeDateParams()
    const blob = await exportRecord({ startDate: s, endDate: e })
    saveAs(blob, `广告收益导出_${dayjs().format('YYYYMMDD')}.csv`)
  } catch { /* 拦截器已提示 */ } finally {
    exporting.value = false
  }
}

const formatYuan = (v) => ((Number(v) || 0) / 100).toFixed(2)
const formatNum = (v) => (v === '' || v == null ? '-' : Number(v).toLocaleString('en-US'))
const sym = (cur) => (cur === 'USD' ? '$' : '¥')
const buildAppName = (r) => `${r.appName || ''}${r.platform ? '-' + r.platform : ''}${r.region ? '-' + r.region : ''}`
// 日期只展示年月日（后端 DATE() 经 parseTime 扫描可能带 T00:00:00Z 后缀，截取前 10 位）
const formatDate = (v) => (v ? String(v).slice(0, 10) : '-')

// 广告平台 tag 配色（UI：taku 橙 / fc 蓝 / admob 绿 / 未知灰）
function adTagClass(p) {
  if (p === 'taku') return 'tag-orange'
  if (p === 'fc') return 'tag-blue'
  if (p === 'admob') return 'tag-green'
  return 'tag-gray'
}

const columns = [
  { key: 'date', title: '日期', dataIndex: 'date', width: 110 },
  { key: 'app', title: 'App', width: 220 },
  { key: 'adPlatform', title: '广告平台', width: 110 },
  { key: 'currency', title: '币种', dataIndex: 'currency', width: 110 },
  { key: 'dau', title: '日活', dataIndex: 'dau', width: 100 },
  { key: 'requestDau', title: '请求日活', dataIndex: 'requestDau', width: 100 },
  { key: 'requestCount', title: '流量请求', dataIndex: 'requestCount', width: 110 },
  { key: 'impressionCount', title: '广告展示(次数)', dataIndex: 'impressionCount', width: 130 },
  { key: 'revenue', title: '收益金额', dataIndex: 'revenue', width: 130, align: 'right' },
  { key: 'platformFee', title: '平台抽佣', width: 130, align: 'right' },
  { key: 'netRevenue', title: '净收益', width: 130, align: 'right' },
]

onMounted(() => { fetchSummary(); fetchTrend(); fetchList() })
</script>

<template>
  <div class="ad-revenue-page">
    <h3 class="page-title">App广告收益</h3>

    <a-alert type="warning" show-icon class="page-alert"
      message="本页汇总本企业 App 接入鹤梦云 App SDK 后产生的广告收益：覆盖本企业名下 App（含各平台、区域版本），广告总收益扣除平台抽佣后即为企业净收益。" />

    <a-row :gutter="16" class="top-row">
      <a-col :span="8"><MetricTable :data="summaryData" /></a-col>
      <a-col :span="16">
        <RevenueTrendChart :data="trendData" :range-type="trendRange"
          @range-change="(v) => { trendRange = v; onTrendChange() }" />
      </a-col>
    </a-row>

    <a-card variant="borderless" class="record-card">
      <div class="record-toolbar">
        <span class="record-title">收益记录</span>
        <div class="record-filters">
          <a-space :size="8" wrap>
            <a-radio-group v-model:value="radioValue" option-type="button" :options="quickOptions"
              @change="onRadioChange" />
            <a-range-picker v-model:value="dateRange" format="YYYY-MM-DD" :allow-clear="false"
              separator="至" :placeholder="['开始日期', '结束日期']"
              :disabled-date="(d) => d && d.isAfter(dayjs(), 'day')" @change="onRangeChange" />
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
            <a-button v-hasPermi="'data:operationBoard:adRevenue:export'" color="green" variant="solid" :loading="exporting" @click="handleExport">
              <template #icon><DownloadOutlined /></template>导出
            </a-button>
          </a-space>
        </div>
      </div>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" row-key="index"
        :pagination="tablePagination" :scroll="{ x: 1600 }" @change="handlePageChange">
        <template #emptyText>暂无数据</template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'date'">{{ formatDate(record.date) }}</template>
          <template v-else-if="column.key === 'app'">
            <div>{{ buildAppName(record) }}</div>
            <div class="text-gray">{{ record.appIdentifier }}</div>
          </template>
          <template v-else-if="column.key === 'adPlatform'">
            <a-tag :class="adTagClass(record.adPlatform)">{{ record.adPlatform || '-' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'currency'">
            <a-tag :class="record.currency === 'CNY' ? 'tag-cny' : 'tag-usd'">
              {{ record.currency === 'CNY' ? '人民币' : '美元' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'dau'">{{ formatNum(record.dau) }}</template>
          <template v-else-if="column.key === 'requestDau'">{{ formatNum(record.requestDau) }}</template>
          <template v-else-if="column.key === 'requestCount'">{{ formatNum(record.requestCount) }}</template>
          <template v-else-if="column.key === 'impressionCount'">{{ formatNum(record.impressionCount) }}</template>
          <template v-else-if="column.key === 'revenue'">
            <span class="money-strong">{{ sym(record.currency) }}{{ formatYuan(record.revenue) }}</span>
          </template>
          <template v-else-if="column.key === 'platformFee'">
            <span class="money-gray">{{ sym(record.currency) }}0.00</span>
          </template>
          <template v-else-if="column.key === 'netRevenue'">
            <span class="money-strong">{{ sym(record.currency) }}{{ formatYuan(record.revenue) }}</span>
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<style scoped>
.ad-revenue-page {
  padding: 24px;
}
.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px;
}
.page-alert {
  margin-bottom: 16px;
}
.top-row {
  margin-bottom: 16px;
}
.record-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.record-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.record-filters {
  display: flex;
  align-items: center;
}
.text-gray {
  color: #909399;
  font-size: 12px;
}
.tag-orange {
  color: #fa8c16;
  background: rgba(250, 140, 22, 0.1);
  border-color: rgba(250, 140, 22, 0.25);
}
.tag-blue {
  color: #2f54eb;
  background: rgba(47, 84, 235, 0.1);
  border-color: rgba(47, 84, 235, 0.25);
}
.tag-green {
  color: #52c41a;
  background: rgba(82, 196, 26, 0.1);
  border-color: rgba(82, 196, 26, 0.25);
}
.tag-gray {
  color: #909399;
}
.tag-cny {
  color: #fa8c16;
  background: rgba(250, 140, 22, 0.1);
  border-color: rgba(250, 140, 22, 0.25);
}
.tag-usd {
  color: #1677ff;
  background: rgba(22, 119, 255, 0.1);
  border-color: rgba(22, 119, 255, 0.25);
}
.money-strong {
  font-weight: 600;
  color: #303133;
}
.money-gray {
  color: #909399;
}
</style>
