<template>
  <a-card variant="borderless" class="dash-card">
    <div class="flex items-center justify-between card-title">
      <h3 class="text-18 font-bold m-0">订单量趋势</h3>
      <div class="flex items-center gap-8">
        <span class="text-14 text-[#666]">时间范围</span>
        <a-select v-model:value="rangeKey" :options="rangeOptions" style="width: 120px" @change="onRangeChange" />
      </div>
    </div>
    <a-spin :spinning="loading" class="dash-spin">
      <div class="chart-container" ref="chartRef"></div>
      <div v-if="!loading && isEmpty" class="chart-empty">
        <a-empty :image="simpleImage" description="暂无数据" />
      </div>
    </a-spin>
  </a-card>
</template>

<script setup>
import { ref, watch, computed, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { Empty } from 'antdv-next'
import { useTrendRange } from './useTrendRange.js'
import { useChartResize } from './useChartResize.js'

// 两张趋势图共享同一模块级时间范围/数据状态（useTrendRange 单例），范围切换刷新由 composable 内统一触发
const { rangeKey, rangeOptions, granularity, trendList: data, trendLoading: loading, setRangeKey } = useTrendRange()

const chartRef = ref(null)
let chart = null

const simpleImage = Empty.PRESENTED_IMAGE_SIMPLE
const isEmpty = computed(() => !(data.value && data.value.length))

const getInstance = () => chart
useChartResize(getInstance)

function onRangeChange(val) {
  setRangeKey(val)
}

function buildOption(list) {
  const dates = list.map((i) => i.date)
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const row = list[params[0]?.dataIndex ?? 0] || {}
        const header = row.date || ''
        const lines = params
          .map((p) => `${p.marker}${p.seriesName}: ${p.value ?? 0}`)
          .join('<br/>')
        return `${header}<br/>${lines}`
      },
    },
    legend: { data: ['订单量', '退款订单'], top: 0 },
    grid: { left: 12, right: 16, top: 32, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: dates,
      axisLabel: { formatter: (v) => formatXLabel(v) },
    },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
        name: '订单量',
        type: 'bar',
        data: list.map((i) => i.orderCnt),
        itemStyle: { color: '#5470c6' },
        barMaxWidth: 28,
      },
      {
        name: '退款订单',
        type: 'line',
        smooth: true,
        data: list.map((i) => i.refundOrderCnt),
        itemStyle: { color: '#ee6666' },
      },
    ],
  }
}

function formatXLabel(v) {
  if (!v) return ''
  if (granularity.value === 'month') {
    return v.length >= 7 ? v.slice(2) : v // YYYY-MM → YY-MM
  }
  return v.length >= 10 ? v.slice(5) : v // YYYY-MM-DD → MM-DD
}

function render() {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildOption(data.value || []), true)
}

// 首次挂载后渲染一次（初始数据可能已由首屏并发拉取到位）
onMounted(() => {
  if (!loading.value) nextTick(render)
})

// 数据/加载态变化 → 重绘
watch(
  () => [data.value, granularity.value, loading.value],
  () => {
    if (loading.value) return
    nextTick(render)
  },
  { deep: true }
)
</script>

<style scoped>
.card-title {
  margin-bottom: 16px;
  flex: none;
}
/* 图区：flex 铺满卡片剩余高度（Grid 等高拉伸），min-height 320 兜底与同行卡片对齐 */
.chart-container {
  position: relative;
  width: 100%;
  flex: 1 1 auto;
  min-height: 320px;
}
.chart-empty {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
</style>
