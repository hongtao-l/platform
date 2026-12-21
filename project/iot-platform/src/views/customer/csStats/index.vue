<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { App } from 'antdv-next'
import { CheckOutlined, CopyOutlined, DownloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import * as echarts from 'echarts'
import { getSeatList } from '@/api/customer/ent/csSeat.js'
import CsTodoTag from '@/components/CsTodoTag.vue'
import {
  getAuditSessions,
  getAIPerformance,
  getAgentEfficiency,
  getCloseRate,
  getContentFilterLogs,
  getDashboardOverview,
  getEfficiency,
  getEscalationReasons,
  getHourlyDistribution,
  getKnowledgeStats,
  getOnlineDuration,
  getOnlineRate,
  getResolutionDistribution,
  getSatisfaction,
  getSeatPerformance,
  getSessionTrend,
  getStatsReport,
  assignSession,
  getQueueConfig,
  saveQueueConfig as saveQueueConfigAPI,
} from '@/api/customer/ent/csStats.js'

const { message } = App.useApp()

const props = defineProps({ onlyTab: { type: String, default: '' } })
const route = useRoute()
const activeTab = ref(props.onlyTab || route.meta?.tab || (typeof route.query.tab === 'string' && route.query.tab ? route.query.tab : 'overview'))
watch(
  () => [route.meta?.tab, route.query.tab],
  ([metaTab, queryTab]) => {
    const tab = metaTab || (typeof queryTab === 'string' ? queryTab : '')
    if (tab) activeTab.value = tab
  }
)
watch(
  () => props.onlyTab,
  (tab) => {
    if (tab) activeTab.value = tab
  }
)
const pageTitle = computed(() => {
  if (props.onlyTab === 'overview') return '客服效能统计'
  if (props.onlyTab === 'online') return '客服组进线统计'
  return ''
})

const range = ref([])
const dimension = ref('day')
const loading = ref(false)

const rangeParams = computed(() => {
  if (!range.value || range.value.length !== 2) return {}
  return {
    startTime: dayjs(range.value[0]).unix(),
    endTime: dayjs(range.value[1]).unix(),
  }
})

const filterParams = computed(() => ({
  ...rangeParams.value,
  dimension: dimension.value,
}))

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function percent(v) {
  return `${(Number(v || 0) * 100).toFixed(1)}%`
}

// ---------- 概览（对齐 ServiceAgent 客服效能统计） ----------
const dimensionOptions = [
  { value: 'day', label: '日' },
  { value: 'week', label: '周' },
  { value: 'month', label: '月' },
]

const statDimension = ref('day')
const statCompanyId = ref('')
const statProductLineId = ref(undefined)
const statSeatId = ref(undefined)
const statRange = ref(null)

const statParams = computed(() => ({
  companyId: statCompanyId.value || undefined,
  seatId: statSeatId.value || undefined,
  dimension: statDimension.value,
  // 后端暂未消费 productLineId，按源页保留传参
  productLineId: statProductLineId.value || undefined,
  ...(statRange.value && statRange.value.length === 2
    ? {
        startTime: dayjs(statRange.value[0]).startOf('day').unix(),
        endTime: dayjs(statRange.value[1]).endOf('day').unix(),
      }
    : {}),
}))

function resetStatFilter() {
  statDimension.value = 'day'
  statSeatId.value = undefined
  statRange.value = null
  fetchOverview()
}

const seatPerf = ref([])
const statCloseRate = ref(null)
const knowledgeStats = ref([])

const statSeatColumns = [
  { title: '席位 ID', dataIndex: 'seatId', key: 'seatId', width: 100 },
  { title: '坐席昵称', dataIndex: 'nickname', key: 'nickname', width: 140 },
  { title: '接待人数', dataIndex: 'receptionCount', key: 'receptionCount', width: 120, align: 'center' },
  { title: '平均首次响应(秒)', key: 'avgFirstResponseSeconds', width: 160, align: 'center' },
  { title: '平均处理时长(秒)', key: 'avgHandleSeconds', width: 160, align: 'center' },
]

const statKnowledgeColumns = [
  { title: '席位 ID', dataIndex: 'seatId', key: 'seatId', width: 100 },
  { title: '有效知识点数', dataIndex: 'approvedCandidates', key: 'approvedCandidates', width: 140, align: 'center' },
  { title: 'AI 评价覆盖率', key: 'ratingCoverage', width: 140, align: 'center' },
  { title: '已评分会话', dataIndex: 'ratedSessions', key: 'ratedSessions', width: 120, align: 'center' },
  { title: '已关闭会话', dataIndex: 'closedSessions', key: 'closedSessions', width: 120, align: 'center' },
]

const statOnlineColumns = [
  { title: '席位 ID', dataIndex: 'seatId', key: 'seatId', width: 80 },
  { title: '坐席昵称', key: 'nickname', width: 120 },
  { title: '总在线时长', key: 'onlineSeconds', width: 140, align: 'center' },
  { title: '工作天数', key: 'workDays', width: 90, align: 'center' },
  { title: '在线率', key: 'onlineRate', width: 100, align: 'center' },
]

// 企业端坐席效率（对齐源页 AgentEfficiency 表格结构）
const entAgentColumns = [
  { title: '席位 ID', dataIndex: 'seatId', key: 'seatId', width: 100 },
  { title: '坐席昵称', key: 'nickname', width: 160 },
  {
    title: '会话量',
    dataIndex: 'sessionCount',
    key: 'sessionCount',
    sorter: (a, b) => (a.sessionCount || 0) - (b.sessionCount || 0),
    defaultSortOrder: 'descend',
  },
]

function onlineRateColor(rate) {
  const value = Number(rate || 0)
  if (value >= 0.8) return '#52c41a'
  if (value >= 0.5) return '#e1c29b'
  return '#ff4d4f'
}

async function fetchOverview() {
  loading.value = true
  try {
    const [p, c, k] = await Promise.all([
      getSeatPerformance(statParams.value),
      getCloseRate(statParams.value),
      getKnowledgeStats(statParams.value),
    ])
    if (p.code === 0) seatPerf.value = p.data?.list || []
    if (c.code === 0) statCloseRate.value = c.data || null
    if (k.code === 0) knowledgeStats.value = k.data?.list || []
  } finally {
    loading.value = false
  }
}

// ---------- 坐席绩效 ----------
const perf = ref([])
const perfLoading = ref(false)
const perfColumns = [
  { title: '坐席', key: 'nickname', width: 180 },
  { title: '接待人数', dataIndex: 'receptionCount', key: 'receptionCount', width: 110, align: 'center' },
  { title: '平均首次响应(秒)', key: 'firstResponse', width: 160, align: 'center' },
  { title: '平均处理时长(秒)', key: 'handle', width: 160, align: 'center' },
]

async function fetchPerf() {
  perfLoading.value = true
  try {
    const res = await getSeatPerformance(filterParams.value)
    if (res.code !== 0) return
    perf.value = res.data?.list || []
  } finally {
    perfLoading.value = false
  }
}

// ---------- 质检 ----------
const auditList = ref([])
const auditTotal = ref(0)
const auditPage = ref(1)
const auditPageSize = ref(20)
const auditLoading = ref(false)
const auditFilter = reactive({ aiRatingMin: undefined, aiRatingMax: undefined, resolutionStatus: '' })

const auditColumns = [
  { title: '会话ID', dataIndex: 'sessionId', key: 'sessionId', width: 220 },
  { title: '区域', dataIndex: 'regionCode', key: 'regionCode', width: 90, align: 'center' },
  { title: '坐席ID', dataIndex: 'assignedSeatId', key: 'assignedSeatId', width: 100, align: 'center' },
  { title: 'AI评分', key: 'aiRating', width: 90, align: 'center' },
  { title: '解决状态', key: 'resolutionStatus', width: 120, align: 'center' },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100, align: 'center' },
  { title: '升级', key: 'escalated', width: 80, align: 'center' },
  { title: '开始时间', key: 'startedAt', width: 170 },
  { title: '操作', key: 'action', width: 90, align: 'center' },
]

