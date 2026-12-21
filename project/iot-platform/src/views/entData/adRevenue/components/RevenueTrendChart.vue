<script setup>
import * as echarts from 'echarts'
import { ref, onMounted, watch, onUnmounted } from 'vue'

const props = defineProps({
  data: { type: Array, default: () => [] },
  rangeType: { type: Number, default: 1 },
})
const emit = defineEmits(['range-change'])

const rangeOptions = [
  { label: '近7天', value: 1 },
  { label: '近30天', value: 2 },
  { label: '本月', value: 3 },
  { label: '近3个月', value: 4 },
  { label: '近6个月', value: 5 },
  { label: '近一年', value: 6 },
]

const chartRef = ref(null)
let chart = null
// 受控：内部 current 与父级 rangeType 双向同步
const current = ref(props.rangeType)
watch(() => props.rangeType, (v) => { current.value = v })

// 长周期后端下发 YYYY-MM（切片取 YY-MM），短周期下发 YYYY-MM-DD（切片取 MM-DD）
const isLongRange = () => current.value >= 4
const axisLabel = (d) => {
  if (!d) return ''
  return isLongRange() ? d.slice(2) : d.slice(5)
}
const yuan = (v) => ((Number(v) || 0) / 100).toFixed(2)

function buildOption() {
  const dates = props.data.map((x) => axisLabel(x.date))
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: ['广告收益(¥)', '广告收益($)'], bottom: 0 },
    grid: { left: 60, right: 20, top: 30, bottom: 45 },
    xAxis: { type: 'category', data: dates, boundaryGap: false, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', min: 0, axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      {
        name: '广告收益(¥)', type: 'line', data: props.data.map((x) => yuan(x.revenueCny)),
        smooth: true, lineStyle: { color: '#5470c6' }, itemStyle: { color: '#5470c6' },
        areaStyle: { color: 'rgba(84, 112, 198, 0.12)' },
      },
      {
        name: '广告收益($)', type: 'line', data: props.data.map((x) => yuan(x.revenueUsd)),
        smooth: true, lineStyle: { color: '#91cc75' }, itemStyle: { color: '#91cc75' },
        areaStyle: { color: 'rgba(145, 204, 117, 0.12)' },
      },
    ],
  }
}

function render() {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildOption())
}
function handleResize() { chart?.resize() }

onMounted(() => {
  render()
  window.addEventListener('resize', handleResize)
})
watch(() => props.data, () => render(), { deep: true })
onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <a-card variant="borderless" class="trend-card">
    <div class="trend-header">
      <span class="block-title">广告收益趋势</span>
      <span class="divider" />
      <span class="range-label">时间范围</span>
      <a-select v-model:value="current" size="small" class=" w-120!" :options="rangeOptions"
        @change="(v) => emit('range-change', v)" />
    </div>
    <div ref="chartRef" class="chart-box" />
  </a-card>
</template>

<style scoped>
.trend-card {
  height: 100%;
}
.trend-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.block-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.divider {
  width: 1px;
  height: 16px;
  background: #d9d9d9;
  margin: 0 4px;
}
.range-label {
  color: #909399;
  font-size: 13px;
}

.chart-box {
  width: 100%;
  height: 300px;
}
</style>
