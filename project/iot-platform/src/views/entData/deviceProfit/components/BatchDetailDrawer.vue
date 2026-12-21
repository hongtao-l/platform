<script setup>
import { computed, ref, watch } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import CostAssumption from './CostAssumption.vue'
import { getDeviceProfitBatches } from '@/api/data/deviceProfit.js'
import { MONTH_COLUMNS } from '../constants.js'
import {
  calcBatchProfit,
  calcRevenueCnyValue,
  formatAmount,
  formatCount,
  formatDays,
  formatSignedMoney,
  profitClass,
} from '../utils/calc.js'

const props = defineProps({
  product: { type: Object, default: null },
  companyId: { type: String, default: '' },
  dayPrice: { type: Number, default: 6.5 },
  rate: { type: Number, default: 7.3 },
})

const emit = defineEmits(['update:dayPrice', 'update:rate'])

const visible = defineModel('open', { type: Boolean, default: false })

const loading = ref(false)
const error = ref('')
const detail = ref({ product: null, batches: [] })
const keyword = ref('')
const page = ref(1)
const pageSize = 5
const sortedInfo = ref({ field: '', order: '' })

const productInfo = computed(() => detail.value.product || props.product || {})

const batchesWithProfit = computed(() => {
  const assumption = { dayPrice: props.dayPrice, rate: props.rate }
  return (detail.value.batches || []).map((b) => ({
    ...b,
    profit: calcBatchProfit(b, assumption),
    revenueCnyValue: calcRevenueCnyValue(b.revenue, props.rate),
    monthlyCny: (b.monthlyRevenue || []).map((m) => calcRevenueCnyValue(m.amount, props.rate)),
  }))
})

const filteredBatches = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return batchesWithProfit.value
  return batchesWithProfit.value.filter((b) => {
    return String(b.orderName || '').toLowerCase().includes(kw) || String(b.orderId || '').toLowerCase().includes(kw)
  })
})

function sortValue(batch, field) {
  if (field === 'revenue') return batch.revenueCnyValue || 0
  if (field === 'profit') return batch.profit || 0
  if (/^m\d+$/.test(field)) {
    const idx = Number(field.slice(1)) - 1
    return batch.monthlyCny?.[idx] || 0
  }
  const v = batch[field]
  return v === null || v === undefined ? -Infinity : Number(v)
}

