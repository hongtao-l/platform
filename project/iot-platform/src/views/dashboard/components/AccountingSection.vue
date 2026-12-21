<script setup>
import { computed } from 'vue'
import SevenDayTrend from './SevenDayTrend.vue'

const props = defineProps({
  data: { type: Object, required: true },
  giftCount: { type: Number, default: 0 }
})

function formatAmount(val) {
  if (val == null || val === 0) return '0.00'
  return (val / 100).toFixed(2)
}

function yoyText(vo) {
  if (!vo || vo.yoyRate == null || vo.compare === 0) return '--'
  const rate = vo.yoyRate
  const sign = rate >= 0 ? '+' : ''
  return `${sign}${rate.toFixed(1)}%`
}

function yoyColor(vo) {
  if (!vo || vo.yoyRate == null) return '#909399'
  return vo.yoyRate >= 0 ? '#F56C6C' : '#67C23A'
}

function fmtInt(val) {
  if (val == null) return 0
  return val.toLocaleString()
}

const metrics = computed(() => [
  { label: 'App增值收益', key: 'appRevenue' },
  { label: '分润收益(预估)', key: 'profitIncome' },
  { label: '平台抽佣(预估)', key: 'platformFee' },
  { label: '分润支出(预估)', key: 'profitExpense' },
  { label: '平台消费', key: 'platformExpense' },
])

// v8: 新增收益卡片（仅昨日金额，分币种，无同比）
const revenueCards = computed(() => [
  { label: '4G订单收益', key: 'fourGRevenue' },
  { label: 'App广告收益', key: 'adRevenue' },
])
</script>

<template>
  <div class="section">
    <a-row class="title-row">
      <h2 class="section-title">
        账务统计
      </h2>
      <h2 class="section-title section-title-right">
        昨日(按UTC统计)数据
      </h2>
    </a-row>

    <a-row :gutter="16" class="content-row">
      <a-col :xs="24" :lg="16">
        <a-row :gutter="16" class="metric-row">
          <a-col v-for="m in metrics" :key="m.key" :xs="24" :sm="12" :md="6">
            <a-card hoverable class="metric-card">
              <p class="metric-label">{{ m.label }}</p>
              <template v-if="m.key === 'platformExpense'">
                <div class="metric-value">
                  {{ formatAmount(data[m.key]?.cny?.current || 0) }}
                </div>
                <span class="metric-yoy" :style="{ color: yoyColor(data[m.key]?.cny) }">
                  {{ yoyText(data[m.key]?.cny) }}
                </span>
              </template>
              <template v-else>
                <div class="metric-currency-row">
                  <span class="metric-currency">¥</span>
                  <span class="metric-value">{{ formatAmount(data[m.key]?.cny?.current || 0) }}</span>
                  <span class="metric-yoy" :style="{ color: yoyColor(data[m.key]?.cny) }">
                    {{ yoyText(data[m.key]?.cny) }}
                  </span>
                </div>
                <div class="metric-currency-row">
                  <span class="metric-currency">$</span>
                  <span class="metric-value">{{ formatAmount(data[m.key]?.usd?.current || 0) }}</span>
                  <span class="metric-yoy" :style="{ color: yoyColor(data[m.key]?.usd) }">
                    {{ yoyText(data[m.key]?.usd) }}
                  </span>
                </div>
              </template>
            </a-card>
          </a-col>
          <a-col :xs="24" :sm="12" :md="6">
            <a-card hoverable class="metric-card gift-card">
              <p class="metric-label">赠送订单</p>
              <div class="metric-value">{{ fmtInt(giftCount) }}</div>
              <span class="metric-desc">当日赠送订单数</span>
            </a-card>
          </a-col>
          <a-col v-for="m in revenueCards" :key="m.key" :xs="24" :sm="12" :md="6">
            <a-card hoverable class="metric-card">
              <p class="metric-label">{{ m.label }}</p>
              <div class="metric-currency-row">
                <span class="metric-currency">¥</span>
                <span class="metric-value">{{ formatAmount(data[m.key]?.cny || 0) }}</span>
              </div>
              <div class="metric-currency-row">
                <span class="metric-currency">$</span>
                <span class="metric-value">{{ formatAmount(data[m.key]?.usd || 0) }}</span>
              </div>
            </a-card>
          </a-col>
        </a-row>
      </a-col>

      <a-col :xs="24" :lg="8">
        <SevenDayTrend :data="data.trend7Days" />
      </a-col>
    </a-row>
  </div>
</template>

<style scoped>
.section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 16px 0;
  padding-left: 12px;
  border-left: 4px solid #409EFF;
}

.section-title-right {
  border-left: none;
  padding-left: 0;
}

.title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.content-row {
  display: flex;
  flex-wrap: wrap;
}

.metric-row {
  display: flex;
  flex-wrap: wrap;
}

.metric-card {
  margin-bottom: 12px;
}

.metric-label {
  font-size: 13px;
  color: #909399;
  margin: 0 0 8px 0;
}

.metric-value {
  font-size: 22px;
  font-weight: 700;
  color: #303133;
  margin: 0;
}

.metric-currency-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
}

.metric-currency {
  font-size: 13px;
  color: #909399;
  width: 12px;
}

.metric-yoy {
  font-size: 12px;
  margin-left: 6px;
}

.metric-desc {
  font-size: 12px;
  color: #909399;
}

.gift-card {
  border-left: 3px solid #E6A23C;
}
</style>