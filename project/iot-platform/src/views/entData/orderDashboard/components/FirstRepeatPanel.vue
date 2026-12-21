<template>
  <a-card variant="borderless" class="dash-card">
    <div class="flex items-center justify-between card-title">
      <h3 class="text-18 font-bold m-0">首复购</h3>
      <a-select v-model:value="refundPolicy" style="width: 120px" :options="policyOptions" @change="handleChange" />
    </div>
    <a-spin :spinning="loading" class="dash-spin">
      <a-row :gutter="16" class="dash-ring-row">
        <a-col :span="12">
          <div class="ring-block">
            <div class="ring-wrap" ref="firstRingRef"></div>
          </div>
          <div class="ring-meta">
            <div>首购订单数 <b>{{ formatCount(data?.firstOrderCnt) }}</b></div>
            <div>首购金额 <span class="cny">¥{{ formatAmount(data?.firstCny) }}</span> / <span class="usd">${{ formatAmount(data?.firstUsd) }}</span></div>
          </div>
        </a-col>
        <a-col :span="12">
          <div class="ring-block">
            <div class="ring-wrap" ref="repeatRingRef"></div>
          </div>
          <div class="ring-meta">
            <div>复购订单数 <b>{{ formatCount(data?.repeatOrderCnt) }}</b></div>
            <div>复购金额 <span class="cny">¥{{ formatAmount(data?.repeatCny) }}</span> / <span class="usd">${{ formatAmount(data?.repeatUsd) }}</span></div>
          </div>
        </a-col>
      </a-row>
    </a-spin>
  </a-card>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { message } from 'antdv-next'
import { fen2yuan } from '@/utils/index'
import { getFirstRepeat } from '@/api/entData/orderDashboard'

// 首复购：数据请求自包含（全量累计存量订单，无时间范围；退款口径切换在组件内触发重拉）
const data = ref(null)
const loading = ref(false)

const policyOptions = [
  { label: '剔除退款', value: 1 },
  { label: '包含退款', value: 2 },
]
const refundPolicy = ref(1)

async function load() {
  loading.value = true
  try {
    const res = await getFirstRepeat({ refundPolicy: refundPolicy.value })
    if (res.code === 0) data.value = res.data
    else message.error(res.message || '首复购数据获取失败')
  } catch {
    message.error('首复购数据获取失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)

const firstRingRef = ref(null)
const repeatRingRef = ref(null)
let firstChart = null
let repeatChart = null

// 双环形图实例：容器尺寸变化时重绘（canvas resize + 中心文字按新高度重算）
const handleResize = () => {
  if (loading.value || !data.value) return
  render()
}
onMounted(() => window.addEventListener('resize', handleResize))
onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  firstChart && firstChart.dispose()
  repeatChart && repeatChart.dispose()
  firstChart = null
  repeatChart = null
})

function handleChange(val) {
  refundPolicy.value = val
  load()
}

function formatRate(v) {
  return ((Number(v || 0) / 100).toFixed(2)) + '%'
}
function formatCount(v) {
  return Number(v || 0).toLocaleString()
}
function formatAmount(v) {
  return fen2yuan(Number(v || 0))
}

// 双环形图：中心文本用 graphic.text 绘制在图表正中央（canvas 内，无 DOM 遮挡）。
// echarts 中 textAlign/textVerticalAlign:'center' 会使文本以定位点为几何中心对齐，
// left:'center' + top:'middle' 即让两行文本整体精确落在图表中心（= donut 圆心）。
// rich 富文本让第二行（百分比）字号更大更粗，整体视觉居中不偏。
function ringOption(rate, color, labelText) {
  const r = Number(rate || 0)
  return {
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: 'middle',
        z: 100,
        style: {
          text: `${labelText}\n{rate|${formatRate(r)}}`,
          textAlign: 'center',
          textVerticalAlign: 'middle',
          lineHeight: 24,
          fill: '#666',
          fontSize: 13,
          rich: {
            rate: { fontSize: 20, fontWeight: 'bold', fill: '#333', lineHeight: 30 },
          },
        },
      },
    ],
    series: [
      {
        type: 'pie',
        center: ['50%', '50%'],
        radius: ['62%', '80%'],
        silent: true,
        label: { show: false },
        labelLine: { show: false },
        data: [
          { value: Math.max(r, 0), itemStyle: { color } },
          { value: Math.max(10000 - r, 0), itemStyle: { color: '#f0f0f0' } },
        ],
      },
    ],
  }
}

function render() {
  if (!data.value) return
  const firstRate = data.value.firstRate || 0
  const repeatRate = data.value.repeatRate || 0
  if (firstRingRef.value) {
    if (!firstChart) firstChart = echarts.init(firstRingRef.value)
    else firstChart.resize()
    firstChart.setOption(ringOption(firstRate, '#1890ff', '首购率'), true)
  }
  if (repeatRingRef.value) {
    if (!repeatChart) repeatChart = echarts.init(repeatRingRef.value)
    else repeatChart.resize()
    repeatChart.setOption(ringOption(repeatRate, '#52c41a', '复购率'), true)
  }
}

watch(
  () => [data.value, loading.value],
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
/* 环形内容行：flex 铺满（Grid 等高拉伸），min-height 320 兜底对齐同行图卡 */
.dash-ring-row {
  flex: 1 1 auto;
  min-height: 320px;
  display: flex;
  align-items: stretch;
}
.dash-ring-row > .ant-col {
  display: flex;
  flex-direction: column;
}
.ring-block {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.ring-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  max-height: 190px;
  min-height: 150px;
  margin: 0 auto;
}
.ring-meta {
  font-size: 13px;
  color: #666;
  line-height: 2;
  flex: none;
  padding-bottom: 4px;
}
.ring-meta b {
  color: #333;
}
.cny {
  color: #52c41a;
}
.usd {
  color: #1890ff;
}
</style>