const auditPagination = computed(() => ({
  current: auditPage.value,
  pageSize: auditPageSize.value,
  total: auditTotal.value,
  onChange: (cur, size) => {
    auditPage.value = cur
    auditPageSize.value = size
    fetchAudit()
  },
}))

async function fetchAudit() {
  auditLoading.value = true
  try {
    const res = await getAuditSessions({
      ...filterParams.value,
      aiRatingMin: auditFilter.aiRatingMin,
      aiRatingMax: auditFilter.aiRatingMax,
      resolutionStatus: auditFilter.resolutionStatus || undefined,
      page: auditPage.value,
      pageSize: auditPageSize.value,
    })
    if (res.code !== 0) return
    auditList.value = res.data?.list || []
    auditTotal.value = res.data?.total || 0
  } finally {
    auditLoading.value = false
  }
}

// ---------- 内容过滤 ----------
const filterList = ref([])
const filterTotal = ref(0)
const filterPage = ref(1)
const filterPageSize = ref(20)
const filterLoading = ref(false)
const filterDirection = ref('')

const filterColumns = [
  { title: '会话ID', dataIndex: 'sessionId', key: 'sessionId', width: 220 },
  { title: '方向', key: 'direction', width: 90, align: 'center' },
  { title: '命中词', dataIndex: 'triggeredWord', key: 'triggeredWord', width: 160 },
  { title: '处理', dataIndex: 'action', key: 'action', width: 100, align: 'center' },
  { title: '时间', key: 'createdAt', width: 170 },
]

const filterPagination = computed(() => ({
  current: filterPage.value,
  pageSize: filterPageSize.value,
  total: filterTotal.value,
  onChange: (cur, size) => {
    filterPage.value = cur
    filterPageSize.value = size
    fetchFilterLogs()
  },
}))

async function fetchFilterLogs() {
  filterLoading.value = true
  try {
    const res = await getContentFilterLogs({
      direction: filterDirection.value || undefined,
      page: filterPage.value,
      pageSize: filterPageSize.value,
    })
    if (res.code !== 0) return
    filterList.value = res.data?.list || []
    filterTotal.value = res.data?.total || 0
  } finally {
    filterLoading.value = false
  }
}

function handleSearch() {
  if (activeTab.value === 'overview') fetchOverview()
  if (activeTab.value === 'perf') fetchPerf()
  if (activeTab.value === 'audit') {
    auditPage.value = 1
    fetchAudit()
  }
  if (activeTab.value === 'filter') {
    filterPage.value = 1
    fetchFilterLogs()
  }
  if (activeTab.value === 'online') fetchOnline()
  if (activeTab.value === 'ai') fetchAI()
  if (activeTab.value === 'trend') fetchTrend()
  if (activeTab.value === 'report') fetchReport()
}

// ---------- 在线与效率 ----------
const onlineDur = ref([])
const onlineRate = ref([])
const efficiency = ref(null)
const agentEff = ref([])

const onlineColumns = [
  { title: '坐席', key: 'nickname' },
  { title: '在线时长(小时)', key: 'hours', width: 140, align: 'center' },
  { title: '应在线(小时)', key: 'scheduled', width: 140, align: 'center' },
  { title: '在线率', key: 'rate', width: 110, align: 'center' },
]
const agentEffColumns = [
  { title: '坐席', key: 'nickname' },
  { title: '会话量', dataIndex: 'sessionCount', key: 'sessionCount', width: 100, align: 'center' },
  { title: '平均处理时长(秒)', key: 'handle', width: 140, align: 'center' },
  { title: '平均首次响应(秒)', key: 'first', width: 140, align: 'center' },
  { title: '解决率', key: 'resolved', width: 100, align: 'center' },
]

