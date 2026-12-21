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
  const payingUsers = props.data.map(d => d.payingUsers)
  const payRate = props.data.map(d => d.payRate.toFixed(1))

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      formatter: (params) => {
        let result = `<div style="font-weight:bold;margin-bottom:8px;">${params[0].axisValue}</div>`
        params.forEach(p => {
          const unit = p.seriesName === '付费率' ? '%' : ''
          result += `<div style="display:flex;justify-content:space-between;gap:20px;">
            <span>${p.marker}${p.seriesName}</span>
            <span style="font-weight:bold;">${p.value}${unit}</span>
          </div>`
        })
        return result
      }
    },
    legend: {
      data: ['付费用户', '付费率'],
      bottom: 0,
      textStyle: { fontSize: 11 }
    },
    grid: { left: 50, right: 50, top: 20, bottom: 40 },
    xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 11 } },
    yAxis: [
      {
        type: 'value',
        axisLabel: { fontSize: 11 },
        splitLine: { lineStyle: { type: 'dashed' } }
      },
      {
        type: 'value',
        axisLabel: { fontSize: 11, formatter: '{value}%' },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '付费用户',
        type: 'bar',
        data: payingUsers,
        itemStyle: { color: '#409EFF' }
      },
      {
        name: '付费率',
        type: 'line',
        yAxisIndex: 1,
        data: payRate,
        smooth: true,
        lineStyle: { color: '#F56C6C', width: 2 },
        itemStyle: { color: '#F56C6C' },
        areaStyle: { color: 'rgba(245, 108, 108, 0.1)' }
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
    <template #title><span class="chart-title">用户近7天付费趋势</span></template>
    <div ref="chartRef" class="chart-box" />
  </a-card>
</template>

<style scoped>
.chart-title { font-size: 15px; font-weight: 600; color: #303133; }
.chart-box { width: 100%; height: 300px; }
</style>