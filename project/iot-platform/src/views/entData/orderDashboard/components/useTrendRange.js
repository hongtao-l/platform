import { ref, computed, watch } from 'vue'
import dayjs from 'dayjs'
import { message } from 'antdv-next'
import { getTrend } from '@/api/entData/orderDashboard'

// ============ 共享时间范围（订单量趋势 + 营收趋势同源） ============
// 模块级单例：两个趋势组件调用 useTrendRange() 拿到的是同一份状态，天然联动，无需父组件中转。
const timeRangeOptions = [
  { label: '近7天', value: '7d', granularity: 'day', days: 7 },
  { label: '近30天', value: '30d', granularity: 'day', days: 30 },
  { label: '本月', value: 'thisMonth', granularity: 'day', monthMode: true },
  { label: '近3个月', value: '3m', granularity: 'month', months: 3 },
  { label: '近6个月', value: '6m', granularity: 'month', months: 6 },
  { label: '近一年', value: '1y', granularity: 'month', months: 12 },
]

const rangeKey = ref('7d')
const trendList = ref([])
const trendLoading = ref(false)

const rangeOptions = timeRangeOptions.map(({ label, value }) => ({ label, value }))
const currentRange = computed(() => timeRangeOptions.find((i) => i.value === rangeKey.value))
const granularity = computed(() => currentRange.value?.granularity || 'day')

// 计算起止秒时间戳（结束取当日 23:59:59）
function calcRange(opt) {
  const end = dayjs().endOf('day')
  let start
  if (opt.monthMode) {
    start = dayjs().startOf('month')
  } else if (opt.days) {
    start = dayjs().subtract(opt.days - 1, 'day').startOf('day')
  } else {
    // 月粒度按自然月锚定月初（近3个月 = 当前月及前 2 个月，含当前月）
    // 若从"今天往前 N 个月"起算，首月会被截断（如 06-18 起），导致同一月份在不同区间取值不同
    start = dayjs().startOf('month').subtract(opt.months - 1, 'month')
  }
  return { startTime: start.unix(), endTime: end.unix() }
}

async function loadTrend() {
  trendLoading.value = true
  const { startTime, endTime } = calcRange(currentRange.value)
  try {
    const res = await getTrend({ startTime, endTime, granularity: granularity.value })
    if (res.code === 0) trendList.value = Array.isArray(res.data?.list) ? res.data.list : []
    else message.error(res.message || '趋势数据获取失败')
  } catch {
    message.error('趋势数据获取失败')
  } finally {
    trendLoading.value = false
  }
}

// 时间范围切换 → 自动刷新双趋势；immediate 保证模块首次被引入（任一趋势图挂载前）即拉取一次首屏数据
watch(rangeKey, () => {
  loadTrend()
}, { immediate: true })

export function useTrendRange() {
  return {
    rangeKey,
    rangeOptions,
    granularity,
    trendList,
    trendLoading,
    setRangeKey: (val) => {
      rangeKey.value = val
    },
    loadTrend,
  }
}
