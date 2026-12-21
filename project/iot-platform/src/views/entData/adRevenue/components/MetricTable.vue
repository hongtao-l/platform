<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Object, default: null },
})

// 后端下发分 → 前端元；平台抽佣固定 0；净收益 = 广告总收益（RULE-004）
const yuan = (v) => ((Number(v) || 0) / 100).toFixed(2)

const rows = computed(() => {
  const d = props.data || {}
  const rowsDef = [
    { label: '累计', revC: d.totalRevenueCny, revU: d.totalRevenueUsd },
    { label: '当月', revC: d.monthRevenueCny, revU: d.monthRevenueUsd },
    { label: '上月', revC: d.lastMonthRevenueCny, revU: d.lastMonthRevenueUsd },
  ]
  return rowsDef.map((r) => ({
    label: r.label,
    revC: yuan(r.revC),
    revU: yuan(r.revU),
    feeC: '0.00',
    feeU: '0.00',
    netC: yuan(r.revC),
    netU: yuan(r.revU),
  }))
})
</script>

<template>
  <a-card variant="borderless" class="metric-card">
    <template #title>
      <span class="block-title">核心指标</span>
    </template>
    <table class="metric-table">
      <thead>
        <tr>
          <th></th>
          <th>广告总收益</th>
          <th>平台抽佣</th>
          <th>净收益</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.label">
          <td class="metric-label">{{ row.label }}</td>
          <td>
            <div class="cny">¥{{ row.revC }}</div>
            <div class="usd">${{ row.revU }}</div>
          </td>
          <td class="fee">
            <div>¥{{ row.feeC }}</div>
            <div>${{ row.feeU }}</div>
          </td>
          <td class="net">
            <div class="cny">¥{{ row.netC }}</div>
            <div class="usd">${{ row.netU }}</div>
          </td>
        </tr>
      </tbody>
    </table>
  </a-card>
</template>

<style scoped>
.metric-card {
  height: 100%;
}
.block-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.metric-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.metric-table th,
.metric-table td {
  border-bottom: 1px solid #f0f0f0;
  padding: 10px 8px;
  text-align: right;
}
.metric-table thead th {
  color: #909399;
  font-weight: 500;
  background: #fafafa;
}
.metric-table .metric-label {
  text-align: left;
  color: #303133;
  font-weight: 500;
}
.metric-table .cny {
  color: #303133;
  font-weight: 600;
}
.metric-table .usd {
  color: #606266;
  font-weight: 600;
}
.metric-table .fee div {
  color: #909399;
}
.metric-table .net .cny,
.metric-table .net .usd {
  color: #303133;
  font-weight: 700;
}
</style>
