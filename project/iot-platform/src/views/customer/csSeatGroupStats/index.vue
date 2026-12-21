<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import * as echarts from 'echarts'
import { getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'
import { getSeatGroupInbound } from '@/api/customer/admin/csStats.js'

const { message } = App.useApp()

const loading = ref(false)
const dailyAvg = ref([])
const trend = ref([])
const updatedAt = ref('')

const filterCompanyId = ref(undefined)
const companyOptions = ref([])

const rangeType = ref('today')
const customStart = ref(null)
const customEnd = ref(null)

const rangeOptions = [
  { value: 'today', label: '今天' },
  { value: 'yesterday', label: '昨天' },
  { value: '7d', label: '近7天' },
  { value: '30d', label: '近30天' },
  { value: 'custom', label: '自定义' },
]

const tableColumns = [
  { title: '客服组名称', dataIndex: 'seatGroupName', key: 'seatGroupName', width: 160 },
  { title: '所属企业', key: 'enterpriseName', width: 180 },
  {
    title: '总进线量',
    dataIndex: 'totalInbound',
    key: 'totalInbound',
    width: 110,
    align: 'center',
    sorter: (a, b) => (a.totalInbound || 0) - (b.totalInbound || 0),
  },
  {
    title: '有数据天数',
    dataIndex: 'days',
    key: 'days',
    width: 120,
    align: 'center',
    sorter: (a, b) => (a.days || 0) - (b.days || 0),
  },
  {
    title: '日均进线量',
    key: 'dailyAvg',
    width: 130,
    align: 'center',
    sorter: (a, b) => (a.dailyAvg || 0) - (b.dailyAvg || 0),
  },
]

function getDateRange() {
  if (rangeType.value === 'custom' && customStart.value && customEnd.value) {
    return {
      start: dayjs(customStart.value).startOf('day').unix(),
      end: dayjs(customEnd.value).add(1, 'day').startOf('day').unix(),
    }
  }
  const today = dayjs().startOf('day')
  if (rangeType.value === 'today') {
    return { start: today.unix(), end: today.add(1, 'day').unix() }
  }
  if (rangeType.value === 'yesterday') {
    return { start: today.subtract(1, 'day').unix(), end: today.unix() }
  }
  const days = rangeType.value === '7d' ? 7 : 30
  return { start: today.subtract(days, 'day').unix(), end: today.add(1, 'day').unix() }
}

async function fetchCompanyOptions() {
  try {
    const res = await getCsEnterpriseOptions({})
    if (res.code !== 0) return
    companyOptions.value = (res.data?.list || []).map((item) => ({
      value: item.companyId,
      label: item.name || item.companyId,
    }))
  } catch {
    // 企业列表拉取失败不阻塞统计
  }
}

async function reload() {
  loading.value = true
  try {
    const range = getDateRange()
    const res = await getSeatGroupInbound({
      companyId: filterCompanyId.value || undefined,
      startTime: range.start,
      endTime: range.end,
    })
    if (res.code !== 0) return
    dailyAvg.value = res.data?.dailyAvgByGroup || []
    trend.value = res.data?.dailyTrend || []
    updatedAt.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
  } catch {
    message.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// ---------- 图表 ----------
const barRef = ref(null)
const lineRef = ref(null)
let barChart = null
let lineChart = null

function buildBarOption() {
  const data = dailyAvg.value
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const p = Array.isArray(params) ? params[0] : params
        const item = data[p.dataIndex]
        if (!item) return ''
        return `<strong>${item.seatGroupName}</strong><br/>
          所属企业: ${item.enterpriseName || '-'}<br/>
          日均进线量: ${Number(item.dailyAvg || 0).toFixed(2)}<br/>
          总计: ${item.totalInbound || 0} / ${item.days || 0}天`
      },
    },
    grid: { left: 100, right: 40, top: 30, bottom: 80 },
    xAxis: {
      type: 'category',
      data: data.map((d) => d.seatGroupName),
      axisLabel: { rotate: 30, fontSize: 12 },
    },
    yAxis: { type: 'value', name: '日均进线量', axisLabel: { fontSize: 12 } },
    series: [
      {
        name: '日均进线量',
        type: 'bar',
        barMaxWidth: 50,
        data: data.map((d) => ({
          value: Number(d.dailyAvg || 0),
          itemStyle: { color: '#409EFF', borderRadius: [4, 4, 0, 0] },
        })),
      },
    ],
  }
}

