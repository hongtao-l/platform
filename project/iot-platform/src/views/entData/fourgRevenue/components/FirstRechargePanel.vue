<script setup>
import * as echarts from 'echarts'
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { ReloadOutlined } from '@antdv-next/icons'
import { fen2yuanK } from '@/utils/index.js'
import { getFourGFirstRecharge } from '@/api/data/fourgRevenue'

// 首充复充：左右两个环形图 + 各自订单数与双币金额
// 布局对齐原型：两列(ant-col-12) = 环形图(高150) + 居中统计（订单数/金额单行）
// 本卡自治：自身持有退款口径筛选，切换仅触发本卡重新请求，不联动其它卡片
// 全量订单口径：首充/复充订单数计入全部订单（含退款单）；退款口径仅作用于金额（剔除=扣实退、包含=支付全额）
const CALIBER_OPTIONS = [
  { label: '剔除退款', value: 1 },
  { label: '包含退款', value: 2 }
]

const caliber = ref(1) // 本卡内部状态，默认剔除退款
const info = ref({})
const loading = ref(false)
const error = ref('')

async function load() {
  error.value = ''
  loading.value = true
  try {
    const res = await getFourGFirstRecharge({ refundCaliber: caliber.value })
    if (res.code === 0) {
      info.value = res?.data?.firstRecharge || {}
      await nextTick()
      render()
    } else {
      throw new Error(res.msg || res.message || '首充复充获取失败')
    }
  } catch (e) {
    error.value = e.message || '网络请求失败'
  } finally {
    loading.value = false
  }
}

const leftChartRef = ref(null)
const rightChartRef = ref(null)
let leftChart = null
let rightChart = null

// 环图中心展示百分比大数字（下方带「首充率/复充率」文案），环形仅按占比画两段
function buildPieOption(rate, color, label) {
  return {
    tooltip: { show: false },
    title: {
      text: `${(rate || 0).toFixed(1)}%`,
      subtext: label,
      left: 'center',
      top: 'middle',
      itemGap: 4,
      textStyle: { fontSize: 22, lineHeight: 26, fontWeight: 700, color },
      subtextStyle: { fontSize: 12, lineHeight: 16, color: '#909399' }
    },
    series: [
      {
        type: 'pie',
        radius: ['62%', '80%'],
        center: ['50%', '50%'],
        silent: true,
        label: { show: false },
        data: [
          { value: rate || 0, itemStyle: { color } },
          { value: Math.max(100 - (rate || 0), 0), itemStyle: { color: '#f0f0f0' } }
        ]
      }
    ]
  }
}

function render() {
  const firstRate = info.value.firstRate || 0
  const rechargeRate = info.value.rechargeRate || 0
  if (leftChartRef.value) {
    if (!leftChart) leftChart = echarts.init(leftChartRef.value)
    leftChart.setOption(buildPieOption(firstRate, '#1890ff', '首充率'), true)
  }
  if (rightChartRef.value) {
    if (!rightChart) rightChart = echarts.init(rightChartRef.value)
    rightChart.setOption(buildPieOption(rechargeRate, '#52c41a', '复充率'), true)
  }
}

function onResize() {
  leftChart?.resize()
  rightChart?.resize()
}

watch(caliber, () => load())

onMounted(() => {
  load()
  window.addEventListener('resize', onResize)
})
onUnmounted(() => {
  leftChart?.dispose()
  rightChart?.dispose()
  window.removeEventListener('resize', onResize)
})

const dualLine = (amt) => `¥ ${fen2yuanK(amt?.amountCny)} / $ ${fen2yuanK(amt?.amountUsd)}`
</script>

<template>
  <a-card variant="borderless" class="fp-card">
    <template #title>
      <span class="fp-title">首充复充</span>
    </template>
    <template #extra>
      <a-select v-model:value="caliber" :options="CALIBER_OPTIONS" size="small" class="fp-select" />
    </template>
    <a-spin :spinning="loading">
      <div v-show="!error" class="fp-body">
        <a-row :gutter="16">
          <a-col :span="12">
            <div ref="leftChartRef" class="fp-chart" />
            <div class="fp-stat">
              <div class="fp-label">首充订单数</div>
              <div class="fp-count">{{ info.firstOrderCount || 0 }}</div>
              <div class="fp-amount">{{ dualLine(info.firstAmount) }}</div>
            </div>
          </a-col>
          <a-col :span="12">
            <div ref="rightChartRef" class="fp-chart" />
            <div class="fp-stat">
              <div class="fp-label">复充订单数</div>
              <div class="fp-count">{{ info.rechargeOrderCount || 0 }}</div>
              <div class="fp-amount">{{ dualLine(info.rechargeAmount) }}</div>
            </div>
          </a-col>
        </a-row>
      </div>
      <div v-if="error" class="fp-error">
        <span class="fp-error-msg">{{ error }}</span>
        <a-button size="small" @click="load"><template #icon><ReloadOutlined /></template>重试</a-button>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.fp-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
}
.fp-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.fp-select {
  width: 120px;
}
/* 卡片正文统一 400px，与趋势/排名/套餐畅销卡对齐 */
.fp-body {
  height: 400px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.fp-chart {
  width: 100%;
  height: 240px;
}
.fp-stat {
  text-align: center;
  margin-top: 8px;
}
.fp-label {
  color: #606266;
  font-size: 12px;
}
.fp-count {
  font-weight: 700;
  font-size: 18px;
  color: #303133;
}
.fp-amount {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}
.fp-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 400px;
}
.fp-error-msg {
  color: #606266;
  font-size: 13px;
}
</style>
