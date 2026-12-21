<script setup>
import { computed } from 'vue'
import { InfoCircleOutlined } from '@antdv-next/icons'
import CostAssumption from './CostAssumption.vue'
import { METRIC_TIPS } from '../constants.js'
import {
  formatAmount,
  formatCount,
  formatDays,
  formatSignedProfit,
  profitClass,
} from '../utils/calc.js'

const props = defineProps({
  metrics: { type: Object, default: () => ({}) },
  totalProfit: { type: Number, default: 0 },
  dayPrice: { type: Number, default: 6.5 },
  rate: { type: Number, default: 7.3 },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:dayPrice', 'update:rate'])

const cards = computed(() => {
  const m = props.metrics || {}
  return [
    {
      key: 'avgDevCycleDays',
      label: '平均开发周期',
      tip: METRIC_TIPS.avgDevCycleDays,
      value: formatDays(m.avgDevCycleDays),
      unit: '天',
    },
    {
      key: 'avgProduceCycleDays',
      label: '平均生产周期',
      tip: METRIC_TIPS.avgProduceCycleDays,
      value: formatDays(m.avgProduceCycleDays),
      unit: '天',
    },
    {
      key: 'totalGrantLicense',
      label: '累计赠送授权',
      tip: METRIC_TIPS.totalGrantLicense,
      value: formatCount(m.totalGrantLicense),
      unit: '个',
    },
    {
      key: 'totalPurchaseLicense',
      label: '累计授权采购',
      tip: METRIC_TIPS.totalPurchaseLicense,
      value: formatCount(m.totalPurchaseLicense),
      unit: '个',
    },
    {
      key: 'totalPurchaseCost',
      label: '累计采购成本',
      tip: METRIC_TIPS.totalPurchaseCost,
      cur: '¥',
      value: formatAmount(m.totalPurchaseCost),
    },
    {
      key: 'totalProduceDevice',
      label: '累计生产设备',
      tip: METRIC_TIPS.totalProduceDevice,
      value: formatCount(m.totalProduceDevice),
      unit: '台',
    },
    {
      key: 'totalActiveDevice',
      label: '累计激活设备',
      tip: METRIC_TIPS.totalActiveDevice,
      value: formatCount(m.totalActiveDevice),
      unit: '台',
    },
    {
      key: 'totalBindDevice',
      label: '累计绑定设备',
      tip: METRIC_TIPS.totalBindDevice,
      value: formatCount(m.totalBindDevice),
      unit: '台',
    },
    {
      key: 'revenue',
      label: '设备营收',
      tip: METRIC_TIPS.revenue,
      dual: m.revenue || {},
    },
    {
      key: 'totalProfit',
      label: '总计盈亏',
      tip: METRIC_TIPS.totalProfit,
      profit: props.totalProfit,
      unit: '元',
    },
  ]
})
</script>

<template>
  <a-card variant="borderless" class="metrics-card">
    <template #title>
      <span class="card-title">核心指标</span>
    </template>
    <template #extra>
      <CostAssumption
        :day-price="dayPrice"
        :rate="rate"
        @update:day-price="emit('update:dayPrice', $event)"
        @update:rate="emit('update:rate', $event)"
      />
    </template>

    <a-spin :spinning="loading">
      <div class="metric-grid">
        <div v-for="c in cards" :key="c.key" class="metric-item">
          <div class="metric-label">
            <span>{{ c.label }}</span>
            <a-tooltip :title="c.tip">
              <InfoCircleOutlined class="metric-tip-icon" />
            </a-tooltip>
          </div>
          <div class="metric-value-box">
            <div v-if="c.dual" class="metric-dual">
              <div class="dual-line">
                <span class="dual-cur">¥</span>{{ formatAmount(c.dual.amountCny) }}
              </div>
              <div class="dual-line">
                <span class="dual-cur">$</span>{{ formatAmount(c.dual.amountUsd) }}
              </div>
            </div>
            <div v-else-if="c.profit !== undefined" :class="['metric-value', profitClass(c.profit)]">
              {{ formatSignedProfit(c.profit) }}<span class="metric-unit">{{ c.unit }}</span>
            </div>
            <div v-else class="metric-value">
              <span v-if="c.cur" class="metric-cur">{{ c.cur }}</span>{{ c.value }}<span v-if="c.unit" class="metric-unit">{{ c.unit }}</span>
            </div>
          </div>
        </div>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.metrics-card {
  border-radius: 12px;
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2329;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.metric-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 84px;
  padding: 12px 14px;
  background: linear-gradient(180deg, #fbfcfe 0%, #f7f9fc 100%);
  border: 1px solid #edeff4;
  border-radius: 10px;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.metric-item:hover {
  border-color: #cfe0ff;
  box-shadow: 0 6px 16px rgba(22, 119, 255, 0.08);
}

.metric-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #8a8f99;
}
.metric-tip-icon {
  font-size: 12px;
  color: #b6bac2;
  cursor: help;
  transition: color 0.2s;
}
.metric-tip-icon:hover {
  color: #1677ff;
}

.metric-value-box {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  min-height: 28px;
}
.metric-value {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
  color: #1f2329;
  letter-spacing: -0.2px;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}
.metric-cur {
  margin-right: 2px;
  font-size: 14px;
  font-weight: 500;
  color: #5f6470;
}
.metric-unit {
  margin-left: 4px;
  font-size: 12px;
  font-weight: 400;
  color: #8a8f99;
  letter-spacing: 0;
}

.metric-dual {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
  color: #1f2329;
  font-variant-numeric: tabular-nums;
}
.dual-line {
  display: flex;
  align-items: baseline;
}
.dual-cur {
  width: 12px;
  font-size: 12px;
  font-weight: 500;
  color: #8a8f99;
}

.is-profit {
  color: #16a34a;
}
.is-loss {
  color: #dc2626;
}

@media (max-width: 1200px) {
  .metric-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .metric-value {
    font-size: 18px;
  }
}
@media (max-width: 760px) {
  .metric-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 560px) {
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 420px) {
  .metric-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

:deep(.anticon) {
  vertical-align: 0;
}
</style>
