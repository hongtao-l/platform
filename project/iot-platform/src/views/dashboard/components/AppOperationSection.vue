<script setup>
import { computed } from 'vue'
import ConversionFunnel from './ConversionFunnel.vue'
import ActivityTrend from './ActivityTrend.vue'
import OrderRevenueTrend from './OrderRevenueTrend.vue'
import UserPayTrend from './UserPayTrend.vue'

const props = defineProps({
  data: { type: Object, required: true }
})

function fmt(val) {
  if (val == null) return 0
  return (val / 100).toFixed(2)
}

function fmtInt(val) {
  if (val == null) return 0
  return val.toLocaleString()
}

function yoyText(vo) {
  if (!vo || vo.yoyRate == null || vo.compare === 0) return '--'
  const r = vo.yoyRate
  return `${r >= 0 ? '+' : ''}${r.toFixed(1)}%`
}

function yoyColor(vo) {
  if (!vo || vo.yoyRate == null) return '#909399'
  return vo.yoyRate >= 0 ? '#F56C6C' : '#67C23A'
}

const userMetrics = computed(() => [
  { label: '总用户数', value: props.data.totalUsers || 0, suffix: '' },
  { label: '昨日活跃', value: props.data.yesterdayActive || 0, suffix: '' },
  { label: '昨日新增', value: props.data.yesterdayNew || 0, suffix: '' },
])

const orderMetrics = computed(() => [
  {
    label: '订单总数',
    value: fmtInt(props.data.orderCount?.today?.current || 0),
    compare: yoyText(props.data.orderCount?.today),
    compareColor: yoyColor(props.data.orderCount?.today)
  },
  {
    label: '订单总额(CNY)',
    value: `¥${fmt(props.data.orderAmount?.todayCny?.current)}`,
    compare: yoyText(props.data.orderAmount?.todayCny),
    compareColor: yoyColor(props.data.orderAmount?.todayCny)
  },
  {
    label: '订单总额(USD)',
    value: `$${fmt(props.data.orderAmount?.todayUsd?.current)}`,
    compare: yoyText(props.data.orderAmount?.todayUsd),
    compareColor: yoyColor(props.data.orderAmount?.todayUsd)
  },
])
</script>

<template>
  <div class="section">
    <h2 class="section-title">App运营</h2>

    <a-row :gutter="16" class="summary-row">
      <a-col :xs="24" :md="12">
        <a-card hoverable class="summary-card user-summary">
          <div class="summary-header">
            <span class="summary-icon user-icon">👥</span>
            <span class="summary-title">用户指标</span>
          </div>
          <div class="summary-content">
            <div class="metric-item" v-for="m in userMetrics" :key="m.label">
              <span class="metric-label">{{ m.label }}</span>
              <span class="metric-value">{{ fmtInt(m.value) }}{{ m.suffix }}</span>
            </div>
          </div>
        </a-card>
      </a-col>
      <a-col :xs="24" :md="12">
        <a-card hoverable class="summary-card order-summary">
          <div class="summary-header">
            <span class="summary-icon order-icon">📊</span>
            <span class="summary-title">订单指标</span>
          </div>
          <div class="summary-content">
            <div class="metric-item" v-for="m in orderMetrics" :key="m.label">
              <span class="metric-label">{{ m.label }}</span>
              <div class="metric-value-row">
                <span class="metric-value">{{ m.value }}</span>
              </div>
              <span class="metric-compare" :style="{ color: m.compareColor }">日同比 {{ m.compare }}</span>
            </div>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <a-row :gutter="16" class="chart-row">
      <a-col :xs="24" :md="12">
        <ConversionFunnel :data="data.funnel" />
      </a-col>
      <a-col :xs="24" :md="12">
        <ActivityTrend :data="data.activityTrend" />
      </a-col>
    </a-row>

    <a-row :gutter="16" class="chart-row">
      <a-col :xs="24" :md="12">
        <OrderRevenueTrend :data="data.orderRevenueTrend" />
      </a-col>
      <a-col :xs="24" :md="12">
        <UserPayTrend :data="data.userPayTrend" />
      </a-col>
    </a-row>
  </div>
</template>

<style scoped>
.section { margin-bottom: 24px; }
.section-title {
  font-size: 18px; font-weight: 600; color: #303133;
  margin: 0 0 16px 0; padding-left: 12px; border-left: 4px solid #67C23A;
}

.summary-row { margin-bottom: 16px; }
.summary-card { margin-bottom: 12px; }

.summary-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.summary-icon {
  font-size: 20px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}

.user-icon { background: #E8F4FD; }
.order-icon { background: #F0F9EB; }

.summary-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.summary-content {
  padding-top: 8px;
  border-top: 1px solid #EBEEF5;
}

.metric-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.metric-item:last-child { margin-bottom: 0; }

.metric-label {
  font-size: 13px;
  color: #909399;
}

.metric-value-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.metric-value {
  font-size: 20px;
  font-weight: 700;
  color: #303133;
}

.metric-sub-value {
  font-size: 14px;
  font-weight: 600;
  color: #606266;
}

.metric-compare {
  font-size: 12px;
  margin-top: 2px;
}

.chart-row { margin-bottom: 16px; }
</style>