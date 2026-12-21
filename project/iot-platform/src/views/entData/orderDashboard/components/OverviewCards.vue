<template>
  <a-card variant="borderless" class="dash-card overview-card">
    <div class="flex items-center card-title">
      <h3 class="text-18 font-bold m-0">核心指标</h3>
      <a-tooltip :title="'统计范围为本企业名下 App 产生的增值服务订单，排除赠送套餐订单；金额分人民币/美元独立统计'">
        <InfoCircleOutlined class="ml-8 text-[#bbb] cursor-pointer" />
      </a-tooltip>
    </div>
    <a-spin :spinning="loading">
      <div class="overview-list">
        <div class="overview-item" v-for="card in cards" :key="card.key">
          <div class="overview-label">
            {{ card.label }}
            <a-tooltip :title="card.tip">
              <QuestionCircleOutlined class="text-[#bbb] cursor-pointer" />
            </a-tooltip>
          </div>
          <div class="overview-value" :style="{ color: card.color }">
            <template v-if="card.amountKey">
              <div>{{ card.cnyPrefix }}{{ formatAmount(data?.[card.amountKey]) }}</div>
              <div>{{ card.usdPrefix }}{{ formatAmount(data?.[card.usdKey]) }}</div>
            </template>
            <template v-else>
              {{ formatCount(data?.[card.countKey]) }}<span class="overview-unit">{{ card.unit }}</span>
            </template>
          </div>
        </div>
      </div>
    </a-spin>
  </a-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { QuestionCircleOutlined, InfoCircleOutlined } from '@antdv-next/icons'
import { message } from 'antdv-next'
import { fen2yuan } from '@/utils/index'
import { getOverview } from '@/api/entData/orderDashboard'

// 核心指标：全量累计（无时间参数），数据请求自包含于此组件
const data = ref(null)
const loading = ref(false)

async function load() {
  loading.value = true
  try {
    const res = await getOverview()
    if (res.code === 0) data.value = res.data
    else message.error(res.message || '核心指标获取失败')
  } catch {
    message.error('核心指标获取失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)

const cards = [
  {
    key: 'orderTotal',
    label: '订单总量',
    tip: '全部增值服务订单数（含退款订单），不含赠送套餐',
    countKey: 'orderTotal',
    color: '#52c41a',
    unit: ' 笔',
  },
  {
    key: 'gmv',
    label: 'GMV',
    tip: '总交易额 = 有效营收 + 退款金额（分币种）',
    amountKey: 'gmvCny',
    usdKey: 'gmvUsd',
    color: '#1890ff',
    cnyPrefix: '¥',
    usdPrefix: '$',
  },
  {
    key: 'revenue',
    label: '营收总额',
    tip: '订单支付金额总和 − 退款单退款总额（分币种）',
    amountKey: 'revenueCny',
    usdKey: 'revenueUsd',
    color: '#722ed1',
    cnyPrefix: '¥',
    usdPrefix: '$',
  },
  {
    key: 'refundOrderCnt',
    label: '退款订单数',
    tip: '已部分退款或全额退款的订单数',
    countKey: 'refundOrderCnt',
    color: '#fa8c16',
    unit: ' 笔',
  },
  {
    key: 'refundAmount',
    label: '退款金额',
    tip: '退款单总额（分币种）',
    amountKey: 'refundCny',
    usdKey: 'refundUsd',
    color: '#eb2f96',
    cnyPrefix: '¥',
    usdPrefix: '$',
  },
]

function formatCount(v) {
  return Number(v || 0).toLocaleString()
}
function formatAmount(v) {
  return fen2yuan(Number(v || 0))
}
</script>

<style scoped>
.overview-list {
  display: flex;
}
.card-title {
  margin-bottom: 16px;
}
.overview-item {
  flex: 1;
  padding: 8px 12px;
  border-right: 1px solid #f0f0f0;
}
.overview-item:last-child {
  border-right: none;
}
.overview-label {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}
.overview-value {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  word-break: break-all;
}
.overview-unit {
  font-size: 13px;
  font-weight: 400;
  color: #999;
}
</style>
