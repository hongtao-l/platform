<script setup>
import * as echarts from 'echarts'
import { ref, onMounted, watch, onUnmounted } from 'vue'

const props = defineProps({
  data: { type: Object, default: () => ({}) }
})

const chartRef = ref(null)
let chart = null

function buildOption() {
  const current = props.data['本月'] || {}
  const compare = props.data['上月'] || {}

  const funnelData = [
    { value: current.visit || 0, name: '访问', rate: current.orderRate || 0 },
    { value: current.order || 0, name: '下单', rate: current.paymentRate || 0 },
    { value: current.payment || 0, name: '付款', rate: current.subRate || 0 },
    { value: current.subscribe || 0, name: '订阅', rate: 0 }
  ]

  const compareData = [
    { value: compare.visit || 0, name: '访问' },
    { value: compare.order || 0, name: '下单' },
    { value: compare.payment || 0, name: '付款' },
    { value: compare.subscribe || 0, name: '订阅' }
  ]

  return {
    tooltip: { 
      trigger: 'item',
      formatter: (params) => {
        const data = params.data
        let result = `<div style="font-weight:bold;margin-bottom:4px;">${params.name}</div>`
        result += `<div>数量: <span style="font-weight:bold;">${data.value}</span></div>`
        if (data.rate > 0) {
          result += `<div>转化率: <span style="font-weight:bold;color:#67C23A;">${data.rate.toFixed(1)}%</span></div>`
        }
        return result
      }
    },
    legend: { 
      data: ['本月', '上月'], 
      bottom: 0,
      textStyle: { fontSize: 11 }
    },
    series: [
      {
        name: '本月',
        type: 'funnel',
        left: '5%',
        top: '10%',
        bottom: '15%',
        width: '40%',
        min: 0,
        max: Math.max(current.visit || 0, compare.visit || 0) * 1.2,
        minSize: '0%',
        maxSize: '100%',
        sort: 'descending',
        gap: 2,
        label: {
          show: true,
          position: 'inside',
          formatter: (params) => {
            return `${params.name}\n${params.value}`
          },
          fontSize: 12
        },
        labelLine: {
          length: 10,
          lineStyle: {
            width: 1,
            type: 'solid'
          }
        },
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 1
        },
        emphasis: {
          label: {
            fontSize: 14
          }
        },
        data: funnelData
      },
      {
        name: '上月',
        type: 'funnel',
        left: '55%',
        top: '10%',
        bottom: '15%',
        width: '40%',
        min: 0,
        max: Math.max(current.visit || 0, compare.visit || 0) * 1.2,
        minSize: '0%',
        maxSize: '100%',
        sort: 'descending',
        gap: 2,
        label: {
          show: true,
          position: 'inside',
          formatter: (params) => {
            return `${params.name}\n${params.value}`
          },
          fontSize: 12
        },
        labelLine: {
          length: 10,
          lineStyle: {
            width: 1,
            type: 'solid'
          }
        },
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 1
        },
        emphasis: {
          label: {
            fontSize: 14
          }
        },
        data: compareData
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
    <template #title><span class="chart-title">用户转化漏斗</span></template>
    <div ref="chartRef" class="chart-box" />
  </a-card>
</template>

<style scoped>
.chart-title { font-size: 15px; font-weight: 600; color: #303133; }
.chart-box { width: 100%; height: 300px; }
</style>