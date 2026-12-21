<script setup>
import { computed, ref, watch, onMounted } from 'vue'
import { ReloadOutlined } from '@antdv-next/icons'
import { fen2yuanK, toThousand } from '@/utils/index.js'
import { getFourGTopPackages } from '@/api/data/fourgRevenue'

// 套餐畅销：对齐原型 = 排名(胶囊Top徽标) | 套餐名称(主)+套餐ID(副行) | 销量 | 销售金额(¥/$两行)
// 本卡自治：自身持有退款口径筛选，切换仅触发本卡重新请求，不联动其它卡片
// 全量订单口径：销量计入全部订单（含退款单）；退款口径仅作用于金额（剔除=扣实退、包含=支付全额）
// 接口返回全部套餐（后端不截断），分页由本表承担
const CALIBER_OPTIONS = [
  { label: '剔除退款', value: 1 },
  { label: '包含退款', value: 2 }
]

const caliber = ref(1) // 本卡内部状态，默认剔除退款
const list = ref([])
const loading = ref(false)
const error = ref('')

async function load() {
  error.value = ''
  loading.value = true
  try {
    const res = await getFourGTopPackages({ refundCaliber: caliber.value })
    if (res.code === 0) {
      list.value = res?.data?.topPackages || []
    } else {
      throw new Error(res.msg || res.message || '套餐畅销获取失败')
    }
  } catch (e) {
    error.value = e.message || '网络请求失败'
  } finally {
    loading.value = false
  }
}

watch(caliber, () => load())
onMounted(load)

const rows = computed(() => (Array.isArray(list.value) ? list.value : []))

const columns = [
  { title: '排名', dataIndex: 'rank', width: 70, align: 'center', key: 'rank' },
  { title: '套餐名称', dataIndex: 'name', key: 'name' },
  { title: '销量', dataIndex: 'orderCount', width: 90, align: 'right', key: 'orderCount' },
  { title: '销售金额', dataIndex: 'amount', width: 150, align: 'right', key: 'amount' }
]

// 固定可视 5 行高度（超出内部滚动，表头固定），底部保留分页器
const pagination = computed(() => ({
  pageSize: 10,
  size: 'small',
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 条`
}))

const displayRows = computed(() =>
  rows.value.map((r, idx) => ({
    key: idx,
    rank: idx, // 0-based，徽标判断用
    name: r.packageName || '未知套餐',
    subId: r.packageId || '',
    orderCount: toThousand(r.orderCount || 0),
    amount: {
      cny: `¥ ${fen2yuanK(r.revenue?.amountCny)}`,
      usd: `$ ${fen2yuanK(r.revenue?.amountUsd)}`
    }
  }))
)

// Top1/2/3 胶囊徽章配色
const MEDAL = [
  { bg: '#F59E0B', text: 'Top 1' },
  { bg: '#9CA3AF', text: 'Top 2' },
  { bg: '#D97706', text: 'Top 3' }
]
function medal(idx) {
  return idx < 3 ? MEDAL[idx] : null
}
</script>

<template>
  <a-card variant="borderless" class="tp-card">
    <template #title>
      <span class="tp-title">套餐畅销</span>
    </template>
    <template #extra>
      <a-select v-model:value="caliber" :options="CALIBER_OPTIONS" size="small" class="tp-select" />
    </template>
    <a-spin :spinning="loading">
      <div class="tp-body">
        <a-table
          v-if="!error"
          :data-source="displayRows"
          :columns="columns"
          :pagination="pagination"
          :scroll="{ y: 300 }"
          size="small"
          class="tp-table"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'rank'">
              <span v-if="medal(record.rank)" class="tp-medal" :style="{ background: medal(record.rank).bg }">{{ medal(record.rank).text }}</span>
              <span v-else class="tp-plain">{{ record.rank + 1 }}</span>
            </template>
            <template v-else-if="column.key === 'name'">
              <div class="tp-name">{{ record.name }}</div>
              <div v-if="record.subId" class="tp-sub">{{ record.subId }}</div>
            </template>
            <template v-else-if="column.key === 'orderCount'">
              <strong>{{ record.orderCount }}</strong>
            </template>
            <template v-else-if="column.key === 'amount'">
              <div class="tp-amount">{{ record.amount.cny }}</div>
              <div class="tp-amount">{{ record.amount.usd }}</div>
            </template>
          </template>
          <template #emptyText>
            <a-empty description="暂无数据" />
          </template>
        </a-table>
        <div v-else class="tp-error">
          <span class="tp-error-msg">{{ error }}</span>
          <a-button size="small" @click="load"><template #icon><ReloadOutlined /></template>重试</a-button>
        </div>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.tp-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
}
.tp-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.tp-select {
  width: 120px;
}
/* 卡片正文统一 400px，与趋势/首充复充/排名卡对齐 */
.tp-body {
  height: 400px;
  display: flex;
  flex-direction: column;
}
/* a-table 根节点即 .ant-table-wrapper，直接给高度 */
.tp-table {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
}
/* DOM：.ant-table-wrapper > .ant-spin > .ant-spin-container > (.ant-table + .ant-table-pagination)
   逐层拉伸，body 内部滚动、分页器固定底部 */
.tp-table :deep(.ant-spin) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.tp-table :deep(.ant-spin-container) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.tp-table :deep(.ant-table) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.tp-table :deep(.ant-table-container) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.tp-table :deep(.ant-table-body) {
  flex: 1 1 auto;
  min-height: 0;
  max-height: none !important;
  overflow-y: auto !important;
}
.tp-table :deep(.ant-table-pagination) {
  flex: none;
  margin: 8px 0 0;
}
.tp-medal {
  display: inline-block;
  min-width: 40px;
  padding: 2px 8px;
  border-radius: 10px;
  color: #fff;
  font-weight: 600;
  font-size: 12px;
  text-align: center;
}
.tp-plain {
  color: #909399;
}
.tp-name {
  font-weight: 500;
}
.tp-sub {
  font-size: 12px;
  color: #909399;
}
.tp-amount {
  white-space: nowrap;
}
.tp-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 100%;
}
.tp-error-msg {
  color: #606266;
  font-size: 13px;
}
</style>
