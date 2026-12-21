<script setup>
import * as echarts from 'echarts'
import { ref, onMounted, watch, onUnmounted } from 'vue'

const props = defineProps({
  data: { type: Array, default: () => [] }
})

const chartRef = ref(null)
let chart = null

function buildOption() {
  const dates = props.data.map(d => d.date.slice(5))
  const onlineCounts = props.data.map(d => d.onlineCount || 0)

  return {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const p = params[0]
        return `<div style="font-weight:bold;margin-bottom:4px;">${p.axisValue}</div>
          <div>${p.marker}在线设备：<b>${p.value.toLocaleString()}</b></div>`
      }
    },
    grid: { left: 50, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    series: [
      {
        name: '在线设备',
        type: 'line',
        data: onlineCounts,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color: '#E6A23C', width: 2 },
        itemStyle: { color: '#E6A23C' },
        areaStyle: { color: 'rgba(230, 162, 60, 0.1)' }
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
    <template #title><span class="chart-title">近7日在线设备趋势</span></template>
    <div ref="chartRef" class="chart-box" />
  </a-card>
</template>

<style scoped>
.chart-title { font-size: 15px; font-weight: 600; color: #303133; }
.chart-box { width: 100%; height: 300px; }
</style>