async function fetchOnline() {
  loading.value = true
  try {
    const [d, r, e, a] = await Promise.all([
      getOnlineDuration(filterParams.value),
      getOnlineRate(filterParams.value),
      getEfficiency(filterParams.value),
      getAgentEfficiency(filterParams.value),
    ])
    if (d.code === 0) onlineDur.value = d.data?.list || []
    if (r.code === 0) onlineRate.value = r.data?.list || []
    if (e.code === 0) efficiency.value = e.data
    if (a.code === 0) agentEff.value = a.data?.list || []
  } finally {
    loading.value = false
  }
}

const onlineRows = computed(() => {
  const rateMap = {}
  onlineRate.value.forEach((x) => (rateMap[x.seatId] = x))
  return onlineDur.value.map((x) => ({
    ...x,
    scheduledSeconds: rateMap[x.seatId]?.scheduledSeconds || 0,
    workDays: rateMap[x.seatId]?.workDays || 0,
    rate: rateMap[x.seatId]?.rate || 0,
  }))
})

// ---------- AI 与解决 ----------
const aiPerf = ref(null)
const satisfaction = ref(null)
const resolution = ref([])

async function fetchAI() {
  loading.value = true
  try {
    const [a, s, r, e] = await Promise.all([
      getAIPerformance(filterParams.value),
      getSatisfaction(filterParams.value),
      getResolutionDistribution(filterParams.value),
      getEscalationReasons(filterParams.value),
    ])
    if (a.code === 0) aiPerf.value = a.data
    if (s.code === 0) satisfaction.value = s.data
    if (r.code === 0) resolution.value = r.data?.list || []
    if (e.code === 0) escalation.value = e.data?.items || []
  } finally {
    loading.value = false
  }
}

const escalation = ref([])

// ---------- 会话指派 ----------
const assignOpen = ref(false)
const assignSaving = ref(false)
const assignSessionId = ref('')
const assignSeatId = ref(undefined)

function openAssign(record) {
  assignSessionId.value = record.sessionId
  assignSeatId.value = undefined
  assignOpen.value = true
}

async function submitAssign() {
  if (!assignSeatId.value) {
    message.warning('请输入坐席ID')
    return
  }
  assignSaving.value = true
  try {
    const res = await assignSession(assignSessionId.value, assignSeatId.value)
    if (res.code !== 0) return
    message.success(`已指派给 ${res.data?.seatName || '坐席'}`)
    assignOpen.value = false
    fetchAudit()
  } finally {
    assignSaving.value = false
  }
}

// ---------- 趋势与报告 ----------
const trend = ref([])
const hourly = ref([])
const report = ref(null)
const reportRef = ref(null)

async function fetchTrend() {
  loading.value = true
  try {
    const [t, h] = await Promise.all([getSessionTrend(filterParams.value), getHourlyDistribution(filterParams.value)])
    if (t.code === 0) trend.value = t.data?.list || []
    if (h.code === 0) hourly.value = h.data?.list || []
  } finally {
    loading.value = false
  }
}

async function fetchReport() {
  loading.value = true
  try {
    const res = await getStatsReport(filterParams.value)
    if (res.code === 0) report.value = res.data
  } finally {
    loading.value = false
  }
}

function handleTabChange(key) {
  if (key === 'overview') fetchOverview()
  if (key === 'perf') fetchPerf()
  if (key === 'audit') fetchAudit()
  if (key === 'filter') fetchFilterLogs()
  if (key === 'online') fetchOnline()
  if (key === 'ai') fetchAI()
  if (key === 'trend') fetchTrend()
  if (key === 'report') fetchReport()
}

// ---------- 企业端单视图（对齐 ServiceAgent StatsPage） ----------
const enterpriseParams = computed(() => ({
  seatId: statSeatId.value || undefined,
  ...(statRange.value && statRange.value.length === 2
    ? {
        startTime: dayjs(statRange.value[0]).startOf('day').unix(),
        endTime: dayjs(statRange.value[1]).endOf('day').unix(),
      }
    : {}),
}))

const entSeatOptions = ref([])
const dashboard = ref(null)
const trendDimension = ref('day')
const trendDimensionOptions = [
  { value: 'day', label: '日' },
  { value: 'week', label: '周' },
  { value: 'month', label: '月' },
]
// 排队配置：对齐原版 enterprises.config_json.queue_config
const queueConfig = reactive({ initial_intake: 10, max_concurrent: 20 })
const queueConfigLoading = ref(false)
const queueConfigSaving = ref(false)
const queueIntakeOptions = [10, 20, 30]

async function loadQueueConfig() {
  queueConfigLoading.value = true
  try {
    const res = await getQueueConfig({})
    if (res.code !== 0 || !res.data) return
    queueConfig.initial_intake = Number(res.data.initialIntake) || 10
    queueConfig.max_concurrent = Number(res.data.maxConcurrent) || 20
  } finally {
    queueConfigLoading.value = false
  }
}

async function saveQueueConfig() {
  if (!queueConfig.max_concurrent || queueConfig.max_concurrent < 1) {
    message.warning('最大同时接待数必须为正整数')
    return
  }
  queueConfigSaving.value = true
  try {
    const res = await saveQueueConfigAPI({
      initialIntake: queueConfig.initial_intake,
      maxConcurrent: queueConfig.max_concurrent,
    })
    if (res.code !== 0) return
    if (res.data) {
      queueConfig.initial_intake = Number(res.data.initialIntake) || queueConfig.initial_intake
      queueConfig.max_concurrent = Number(res.data.maxConcurrent) || queueConfig.max_concurrent
    }
    message.success('排队配置已保存')
  } catch {
    message.error('保存失败，请稍后重试')
  } finally {
    queueConfigSaving.value = false
  }
}
const reportLoading = ref(false)