const sortedBatches = computed(() => {
  const rows = [...filteredBatches.value]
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
  { title: '批次（工单）', key: 'batch', width: 220, fixed: 'left' },
  { title: '生产周期', key: 'produceCycleDays', width: 100, align: 'right', sorter: true },
  { title: '销售周期', key: 'salesCycleDays', width: 100, align: 'right', sorter: true },
  { title: '采购成本', key: 'purchaseCost', width: 130, align: 'right', sorter: true },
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
  { title: '批次营收', key: 'revenue', width: 150, align: 'right', sorter: true, fixed: 'right' },
  { title: '批次盈亏', key: 'profit', width: 140, align: 'right', sorter: true, fixed: 'right' },
]

const columns = computed(() =>
  [...baseColumns, ...monthlyColumns, ...tailColumns].map((c) => ({
    ...c,
    sortOrder: c.sorter ? sortOrder(c.key) : null,
  })),
)

const pagination = computed(() => ({
  current: page.value,
  pageSize,
  total: filteredBatches.value.length,
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager, _filters, sorter) {
  page.value = pager?.current || 1
  if (sorter && sorter.order) {
    sortedInfo.value = { field: sorter.field || sorter.columnKey, order: sorter.order }
  } else {
    sortedInfo.value = { field: '', order: '' }
  }
}

watch(keyword, () => {
  page.value = 1
})

watch(visible, async (val) => {
  if (val && props.product?.productId) {
    keyword.value = ''
    page.value = 1
    sortedInfo.value = { field: '', order: '' }
    await load()
  }
})

async function load() {
  if (!props.product?.productId) return
  loading.value = true
  error.value = ''
  try {
    const res = await getDeviceProfitBatches({
      companyId: props.companyId || undefined,
      productId: props.product.productId,
    })
    if (res.code !== 0) throw new Error(res.msg || '批次明细获取失败')
    detail.value = res.data || { product: null, batches: [] }
  } catch (e) {
    error.value = e.message || '网络请求失败'
  } finally {
    loading.value = false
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
  <a-drawer v-model:open="visible" :size="1180" :footer="null" destroy-on-hidden>
    <template #title>
      <span>批次明细 - {{ productInfo.productName || '-' }}</span>
    </template>

    <div class="summary">
      <div class="summary-line">
        <span class="summary-label">产品：</span>
        <span>{{ productInfo.productName || '-' }}</span>
        <span class="sub-text">（{{ productInfo.productId || '-' }}）</span>
        <span class="summary-label ml-24">开发周期：</span>
        <span>{{ formatDays(productInfo.devCycleDays) }}<span v-if="hasCycle(productInfo.devCycleDays)"> 天</span></span>
      </div>
      <ol class="rules">
        <li>生产周期：License 生成（起始时间）——烧录完成（完结时间）的平均消耗时长；仅统计已完成烧录的 License。</li>
        <li>销售周期：License 烧录完成（起始时间）——用户绑定设备（完结时间）的平均消耗时长；仅统计已绑定设备。</li>
        <li>采购成本：License 的采购总成本，不含赠送授权。</li>
        <li>批次营收：截止当前设备产生的增值服务净营收「支付金额 − 退款金额」。</li>
      </ol>
    </div>

    <div class="toolbar">
      <a-input v-model:value="keyword" allow-clear placeholder="工单名称查询" class="search-input">
        <template #prefix><SearchOutlined /></template>
      </a-input>
      <CostAssumption
        compact
        :day-price="dayPrice"
        :rate="rate"
        @update:day-price="emit('update:dayPrice', $event)"
        @update:rate="emit('update:rate', $event)"
      />
    </div>

    <div v-if="error" class="error-block">
      <span>{{ error }}</span>
      <a-button size="small" @click="load">
        <template #icon><ReloadOutlined /></template>
        重试
      </a-button>
    </div>

    <a-table
      v-else
      class="batch-table"
      :data-source="sortedBatches"
      :loading="loading"
      :columns="columns"
      :pagination="pagination"
      :scroll="{ x: 3000 }"
      row-key="orderId"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'batch'">
          <div>{{ record.orderName || '未归属工单' }}</div>
          <div class="sub-text">{{ record.orderId || '-' }}</div>
        </template>
        <template v-else-if="column.key === 'produceCycleDays'">
          {{ formatDays(record.produceCycleDays) }}<span v-if="hasCycle(record.produceCycleDays)"> 天</span>
        </template>
        <template v-else-if="column.key === 'salesCycleDays'">
          {{ formatDays(record.salesCycleDays) }}<span v-if="hasCycle(record.salesCycleDays)"> 天</span>
        </template>
        <template v-else-if="column.key === 'purchaseCost'">
          ¥{{ formatAmount(record.purchaseCost) }}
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
        <a-empty :description="keyword ? '未找到匹配的工单' : '暂无批次数据'" />
      </template>
    </a-table>
  </a-drawer>
</template>

<style scoped>
.summary {
  padding: 14px 16px;
  background: #f7f9fc;
  border: 1px solid #eef1f6;
  border-radius: 10px;
  margin-bottom: 14px;
}
.summary-line {
  font-size: 13px;
  color: #1f2329;
}
.summary-label {
  color: #8a8f99;
}
.sub-text {
  font-size: 12px;
  color: #999;
}
.rules {
  margin: 8px 0 0;
  padding-left: 18px;
  color: #606266;
  font-size: 12px;
  line-height: 20px;
}
.toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.search-input {
  width: 260px;
}
.error-block {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 240px;
  color: #909399;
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

.batch-table :deep(.ant-table) {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.batch-table :deep(.ant-table-thead > tr > th) {
  background: #f7f9fc;
  color: #4b5563;
  font-weight: 600;
  border-bottom: 1px solid #eef1f6;
  white-space: nowrap;
}
.batch-table :deep(.ant-table-tbody > tr > td) {
  border-bottom: 1px solid #f2f4f8;
}
.batch-table :deep(.ant-table-tbody > tr:nth-child(even) > td) {
  background: #fcfdff;
}
.batch-table :deep(.ant-table-tbody > tr:hover > td) {
  background: #f0f7ff !important;
}
.batch-table :deep(.ant-table-pagination) {
  margin: 14px 0 2px;
}
</style>
