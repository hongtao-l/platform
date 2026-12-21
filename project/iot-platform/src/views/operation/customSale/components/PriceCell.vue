<script setup>
import { priceRows } from '../helper.js'

/**
 * 售价单元格：按「订阅制 / 非订阅」分行展示
 * - 默认：国内售价（¥）
 * - overseas=true：海外售价（区域定价摘要，悬浮展示国家覆盖明细）
 */
defineProps({
  record: { type: Object, default: null },
  overseas: { type: Boolean, default: false },
})
</script>

<template>
  <div class="price-cell">
    <div v-for="(row, idx) in priceRows(record, { overseas })" :key="idx" class="price-row">
      <span v-if="row.label" class="price-label">{{ row.label }}</span>
      <a-tooltip v-if="row.tips && row.tips.length">
        <span class="price-text">{{ row.text }}</span>
        <template #title>
          <div v-for="tip in row.tips" :key="tip">{{ tip }}</div>
        </template>
      </a-tooltip>
      <span v-else class="price-text" :class="{ 'is-empty': row.text === '未配置' }">{{ row.text }}</span>
    </div>
    <span v-if="priceRows(record, { overseas }).length === 0">-</span>
  </div>
</template>

<style scoped>
.price-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.price-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-height: 20px;
  line-height: 20px;
}

.price-label {
  flex: 0 0 auto;
  font-size: 12px;
  color: #909399;
}

.price-text {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  font-variant-numeric: tabular-nums;
}

.price-text.is-empty {
  font-weight: 400;
  color: #c0c4cc;
}
</style>