function formatSeconds(seconds) {
  const total = Math.max(0, Math.round(Number(seconds || 0)))
  return `${Math.floor(total / 60)}分${total % 60}秒`
}

function ratioPercent(count, total) {
  return `${(Number(total || 0) > 0 ? (Number(count || 0) / Number(total)) * 100 : 0).toFixed(1)}%`
}

async function loadEntSeatOptions() {
  try {
    const res = await getSeatList({ page: 1, pageSize: 200 })
    if (res.code !== 0) return
    entSeatOptions.value = res.data?.list || []
  } catch {
    // 坐席列表失败不阻塞统计
  }
}

const safe = (promise) => promise.catch(() => null)

async function reloadEnterprise() {
  loading.value = true
  try {
    const p = enterpriseParams.value
    const [overviewRes, perfRes, closeRes, knowRes, effRes, aiRes, satRes, trendRes, hourRes, resRes, escRes, agRes, durRes, rateRes] =
      await Promise.all([
        safe(getDashboardOverview(p)),
        safe(getSeatPerformance(p)),
        safe(getCloseRate(p)),
        safe(getKnowledgeStats(p)),
        safe(getEfficiency(p)),
        safe(getAIPerformance(p)),
        safe(getSatisfaction(p)),
        safe(getSessionTrend(p)),
        safe(getHourlyDistribution(p)),
        safe(getResolutionDistribution(p)),
        safe(getEscalationReasons(p)),
        safe(getAgentEfficiency(p)),
        safe(getOnlineDuration(p)),
        safe(getOnlineRate(p)),
      ])
    if (overviewRes?.code === 0) dashboard.value = overviewRes.data || null
    if (perfRes?.code === 0) seatPerf.value = perfRes.data?.list || []
    if (closeRes?.code === 0) statCloseRate.value = closeRes.data || null
    if (knowRes?.code === 0) knowledgeStats.value = knowRes.data?.list || []
    if (effRes?.code === 0) efficiency.value = effRes.data || null
    if (aiRes?.code === 0) aiPerf.value = aiRes.data || null
    if (satRes?.code === 0) satisfaction.value = satRes.data || null
    if (trendRes?.code === 0) trend.value = trendRes.data?.list || []
    if (hourRes?.code === 0) hourly.value = hourRes.data?.list || []
    if (resRes?.code === 0) resolution.value = resRes.data?.list || []
    if (escRes?.code === 0) escalation.value = escRes.data?.items || []
    if (agRes?.code === 0) agentEff.value = agRes.data?.list || []
    if (durRes?.code === 0) onlineDur.value = durRes.data?.list || []
    if (rateRes?.code === 0) onlineRate.value = rateRes.data?.list || []
    await nextTick()
    renderAllCharts()
  } finally {
    loading.value = false
  }
}

// 图表
const trendRef = ref(null)
const satisfactionRef = ref(null)
const resolutionRef = ref(null)
const hourlyRef = ref(null)
const escalationRef = ref(null)
let trendChart = null
let satisfactionChart = null
let resolutionChart = null
let hourlyChart = null
let escalationChart = null

const resolutionLabels = { resolved: '已解决', unresolved: '未解决', unknown: '未知' }
const escalationLabels = { keyword_trigger: '关键词触发', uncertain_accumulation: '不确定累积' }

const trendSeries = computed(() => {
  const list = trend.value || []
  if (trendDimension.value === 'day') {
    return list.map((i) => ({ period: i.statDate, count: Number(i.total || 0) }))
  }
  const buckets = new Map()
  for (const item of list) {
    const d = dayjs(item.statDate)
    if (!d.isValid()) continue
    const key = trendDimension.value === 'week' ? d.startOf('week').format('YYYY-MM-DD') : d.format('YYYY-MM')
    buckets.set(key, (buckets.get(key) || 0) + Number(item.total || 0))
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([period, count]) => ({ period, count }))
})

function renderTrendChart() {
  if (!trendChart) return
  const points = trendSeries.value
  trendChart.setOption(
    {
      tooltip: { trigger: 'axis' },
      grid: { left: 50, right: 20, top: 20, bottom: 30 },
      xAxis: { type: 'category', data: points.map((d) => d.period) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          type: 'line',
          data: points.map((d) => d.count),
          smooth: true,
          areaStyle: { opacity: 0.15 },
          itemStyle: { color: '#409eff' },
        },
      ],
    },
    true
  )
}

function renderSatisfactionChart() {
  if (!satisfactionChart) return
  const distribution = satisfaction.value?.distribution || []
  const counts = [1, 2, 3, 4, 5].map((star) =>
    Number(distribution.find((d) => Number(d.rating) === star)?.count || 0)
  )
  satisfactionChart.setOption(
    {
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, top: 20, bottom: 30 },
      xAxis: { type: 'category', data: ['1星', '2星', '3星', '4星', '5星'] },
      yAxis: { type: 'value', minInterval: 1 },
      series: [{ type: 'bar', data: counts, itemStyle: { color: '#409eff', borderRadius: [4, 4, 0, 0] } }],
    },
    true
  )
}

function renderResolutionChart() {
  if (!resolutionChart) return
  resolutionChart.setOption(
    {
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0 },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          label: { show: true, formatter: '{b}\n{d}%' },
          data: (resolution.value || []).map((i) => ({
            name: resolutionLabels[i.status] || i.status || '-',
            value: Number(i.count || 0),
          })),
        },
      ],
    },
    true
  )
}

