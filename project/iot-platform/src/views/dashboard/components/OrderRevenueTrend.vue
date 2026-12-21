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
  const subCny = props.data.map(d => yuan(d.subscribeCny))
  const subUsd = props.data.map(d => yuan(d.subscribeUsd))
  const nonSubCny = props.data.map(d => yuan(d.nonSubscribeCny))
  const nonSubUsd = props.data.map(d => yuan(d.nonSubscribeUsd))

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        let result = `<div style="font-weight:bold;margin-bottom:8px;">${params[0].axisValue}</div>`
        params.forEach(p => {
          result += `<div style="display:flex;justify-content:space-between;gap:20px;">
            <span>${p.marker}${p.seriesName}</span>
            <span style="font-weight:bold;">${p.value}</span>
          </div>`
        })
        return result
      }
    },
    legend: {
      data: ['订阅-CNY', '订阅-USD', '非订阅-CNY', '非订阅-USD'],
      bottom: 0,
      textStyle: { fontSize: 11 }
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
        name: '订阅-CNY',
        type: 'bar',
        stack: '订阅',
        data: subCny,
        itemStyle: { color: '#409EFF' },
        barMaxWidth: 36
      },
      {
        name: '订阅-USD',
        type: 'bar',
        stack: '订阅',
        data: subUsd,
        itemStyle: { color: '#79BBFF' },
        barMaxWidth: 36
      },
      {
        name: '非订阅-CNY',
        type: 'bar',
        stack: '非订阅',
        data: nonSubCny,
        itemStyle: { color: '#67C23A' },
        barMaxWidth: 36
      },
      {
        name: '非订阅-USD',
        type: 'bar',
        stack: '非订阅',
        data: nonSubUsd,
        itemStyle: { color: '#95D475' },
        barMaxWidth: 36
      }
    ]
  }
}

function render() {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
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
    <template #title><span class="chart-title">订单近7日收益</span></template>
    <div ref="chartRef" class="chart-box" />
  </a-card>
</template>

<style scoped>
.chart-title { font-size: 15px; font-weight: 600; color: #303133; }
.chart-box { width: 100%; height: 300px; }
</style>
