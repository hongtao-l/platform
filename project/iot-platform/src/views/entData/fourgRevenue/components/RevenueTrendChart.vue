<script setup>
import * as echarts from 'echarts'
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { ReloadOutlined } from '@antdv-next/icons'
import { fen2yuan } from '@/utils/index.js'
import { getFourGRevenueTrend } from '@/api/data/fourgRevenue'

// 营收趋势：每个时间点双币种双柱堆叠（CNY 营收+退款、USD 营收+退款），柱总高 = GMV
// 本卡自治：自身持有"时间范围"筛选，切换仅触发本卡重新请求，不联动其它卡片
const RANGE_OPTIONS = [
  { label: '近7天', value: 1 },
  { label: '近30天', value: 2 },
  { label: '本月', value: 3 },
  { label: '近3个月', value: 4 },
  { label: '近6个月', value: 5 },
  { label: '近一年', value: 6 }
]

const rangeType = ref(3) // 本卡内部状态，默认本月
const list = ref([])
const loading = ref(false)
const error = ref('')

async function load() {
  error.value = ''
  loading.value = true
  try {
    const res = await getFourGRevenueTrend({ rangeType: rangeType.value })
    if (res.code === 0) {
      list.value = res?.data?.list || []
      await nextTick()
      render()
    } else {
      throw new Error(res.msg || res.message || '营收趋势获取失败')
    }
  } catch (e) {
    error.value = e.message || '网络请求失败'
  } finally {
    loading.value = false
  }
}

const chartRef = ref(null)
let chart = null

const safeData = computed(() => (Array.isArray(list.value) ? list.value : []))

function buildOption() {
  const dates = safeData.value.map(d => (d.date || '').slice(5))
  const revCny = safeData.value.map(d => Number(fen2yuan(d.revenue?.amountCny)))
  const refCny = safeData.value.map(d => Number(fen2yuan(d.refundAmount?.amountCny)))
  const revUsd = safeData.value.map(d => Number(fen2yuan(d.revenue?.amountUsd)))
  const refUsd = safeData.value.map(d => Number(fen2yuan(d.refundAmount?.amountUsd)))

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const axisVal = params[0]?.axisValue || ''
        let html = `<div style="font-weight:bold;margin-bottom:6px;">${axisVal}</div>`
        params.forEach(p => {
          html += `<div style="display:flex;justify-content:space-between;gap:16px;">
            <span>${p.marker}${p.seriesName}</span><b>${p.value}</b>
          </div>`
        })
        return html
      }
    },
    legend: {
      data: ['营收(¥)', '退款(¥)', '营收($)', '退款($)'],
      bottom: 0,
      textStyle: { fontSize: 12 }
    },
    grid: { left: 56, right: 20, top: 24, bottom: 44 },
    xAxis: {
      type: 'category',
      data: dates,
      axisLabel: { fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { type: 'dashed' } }
    },
    series: [
      { name: '营收(¥)', type: 'bar', stack: 'cny', data: revCny, itemStyle: { color: '#91cc75' }, barMaxWidth: 22 },
      { name: '退款(¥)', type: 'bar', stack: 'cny', data: refCny, itemStyle: { color: '#ee6666' }, barMaxWidth: 22 },
      { name: '营收($)', type: 'bar', stack: 'usd', data: revUsd, itemStyle: { color: '#5470c6' }, barMaxWidth: 22 },
      { name: '退款($)', type: 'bar', stack: 'usd', data: refUsd, itemStyle: { color: '#fc8452' }, barMaxWidth: 22 }
    ]
  }
}

function render() {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildOption(), true)
}

function onResize() {
  chart?.resize()
}

watch(rangeType, () => load())

onMounted(() => {
  load()
  window.addEventListener('resize', onResize)
})
onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <a-card variant="borderless" class="rt-card">
    <template #title>
      <span class="rt-title">营收趋势</span>
    </template>
    <template #extra>
      <span class="rt-label mr-10">时间范围</span>
      <a-select v-model:value="rangeType" :options="RANGE_OPTIONS" size="small" class="rt-select w-120!" />
    </template>
    <a-spin :spinning="loading">
      <div ref="chartRef" v-show="!error" class="rt-chart" />
      <div v-if="error" class="rt-error">
        <span class="rt-error-msg">{{ error }}</span>
        <a-button size="small" @click="load"><template #icon><ReloadOutlined /></template>重试</a-button>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.rt-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
}
.rt-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.rt-label {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}
.rt-select {
  width: 120px;
  margin-inline-start: 8px;
}
/* 卡片正文统一 400px，与订单量趋势/排名/首充复充卡对齐 */
.rt-chart {
  width: 100%;
  height: 400px;
}
.rt-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 400px;
}
.rt-error-msg {
  color: #606266;
  font-size: 13px;
}
</style>
