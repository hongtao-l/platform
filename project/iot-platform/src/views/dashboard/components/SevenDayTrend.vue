<script setup>
import * as echarts from 'echarts'
import { ref, onMounted, watch, onUnmounted } from 'vue'

const props = defineProps({
  data: { type: Array, default: () => [] }
})

const chartRef = ref(null)
let chart = null

// 金额: 后端单位"分", /100 转为"元"
const yuan = (v) => ((v || 0) / 100).toFixed(2)

function buildOption() {
  const dates = props.data.map(d => d.date.slice(5))
  const incomeCny = props.data.map(d => yuan(d.incomeCny))
  const incomeUsd = props.data.map(d => yuan(d.incomeUsd))
  const expenseCny = props.data.map(d => yuan(d.expenseCny))
  const expenseUsd = props.data.map(d => yuan(d.expenseUsd))

  return {
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['收入-CNY', '收入-USD', '支出-CNY', '支出-USD'],
      bottom: 0
    },
    grid: { left: 55, right: 20, top: 20, bottom: 40 },
    xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 11 } },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { type: 'dashed' } }
    },
    series: [
      {
        name: '收入-CNY', type: 'line', data: incomeCny, smooth: true,
        lineStyle: { color: '#67C23A' }, itemStyle: { color: '#67C23A' },
        areaStyle: { color: 'rgba(103, 194, 58, 0.1)' }
      },
      {
        name: '收入-USD', type: 'line', data: incomeUsd, smooth: true,
        lineStyle: { color: '#95D475' }, itemStyle: { color: '#95D475' },
        areaStyle: { color: 'rgba(149, 212, 117, 0.1)' }
      },
      {
        name: '支出-CNY', type: 'line', data: expenseCny, smooth: true,
        lineStyle: { color: '#F56C6C' }, itemStyle: { color: '#F56C6C' },
        areaStyle: { color: 'rgba(245, 108, 108, 0.1)' }
      },
      {
        name: '支出-USD', type: 'line', data: expenseUsd, smooth: true,
        lineStyle: { color: '#FAB6B6' }, itemStyle: { color: '#FAB6B6' },
        areaStyle: { color: 'rgba(250, 182, 182, 0.1)' }
      }
    ]
  }
}

function render() {
  if (!chartRef.value) return
  if (!chart) {
    chart = echarts.init(chartRef.value)
  }
  chart.setOption(buildOption())
}

onMounted(() => {
  render()
  window.addEventListener('resize', () => chart?.resize())
})

watch(() => props.data, () => render(), { deep: true })

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', () => chart?.resize())
})
</script>

<template>
  <a-card variant="borderless">
    <template #title>
      <span class="chart-title">收支近7天趋势</span>
    </template>
    <div ref="chartRef" class="chart-box" />
  </a-card>
</template>

<style scoped>
.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.chart-box {
  width: 100%;
  height: 300px;
}
</style>