function renderHourlyChart() {
  if (!hourlyChart) return
  const counts = Array.from({ length: 24 }, (_, h) =>
    Number((hourly.value || []).find((d) => Number(d.hour) === h)?.count || 0)
  )
  hourlyChart.setOption(
    {
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, top: 20, bottom: 30 },
      xAxis: { type: 'category', data: Array.from({ length: 24 }, (_, h) => `${h}:00`) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [{ type: 'bar', data: counts, itemStyle: { color: '#67c23a', borderRadius: [4, 4, 0, 0] } }],
    },
    true
  )
}

function renderEscalationChart() {
  if (!escalationChart) return
  escalationChart.setOption(
    {
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0 },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          label: { show: true, formatter: '{b}\n{d}%' },
          data: (escalation.value || []).map((i) => ({
            name: escalationLabels[i.reason] || i.reason || '-',
            value: Number(i.count || 0),
          })),
        },
      ],
    },
    true
  )
}

function renderAllCharts() {
  if (trendRef.value && !trendChart) trendChart = echarts.init(trendRef.value)
  if (satisfactionRef.value && !satisfactionChart) satisfactionChart = echarts.init(satisfactionRef.value)
  if (resolutionRef.value && !resolutionChart) resolutionChart = echarts.init(resolutionRef.value)
  if (hourlyRef.value && !hourlyChart) hourlyChart = echarts.init(hourlyRef.value)
  if (escalationRef.value && !escalationChart) escalationChart = echarts.init(escalationRef.value)
  renderTrendChart()
  renderSatisfactionChart()
  renderResolutionChart()
  renderHourlyChart()
  renderEscalationChart()
}

function handleChartResize() {
  trendChart?.resize()
  satisfactionChart?.resize()
  resolutionChart?.resize()
  hourlyChart?.resize()
  escalationChart?.resize()
}

watch(trendDimension, async () => {
  await nextTick()
  renderTrendChart()
})

async function generateReport() {
  if (!statRange.value || statRange.value.length !== 2) {
    message.warning('请选择日期范围')
    return
  }
  reportLoading.value = true
  try {
    const res = await getStatsReport(enterpriseParams.value)
    if (res.code !== 0) return
    const data = res.data || null
    if (!data || !data.totalSessions) {
      report.value = null
      message.info('所选时间范围内无运营数据')
      return
    }
    report.value = data
    message.success('日报已生成')
    await nextTick()
    reportRef.value?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  } catch {
    message.error('生成日报失败，请稍后重试')
  } finally {
    reportLoading.value = false
  }
}

function copyReportText() {
  const r = report.value
  if (!r) return
  const lines = [
    '客服效能日报',
    `会话总量：${r.totalSessions ?? '-'}`,
    `关闭会话：${r.closedSessions ?? '-'}`,
    `升级会话：${r.escalatedSessions ?? '-'}`,
    `平均首响：${r.avgFirstResponseSeconds != null ? Number(r.avgFirstResponseSeconds).toFixed(1) : '-'}秒`,
    `平均处理时长：${r.avgHandleSeconds != null ? Number(r.avgHandleSeconds).toFixed(1) : '-'}秒`,
    `平均满意度：${r.avgRating != null ? Number(r.avgRating).toFixed(2) : '-'}`,
  ]
  navigator.clipboard
    .writeText(lines.join('\n'))
    .then(() => message.success('已复制'))
    .catch(() => message.error('复制失败'))
}

onMounted(() => {
  loadEntSeatOptions()
  loadQueueConfig()
  reloadEnterprise()
  window.addEventListener('resize', handleChartResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleChartResize)
  trendChart?.dispose()
  satisfactionChart?.dispose()
  resolutionChart?.dispose()
  hourlyChart?.dispose()
  escalationChart?.dispose()
  trendChart = null
  satisfactionChart = null
  resolutionChart = null
  hourlyChart = null
  escalationChart = null
})
</script>

