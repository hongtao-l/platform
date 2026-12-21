<script setup>
import * as echarts from 'echarts'
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { ReloadOutlined } from '@antdv-next/icons'
import { getFourGOrderTrend } from '@/api/data/fourgRevenue'

// 订单量趋势：订单量柱 + 退款订单平滑折线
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
    const res = await getFourGOrderTrend({ rangeType: rangeType.value })
    if (res.code === 0) {
      list.value = res?.data?.list || []
      await nextTick()
      render()
    } else {
      throw new Error(res.msg || res.message || '订单量趋势获取失败')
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
  const orders = safeData.value.map(d => d.orderCount || 0)
  const refunds = safeData.value.map(d => d.refundCount || 0)
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      formatter: (params) => {
        const axisVal = params[0]?.axisValue || ''
        let html = `<div style="font-weight:bold;margin-bottom:6px;">${axisVal}</div>`
        params.forEach(p => {
          html += `<div>${p.marker}${p.seriesName}：<b>${p.value}</b></div>`
        })
        return html
      }
    },
    legend: { data: ['订单量', '退款订单'], bottom: 0, textStyle: { fontSize: 12 } },
    grid: { left: 50, right: 24, top: 24, bottom: 44 },
    xAxis: {
      type: 'category',
      data: dates,
      boundaryGap: true,
      axisLabel: { fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { type: 'dashed' } }
    },
    series: [
      {
        name: '订单量',
        type: 'bar',
        data: orders,
        itemStyle: { color: '#5470c6', borderRadius: [2, 2, 0, 0] },
        barMaxWidth: 26
      },
      {
        name: '退款订单',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: refunds,
        itemStyle: { color: '#ee6666' },
        lineStyle: { width: 2 }
      }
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
  <a-card variant="borderless" class="ot-card">
    <template #title>
      <span class="ot-title">订单量趋势</span>
    </template>
    <template #extra>
      <span class="ot-label mr-10">时间范围</span>
      <a-select v-model:value="rangeType" :options="RANGE_OPTIONS" size="small" class="ot-select w-120!" />
    </template>
    <a-spin :spinning="loading">
      <div ref="chartRef" v-show="!error" class="ot-chart" />
      <div v-if="error" class="ot-error">
        <span class="ot-error-msg">{{ error }}</span>
        <a-button size="small" @click="load"><template #icon><ReloadOutlined /></template>重试</a-button>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.ot-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
}
.ot-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.ot-label {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}
.ot-select {
  width: 120px;
  margin-inline-start: 8px;
}
/* 卡片正文统一 400px，与排名/首充复充/套餐畅销卡对齐 */
.ot-chart {
  width: 100%;
  height: 400px;
}
.ot-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 400px;
}
.ot-error-msg {
  color: #606266;
  font-size: 13px;
}
</style>
