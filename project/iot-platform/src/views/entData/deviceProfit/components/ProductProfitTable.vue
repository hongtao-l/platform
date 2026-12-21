<script setup>
import { computed, ref } from 'vue'
import { RANK_COLORS, MONTH_COLUMNS } from '../constants.js'
import {
  formatAmount,
  formatCount,
  formatDays,
  formatSignedMoney,
  profitClass,
} from '../utils/calc.js'

const props = defineProps({
  products: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['open-batch'])

const sortedInfo = ref({ field: 'bindDevice', order: 'descend' })

const rankMap = computed(() => {
  const sorted = [...props.products].sort((a, b) => {
    if (b.bindDevice !== a.bindDevice) return b.bindDevice - a.bindDevice
    return String(a.productId).localeCompare(String(b.productId))
  })
  const m = new Map()
  sorted.forEach((p, i) => m.set(p.productId, i + 1))
  return m
})

function sortValue(record, field) {
  if (field === 'consumedLicense') return (record.grantLicense || 0) + (record.purchaseLicense || 0)
  if (field === 'revenue') return record.revenueCnyValue || 0
  if (field === 'profit') return record.profit || 0
  if (/^m\d+$/.test(field)) {
    const idx = Number(field.slice(1)) - 1
    return record.monthlyCny?.[idx] || 0
  }
  const v = record[field]
  return v === null || v === undefined ? -Infinity : Number(v)
}

const sortedRows = computed(() => {
  const rows = [...props.products]
  const { field, order } = sortedInfo.value
  if (!field || !order) return rows
  const dir = order === 'ascend' ? 1 : -1
  return rows.sort((a, b) => {
    const av = sortValue(a, field)
    const bv = sortValue(b, field)
    if (av === bv) return 0
    return (av - bv) * dir
  })
})

function sortOrder(key) {
  return sortedInfo.value.field === key ? sortedInfo.value.order : null
}

const baseColumns = [
  { title: '排名', key: 'rank', width: 70, align: 'center', fixed: 'left' },
  { title: '产品', key: 'product', width: 220, fixed: 'left' },
  { title: '开发周期', key: 'devCycleDays', width: 100, align: 'right', sorter: true },
  { title: '平均生产周期', key: 'avgProduceCycleDays', width: 120, align: 'right', sorter: true },
  { title: '消耗 License', key: 'consumedLicense', width: 120, align: 'right', sorter: true },
  { title: 'License 成本', key: 'licenseCost', width: 130, align: 'right', sorter: true },
  { title: '生产设备', key: 'produceDevice', width: 100, align: 'right', sorter: true },
  { title: '激活设备', key: 'activeDevice', width: 100, align: 'right', sorter: true },
  { title: '绑定设备', key: 'bindDevice', width: 100, align: 'right', sorter: true },
]

const monthlyColumns = MONTH_COLUMNS.map((m) => ({
  title: m.title,
  key: m.key,
  width: 130,
  align: 'right',
  sorter: true,
}))

const tailColumns = [
  { title: '总营收', key: 'revenue', width: 150, align: 'right', sorter: true, fixed: 'right' },
  { title: '盈亏情况', key: 'profit', width: 140, align: 'right', sorter: true, fixed: 'right' },
]

const columns = computed(() =>
  [...baseColumns, ...monthlyColumns, ...tailColumns].map((c) => ({
    ...c,
    sortOrder: c.sorter ? sortOrder(c.key) : null,
  })),
)

const tablePagination = {
  pageSize: 10,
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 条`,
}

function handleTableChange(_pagination, _filters, sorter) {
  if (sorter && sorter.order) {
    sortedInfo.value = { field: sorter.field || sorter.columnKey, order: sorter.order }
  } else {
    sortedInfo.value = { field: 'bindDevice', order: 'descend' }
  }
}

function monthAmount(record, key) {
  const idx = Number(key.slice(1)) - 1
  return record.monthlyRevenue?.[idx]?.amount || {}
}

function isMonthColumn(key) {
  return /^m\d+$/.test(key || '')
}

function hasCycle(v) {
  return v !== null && v !== undefined && v !== ''
}
</script>

<template>
  <a-card variant="borderless" class="table-card">
    <template #title>
      <span class="card-title">生产盈亏分析</span>
    </template>
    <a-table
      :data-source="sortedRows"
      :loading="loading"
      :columns="columns"
      :pagination="tablePagination"
      :scroll="{ x: 3600 }"
      row-key="productId"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'rank'">
          <span
            v-if="rankMap.get(record.productId) <= 5"
            class="rank-badge"
            :style="{ background: RANK_COLORS[rankMap.get(record.productId)] }"
          >
            Top{{ rankMap.get(record.productId) }}
          </span>
          <span v-else>{{ rankMap.get(record.productId) }}</span>
        </template>
        <template v-else-if="column.key === 'product'">
          <a class="product-link" @click.prevent="emit('open-batch', record)">{{ record.productName || '-' }}</a>
          <div class="sub-text">{{ record.productId }}</div>
        </template>
        <template v-else-if="column.key === 'devCycleDays'">
          {{ formatDays(record.devCycleDays) }}<span v-if="hasCycle(record.devCycleDays)"> 天</span>
        </template>
        <template v-else-if="column.key === 'avgProduceCycleDays'">
          {{ formatDays(record.avgProduceCycleDays) }}<span v-if="hasCycle(record.avgProduceCycleDays)"> 天</span>
        </template>
        <template v-else-if="column.key === 'consumedLicense'">
          {{ formatCount((record.grantLicense || 0) + (record.purchaseLicense || 0)) }}
        </template>
        <template v-else-if="column.key === 'licenseCost'">
          ¥{{ formatAmount(record.licenseCost) }}
        </template>
        <template v-else-if="column.key === 'produceDevice'">
          {{ formatCount(record.produceDevice) }}
        </template>
        <template v-else-if="column.key === 'activeDevice'">
          {{ formatCount(record.activeDevice) }}
        </template>
        <template v-else-if="column.key === 'bindDevice'">
          {{ formatCount(record.bindDevice) }}
        </template>
        <template v-else-if="isMonthColumn(column.key)">
          <div class="dual-line">¥{{ formatAmount(monthAmount(record, column.key).amountCny) }}</div>
          <div class="dual-line is-usd">${{ formatAmount(monthAmount(record, column.key).amountUsd) }}</div>
        </template>
        <template v-else-if="column.key === 'revenue'">
          <div class="dual-line">¥{{ formatAmount(record.revenue?.amountCny) }}</div>
          <div class="dual-line is-usd">${{ formatAmount(record.revenue?.amountUsd) }}</div>
        </template>
        <template v-else-if="column.key === 'profit'">
          <span :class="['profit-cell', profitClass(record.profit)]">{{ formatSignedMoney(record.profit) }}</span>
        </template>
      </template>

      <template #emptyText>
        <a-empty description="暂无产品数据" />
      </template>
    </a-table>
  </a-card>
</template>

<style scoped>
.table-card {
  border-radius: 12px;
  margin-top: 16px;
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2329;
}
.rank-badge {
  display: inline-block;
  min-width: 46px;
  padding: 0 8px;
  height: 22px;
  line-height: 22px;
  border-radius: 11px;
  color: #fff;
  font-size: 12px;
  text-align: center;
}
.product-link {
  color: #1677ff;
  cursor: pointer;
}
.product-link:hover {
  text-decoration: underline;
}
.sub-text {
  font-size: 12px;
  color: #999;
}
.dual-line {
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.dual-line.is-usd {
  color: #8a8f99;
}
.profit-cell {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.is-profit {
  color: #16a34a;
}
.is-loss {
  color: #dc2626;
}

.table-card :deep(.ant-table) {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.table-card :deep(.ant-table-thead > tr > th) {
  background: #f7f9fc;
  color: #4b5563;
  font-weight: 600;
  border-bottom: 1px solid #eef1f6;
  white-space: nowrap;
}
.table-card :deep(.ant-table-tbody > tr > td) {
  border-bottom: 1px solid #f2f4f8;
}
.table-card :deep(.ant-table-tbody > tr:nth-child(even) > td) {
  background: #fcfdff;
}
.table-card :deep(.ant-table-tbody > tr:hover > td) {
  background: #f0f7ff !important;
}
.table-card :deep(.ant-table-pagination) {
  margin: 14px 0 2px;
}
</style>
