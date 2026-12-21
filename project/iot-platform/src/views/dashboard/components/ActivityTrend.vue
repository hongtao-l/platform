<script setup>
import * as echarts from 'echarts'
import { ref, onMounted, watch, onUnmounted } from 'vue'

const props = defineProps({
  data: { type: Array, default: () => [] }
})

const chartRef = ref(null)
let chart = null

function buildOption() {
  const dates = props.data.map(d => d.date)
  const counts = props.data.map(d => d.activeCount || 0)

  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 45, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value' },
    series: [
      {
        type: 'bar',
        data: counts,
        itemStyle: { color: '#409EFF', borderRadius: [4, 4, 0, 0] },
        barMaxWidth: 30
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
    <template #title><span class="chart-title">用户活跃趋势（7天）</span></template>
    <div ref="chartRef" class="chart-box" />
  </a-card>
</template>

<style scoped>
.chart-title { font-size: 15px; font-weight: 600; color: #303133; }
.chart-box { width: 100%; height: 300px; }
</style>