<template>
  <!-- 企业端单视图：对齐 ServiceAgent StatsPage 布局 -->
  <hmContainer>
    <div class="stats-page">
      <a-alert
        class="mb-16"
        type="warning"
        show-icon
        :closable="false"
        message="TODO：功能开发中"
      />
      <!-- 全局筛选 -->
      <section class="filter-section">
        <div class="filter-left">
          <div class="filter-group">
            <label class="filter-label">排队配置</label>
            <div class="queue-row">
              <a-select
                v-model:value="queueConfig.initial_intake"
                :options="queueIntakeOptions.map((n) => ({ label: '初始接入 ' + n, value: n }))"
                :loading="queueConfigLoading"
                style="width: 120px"
              />
              <a-input-number
                v-model:value="queueConfig.max_concurrent"
                :min="1"
                :max="999"
                placeholder="最大并发"
                :disabled="queueConfigLoading"
                style="width: 96px"
              />
              <a-button
                type="primary"
                :loading="queueConfigSaving"
                :disabled="queueConfigLoading"
                @click="saveQueueConfig"
              >
                <template #icon><CheckOutlined /></template>保存
              </a-button>
            </div>
          </div>
          <div class="filter-divider"></div>
          <div class="filter-group">
            <label class="filter-label">筛选</label>
            <div class="filter-row">
              <a-select
                v-model:value="statSeatId"
                :options="[
                  { label: '全部客服', value: undefined },
                  ...entSeatOptions.map((s) => ({ label: s.name || s.username, value: s.seatId })),
                ]"
                placeholder="全部客服"
                style="width: 180px"
                @change="reloadEnterprise"
              />
              <a-range-picker
                v-model:value="statRange"
                value-format="YYYY-MM-DD"
                :placeholder="['开始日期', '结束日期']"
                size="small"
                style="width: 240px"
                @change="reloadEnterprise"
              />
            </div>
          </div>
        </div>
        <div class="filter-right">
          <a-button type="primary" :loading="reportLoading" @click="generateReport">
            <template #icon><DownloadOutlined /></template>
            生成日报
          </a-button>
        </div>
      </section>

      <a-spin :spinning="loading">
        <!-- 实时概览 -->
        <div class="realtime-overview">
          <div class="overview-cards">
            <div class="overview-card">
              <div class="card-label">在线坐席</div>
              <div class="card-value" style="color: #409eff">{{ dashboard ? dashboard.activeSeats ?? '-' : '-' }}</div>
            </div>
            <div class="overview-card">
              <div class="card-label">排队等待</div>
              <div class="card-value" style="color: #e6a23c">{{ dashboard ? dashboard.waitingSessions ?? 0 : '-' }}</div>
            </div>
            <div class="overview-card">
              <div class="card-label">进行中会话</div>
              <div class="card-value" style="color: #67c23a">{{ dashboard ? dashboard.activeSessions ?? '-' : '-' }}</div>
            </div>
            <div class="overview-card">
              <div class="card-label">今日已关闭</div>
              <div class="card-value" style="color: #909399">{{ dashboard ? dashboard.closedSessions ?? 0 : '-' }}</div>
            </div>
          </div>
        </div>

        <!-- 效率指标 + AI 表现 -->
        <section class="bento-grid-8-4">
          <div class="bento-left">
            <div class="efficiency-metrics">
              <div class="metric-cards">
                <div class="metric-card">
                  <div class="card-label">平均排队等待</div>
                  <div class="card-value">{{ efficiency ? formatSeconds(efficiency.avgQueueWaitSeconds) : '-' }}</div>
                </div>
                <div class="metric-card">
                  <div class="card-label">平均会话时长</div>
                  <div class="card-value">{{ efficiency ? formatSeconds(efficiency.avgSessionDurationSeconds) : '-' }}</div>
                </div>
                <div class="metric-card">
                  <div class="card-label">平均首次响应</div>
                  <div class="card-value">{{ efficiency ? formatSeconds(efficiency.avgFirstResponseSeconds) : '-' }}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="bento-right">
            <div class="ai-performance">
              <div class="metric-cards">
                <div class="metric-card">
                  <div class="card-label">转人工率</div>
                  <div class="card-value" style="color: #e6a23c">
                    {{ aiPerf ? ratioPercent(aiPerf.escalatedCount, aiPerf.totalSessions) : '-' }}
                  </div>
                  <div v-if="aiPerf" class="card-sub">{{ aiPerf.escalatedCount }} / {{ aiPerf.totalSessions }}</div>
                </div>
                <div class="metric-card">
                  <div class="card-label">AI 自主解决率</div>
                  <div class="card-value" style="color: #67c23a">{{ aiPerf ? percent(aiPerf.aiCloseRate) : '-' }}</div>
                  <div v-if="aiPerf" class="card-sub">{{ aiPerf.aiClosedCount }} / {{ aiPerf.totalSessions }}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 会话趋势 + 满意度 -->
        <section class="bento-grid-8-4">
          <div class="bento-left">
            <div class="session-trend">
              <div class="trend-toolbar">
                <a-radio-group
                  v-model:value="trendDimension"
                  :options="trendDimensionOptions"
                  option-type="button"
                  size="small"
                />
              </div>
              <div ref="trendRef" class="trend-chart"></div>
            </div>
          </div>
          <div class="bento-right">
            <div class="satisfaction-analysis">
              <div class="sat-top">
                <div class="avg-card">
                  <div class="card-label">平均满意度评分</div>
                  <div class="card-value">{{ satisfaction ? Number(satisfaction.avgRating || 0).toFixed(1) : '-' }}</div>
                </div>
              </div>
              <div ref="satisfactionRef" class="sat-chart"></div>
            </div>
          </div>
        </section>

        <!-- 解决状态分布 + 小时分布 -->
        <section class="bento-grid-4-8">
          <div class="bento-left">
            <div class="resolution-distribution">
              <div ref="resolutionRef" class="rd-chart"></div>
            </div>
          </div>
          <div class="bento-right">
            <div class="hourly-distribution">
              <div ref="hourlyRef" class="hourly-chart"></div>
            </div>
          </div>
        </section>

        <!-- 转人工原因 -->
        <div class="escalation-reasons">
          <div class="section-title-row">
            <h3 class="section-title">转人工原因</h3>
            <CsTodoTag note="功能开发中" />
          </div>
          <div ref="escalationRef" class="er-chart"></div>
        </div>

        <!-- 日报卡 -->
        <div v-if="report" ref="reportRef" class="report-card">
          <div class="report-header">
            <span class="report-title">日报</span>
            <a-button size="small" @click="copyReportText">
              <template #icon><CopyOutlined /></template>
              复制文本
            </a-button>
          </div>
          <div class="report-grid">
            <div class="rpt-item">
              <span class="rpt-label">会话总量</span>
              <span class="rpt-val">{{ report.totalSessions ?? '-' }}</span>
            </div>
            <div class="rpt-item">
              <span class="rpt-label">关闭会话</span>
              <span class="rpt-val">{{ report.closedSessions ?? '-' }}</span>
            </div>
            <div class="rpt-item">
              <span class="rpt-label">升级会话</span>
              <span class="rpt-val">{{ report.escalatedSessions ?? '-' }}</span>
            </div>
            <div class="rpt-item">
              <span class="rpt-label">平均首响(秒)</span>
              <span class="rpt-val">{{ report.avgFirstResponseSeconds != null ? Number(report.avgFirstResponseSeconds).toFixed(1) : '-' }}</span>
            </div>
            <div class="rpt-item">
              <span class="rpt-label">平均处理时长(秒)</span>
              <span class="rpt-val">{{ report.avgHandleSeconds != null ? Number(report.avgHandleSeconds).toFixed(1) : '-' }}</span>
            </div>
            <div class="rpt-item">
              <span class="rpt-label">平均满意度</span>
              <span class="rpt-val">{{ report.avgRating != null ? Number(report.avgRating).toFixed(2) : '-' }}</span>
            </div>
          </div>
        </div>

        <!-- 坐席效率 -->
        <section class="table-section">
          <div class="table-header">
            <h3 class="section-title">坐席效率</h3>
          </div>
          <div class="agent-efficiency">
            <a-table
              :data-source="agentEff"
              :columns="entAgentColumns"
              row-key="seatId"
              size="small"
              :pagination="false"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'nickname'">
                  {{ record.nickname || (record.seatId ? `坐席#${record.seatId}` : '-') }}
                </template>
                <template v-else-if="column.key === 'sessionCount'">
                  {{ Number(record.sessionCount || 0).toFixed(1) }}
                </template>
              </template>
              <template #emptyText>
                <a-empty description="暂无统计数据" />
              </template>
            </a-table>
          </div>
        </section>

        <!-- 接待维度 -->
        <section class="table-section">
          <h3 class="section-title">接待维度</h3>
          <div class="table-wrap">
            <a-table
              :data-source="seatPerf"
              :columns="statSeatColumns"
              row-key="seatId"
              size="small"
              :pagination="false"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'nickname'">
                  {{ record.nickname || (record.seatId ? `坐席#${record.seatId}` : '-') }}
                </template>
                <template v-else-if="column.key === 'avgFirstResponseSeconds'">
                  {{ Number(record.avgFirstResponseSeconds || 0).toFixed(1) }}
                </template>
                <template v-else-if="column.key === 'avgHandleSeconds'">
                  {{ Number(record.avgHandleSeconds || 0).toFixed(1) }}
                </template>
              </template>
              <template #emptyText>
                <a-empty description="暂无统计数据" />
              </template>
            </a-table>
          </div>
        </section>

        <!-- 结单维度 -->
        <section class="table-section">
          <h3 class="section-title">结单维度</h3>
          <div class="close-cards">
            <div class="close-card">
              <span class="close-label">关闭率</span>
              <span class="close-val">{{ percent(statCloseRate?.closeRate) }}</span>
              <span class="close-sub">
                {{ statCloseRate?.closedCount || 0 }} / {{ statCloseRate?.totalAssigned || 0 }}
              </span>
            </div>
            <div class="close-card">
              <span class="close-label">转人工率</span>
              <span class="close-val">{{ percent(statCloseRate?.escalationRate) }}</span>
              <span class="close-sub">
                {{ statCloseRate?.escalatedCount || 0 }} / {{ statCloseRate?.totalSessions || 0 }}
              </span>
            </div>
          </div>
        </section>

        <!-- 知识维度 -->
        <section class="table-section">
          <div class="section-title-row">
            <h3 class="section-title">知识维度</h3>
            <CsTodoTag note="功能开发中" />
          </div>
          <div class="table-wrap">
            <a-table
              :data-source="knowledgeStats"
              :columns="statKnowledgeColumns"
              row-key="seatId"
              size="small"
              :pagination="false"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'ratingCoverage'">
                  {{ percent(record.ratingCoverage) }}
                </template>
              </template>
              <template #emptyText>
                <a-empty description="暂无统计数据" />
              </template>
            </a-table>
          </div>
        </section>

        <!-- 在线维度 -->
        <section class="table-section">
          <div class="section-title-row">
            <h3 class="section-title">在线维度</h3>
            <CsTodoTag note="功能开发中" />
          </div>
          <div class="table-wrap">
            <a-table
              :data-source="onlineRows"
              :columns="statOnlineColumns"
              row-key="seatId"
              size="small"
              :pagination="false"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'nickname'">
                  {{ record.nickname || (record.seatId ? `坐席#${record.seatId}` : '-') }}
                </template>
                <template v-else-if="column.key === 'onlineSeconds'">
                  {{ Math.floor(Number(record.onlineSeconds || 0) / 3600) }}小时{{ Math.floor((Number(record.onlineSeconds || 0) % 3600) / 60) }}分
                </template>
                <template v-else-if="column.key === 'workDays'">{{ record.workDays || 0 }}</template>
                <template v-else-if="column.key === 'onlineRate'">
                  <span :style="{ color: onlineRateColor(record.rate), fontWeight: 700 }">{{ percent(record.rate) }}</span>
                </template>
              </template>
              <template #emptyText>
                <a-empty description="暂无统计数据" />
              </template>
            </a-table>
          </div>
        </section>
      </a-spin>
    </div>
  </hmContainer>