function buildLineOption() {
  const groups = new Map()
  for (const p of trend.value) {
    if (!groups.has(p.seatGroupId)) {
      groups.set(p.seatGroupId, { name: p.seatGroupName, data: [] })
    }
    groups.get(p.seatGroupId).data.push([p.statDate, p.count || 0])
  }

  const dateSet = new Set()
  for (const g of groups.values()) {
    for (const [d] of g.data) dateSet.add(d)
  }
  const allDates = [...dateSet].sort()
  const series = [...groups.values()].map((g) => {
    const dataMap = new Map(g.data)
    return {
      name: g.name || '未知客服组',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      data: allDates.map((d) => dataMap.get(d) ?? 0),
    }
  })

  return {
    tooltip: { trigger: 'axis' },
    legend: { type: 'scroll', bottom: 0, textStyle: { fontSize: 12 } },
    grid: { left: 60, right: 30, top: 20, bottom: 50 },
    xAxis: { type: 'category', data: allDates, axisLabel: { rotate: 30, fontSize: 11 } },
    yAxis: { type: 'value', name: '进线量', axisLabel: { fontSize: 12 } },
    series,
  }
}

function renderCharts() {
  if (barRef.value) {
    if (!barChart) barChart = echarts.init(barRef.value)
    barChart.setOption(buildBarOption(), true)
    barChart.resize()
  }
  if (lineRef.value) {
    if (!lineChart) lineChart = echarts.init(lineRef.value)
    lineChart.setOption(buildLineOption(), true)
    lineChart.resize()
  }
}

function handleResize() {
  barChart?.resize()
  lineChart?.resize()
}

function exportCSV() {
  if (!dailyAvg.value.length) {
    message.warning('无数据可导出')
    return
  }
  const header = '客服组名称,所属企业,总进线量,天数,日均进线量\n'
  const rows = dailyAvg.value
    .map(
      (d) =>
        `${d.seatGroupName},${d.enterpriseName || '-'},${d.totalInbound || 0},${d.days || 0},${Number(
          d.dailyAvg || 0
        ).toFixed(2)}`
    )
    .join('\n')
  const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `客服组进线统计_${dayjs().format('YYYY-MM-DD')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

watch([rangeType, customStart, customEnd], () => {
  if (rangeType.value === 'custom') {
    if (customStart.value && customEnd.value) reload()
  } else {
    reload()
  }
})

watch(
  [dailyAvg, trend],
  async () => {
    await nextTick()
    renderCharts()
  },
  { deep: true }
)

onMounted(async () => {
  await fetchCompanyOptions()
  await reload()
  await nextTick()
  renderCharts()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  barChart?.dispose()
  lineChart?.dispose()
  barChart = null
  lineChart = null
})
</script>

<template>
  <hmContainer>
    <a-spin :spinning="loading">
      <div class="flex items-center" style="justify-content: flex-end; margin-bottom: 16px">
        <div style="font-size: 12px; color: #909399">
          数据更新时间：{{ updatedAt || '-' }}
        </div>
      </div>

      <div class="flex items-center gap-12 mb-12 flex-wrap">
        <a-select
          v-model:value="filterCompanyId"
          :options="companyOptions"
          placeholder="按企业筛选"
          allow-clear
          show-search
          option-filter-prop="label"
          style="width: 200px"
          @change="reload"
        />
        <a-radio-group
          v-model:value="rangeType"
          :options="rangeOptions"
          option-type="button"
          button-style="solid"
        />
        <template v-if="rangeType === 'custom'">
          <a-date-picker v-model:value="customStart" placeholder="开始日期" style="width: 150px" />
          <a-date-picker v-model:value="customEnd" placeholder="结束日期" style="width: 150px" />
        </template>
        <div class="flex-1"></div>
        <a-button :disabled="!dailyAvg.length" @click="exportCSV">导出 CSV</a-button>
      </div>

      <a-card variant="borderless" class="mb-12">
        <template #title><span class="chart-title">日均进线量对比</span></template>
        <div v-show="dailyAvg.length" ref="barRef" class="chart-box"></div>
        <a-empty
          v-if="!dailyAvg.length"
          description="暂无数据 — 所选时间范围内没有进线记录"
          style="padding: 60px 0"
        />
      </a-card>

      <a-card variant="borderless" class="mb-12">
        <template #title><span class="chart-title">每日进线趋势</span></template>
        <div v-show="trend.length" ref="lineRef" class="chart-box"></div>
        <a-empty v-if="!trend.length" description="暂无趋势数据" style="padding: 60px 0" />
      </a-card>

      <a-card variant="borderless">
        <template #title><span class="chart-title">数据明细</span></template>
        <a-table
          :data-source="dailyAvg"
          :columns="tableColumns"
          row-key="seatGroupId"
          size="middle"
          bordered
          :pagination="false"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'enterpriseName'">{{ record.enterpriseName || '-' }}</template>
            <template v-else-if="column.key === 'dailyAvg'">{{ Number(record.dailyAvg || 0).toFixed(2) }}</template>
          </template>
          <template #emptyText>
            <a-empty v-if="!loading" description="暂无数据" />
          </template>
        </a-table>
      </a-card>
    </a-spin>
  </hmContainer>
</template>

<style scoped>
.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.chart-box {
  width: 100%;
  height: 350px;
}
</style>
