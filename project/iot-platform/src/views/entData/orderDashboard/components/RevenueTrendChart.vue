<template>
  <a-card variant="borderless" class="dash-card">
    <div class="flex items-center justify-between card-title">
      <h3 class="text-18 font-bold m-0">营收趋势</h3>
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
import { fen2yuan } from '@/utils/index'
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
        const idx = params[0]?.dataIndex ?? 0
        const row = list[idx] || {}
        const header = row.date || ''
        const items = [
          ['有效营收(¥)', row.revenueCny, '¥'],
          ['退款金额(¥)', row.refundCny, '¥'],
          ['有效营收($)', row.revenueUsd, '$'],
          ['退款金额($)', row.refundUsd, '$'],
        ]
        const lines = items
          .map(([name, v, symbol]) => `<div style="display:flex;align-items:center;gap:4px"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${seriesColor[name]}"></span>${name}: ${symbol}${fen2yuan(v)}</div>`)
          .join('')
        return `${header}<br/>${lines}`
      },
    },
    legend: { data: ['有效营收(¥)', '退款金额(¥)', '有效营收($)', '退款金额($)'], top: 0 },
    grid: { left: 12, right: 16, top: 32, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: dates,
      axisLabel: { formatter: (v) => formatXLabel(v) },
    },
    yAxis: { type: 'value' },
    series: [
      { name: '有效营收(¥)', type: 'bar', stack: 'cny', data: list.map((i) => fen2yuan(i.revenueCny)), itemStyle: { color: '#91cc75' }, barMaxWidth: 20 },
      { name: '退款金额(¥)', type: 'bar', stack: 'cny', data: list.map((i) => fen2yuan(i.refundCny)), itemStyle: { color: '#ee6666' }, barMaxWidth: 20 },
      { name: '有效营收($)', type: 'bar', stack: 'usd', data: list.map((i) => fen2yuan(i.revenueUsd)), itemStyle: { color: '#5470c6' }, barMaxWidth: 20 },
      { name: '退款金额($)', type: 'bar', stack: 'usd', data: list.map((i) => fen2yuan(i.refundUsd)), itemStyle: { color: '#fc8452' }, barMaxWidth: 20 },
    ],
  }
}

const seriesColor = {
  '有效营收(¥)': '#91cc75',
  '退款金额(¥)': '#ee6666',
  '有效营收($)': '#5470c6',
  '退款金额($)': '#fc8452',
}

function formatXLabel(v) {
  if (!v) return ''
  if (granularity.value === 'month') {
    return v.length >= 7 ? v.slice(2) : v
  }
  return v.length >= 10 ? v.slice(5) : v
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