</template>

<style scoped>
.single-tab :deep(.ant-tabs-nav) {
  display: none;
}

/* ---------- 企业端单视图（对齐 ServiceAgent StatsPage） ---------- */
.stats-page { max-width: 100%; font-family: 'Inter', sans-serif; }

/* Filter Section */
.filter-section {
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  background: #f5f5f5; padding: 14px 18px; border-radius: 12px; margin-bottom: 20px; flex-wrap: wrap;
}
.filter-left { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.filter-group { display: flex; flex-direction: column; gap: 4px; }
.filter-label { font-size: 10px; font-weight: 800; color: rgba(0, 0, 0, 0.65); text-transform: uppercase; letter-spacing: 0.1em; }
.filter-divider { width: 1px; height: 36px; background: rgba(196, 198, 205, 0.3); }
.queue-row, .filter-row { display: flex; align-items: center; gap: 6px; }
.q-save-wrap { display: inline-flex; }
.filter-right { display: flex; align-items: center; }

/* Bento Grid Layouts */
.bento-grid-8-4 { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; margin-bottom: 16px; }
.bento-grid-4-8 { display: grid; grid-template-columns: 1fr 2fr; gap: 16px; margin-bottom: 16px; }
@media (max-width: 900px) {
  .bento-grid-8-4, .bento-grid-4-8 { grid-template-columns: 1fr; }
}

/* 卡片底色（等价 el-card shadow=never） */
.overview-card, .metric-card, .avg-card {
  background: #fff; border: 1px solid rgba(196, 198, 205, 0.1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); padding: 20px; box-sizing: border-box;
}

/* Realtime Overview */
.realtime-overview { margin-bottom: 20px; }
.overview-cards { display: flex; gap: 16px; flex-wrap: wrap; }
.overview-card { flex: 1; min-width: 180px; border-radius: 12px; }
.realtime-overview .card-label { font-size: 13px; color: #86868b; margin-bottom: 8px; }
.realtime-overview .card-value { font-size: 32px; font-weight: 700; }

/* Efficiency Metrics */
.efficiency-metrics { margin-bottom: 20px; }
.metric-cards { display: flex; gap: 16px; flex-wrap: wrap; }
.metric-card { flex: 1; min-width: 180px; border-radius: 12px; }
.efficiency-metrics .card-label { font-size: 13px; color: #86868b; margin-bottom: 8px; }
.efficiency-metrics .card-value { font-size: 24px; font-weight: 700; color: #1d1d1f; }

/* AI Performance */
.ai-performance { margin-bottom: 20px; }
.ai-performance .card-label { font-size: 13px; color: #86868b; margin-bottom: 8px; }
.ai-performance .card-value { font-size: 28px; font-weight: 700; }
.card-sub { font-size: 13px; color: #86868b; margin-top: 4px; }

/* Satisfaction Analysis */
.satisfaction-analysis { margin-bottom: 20px; }
.sat-top { margin-bottom: 12px; }
.avg-card { display: inline-block; border-radius: 12px; }
.satisfaction-analysis .card-label { font-size: 13px; color: #86868b; margin-bottom: 8px; }
.satisfaction-analysis .card-value { font-size: 32px; font-weight: 700; color: #1d1d1f; }
.sat-chart { width: 100%; height: 260px; }

/* Session Trend */
.session-trend { margin-bottom: 20px; }
.trend-toolbar { margin-bottom: 12px; }
.trend-chart { width: 100%; height: 300px; }

/* Distribution Charts */
.resolution-distribution { margin-bottom: 20px; }
.rd-chart { width: 100%; height: 300px; }
.hourly-distribution { margin-bottom: 20px; }
.hourly-chart { width: 100%; height: 300px; }
.escalation-reasons { margin-bottom: 20px; }
.er-chart { width: 100%; height: 300px; }

/* 图表卡片化（补 el-card 的外观，不改 DOM） */
.sat-chart, .trend-chart, .rd-chart, .hourly-chart, .er-chart {
  background: #fff; border-radius: 14px; border: 1px solid rgba(196, 198, 205, 0.1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); padding: 8px; box-sizing: border-box;
}

/* Report Card */
.report-card {
  background: #fff; border-radius: 14px; padding: 20px; margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); border: 1px solid rgba(196, 198, 205, 0.1);
}
.report-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.report-title { font-size: 14px; font-weight: 800; color: rgba(0, 0, 0, 0.88); }
.report-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.rpt-item { text-align: center; }
.rpt-label { display: block; font-size: 10px; font-weight: 700; color: rgba(0, 0, 0, 0.45); text-transform: uppercase; letter-spacing: 0.05em; }
.rpt-val { display: block; font-size: 24px; font-weight: 900; color: rgba(0, 0, 0, 0.88); margin-top: 2px; }

/* Table Sections */
.table-section { margin-bottom: 24px; }
.table-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.section-title { margin: 0 0 12px; font-size: 13px; font-weight: 800; color: rgba(0, 0, 0, 0.88); text-transform: uppercase; letter-spacing: 0.05em; }
.section-title-row { display: flex; align-items: center; margin-bottom: 12px; }
.section-title-row .section-title { margin-bottom: 0; }
.table-wrap {
  background: #fff; border-radius: 14px; overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); border: 1px solid rgba(196, 198, 205, 0.1);
}
.table-wrap :deep(.ant-table-thead > tr > th) {
  background: #fafafa; color: #606266; font-size: 13px; font-weight: 600;
  border-bottom: 1px solid #ebeef5;
}
.table-wrap :deep(.ant-table-tbody > tr > td) {
  font-size: 13px; color: rgba(0, 0, 0, 0.65);
}
.table-wrap :deep(.ant-table-pagination) { margin: 12px; }

/* Agent Efficiency */
.agent-efficiency {
  margin-bottom: 20px; background: #fff; border-radius: 14px; overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); border: 1px solid rgba(196, 198, 205, 0.1);
}

/* Close Rate Cards */
.close-cards { display: flex; gap: 16px; }
.close-card {
  flex: 1; padding: 20px; border-radius: 14px; background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); border: 1px solid rgba(196, 198, 205, 0.1);
}
.close-label { display: block; font-size: 10px; font-weight: 800; color: rgba(0, 0, 0, 0.65); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 6px; }
.close-val { display: block; font-size: 28px; font-weight: 900; color: rgba(0, 0, 0, 0.88); }
.close-sub { display: block; font-size: 11px; color: rgba(0, 0, 0, 0.45); margin-top: 4px; }

/* 移动端：网格单列、图表容器不溢出 */
@media (max-width: 767px) {
  .stats-page { padding: 0; }
  .bento-grid-8-4, .bento-grid-4-8 { grid-template-columns: 1fr; gap: 12px; }
  .report-grid { grid-template-columns: 1fr; }
  .filter-section { align-items: flex-start; }
  .close-cards { flex-direction: column; gap: 12px; }
  .agent-efficiency { padding: 12px; }
}
</style>
