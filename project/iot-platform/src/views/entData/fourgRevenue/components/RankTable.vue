<script setup>
import { ref, computed, onMounted } from 'vue'
import { ReloadOutlined } from '@antdv-next/icons'
import { fen2yuanK, toThousand } from '@/utils/index.js'

// 卡商排名 / 流量套餐排名 通用组件（复用 ×2）
// 对齐原型 = 排名(胶囊Top徽标) | 名称 | 订单量 | 设备规模 | 营收(¥/$两行)
// 本卡自治：自行请求（fetchFn 由父级注入）、独立 loading/失败态
// 排名方式本地重排（接口一次返回原始聚合，前端排序即时生效，不重请求）
const props = defineProps({
  title: { type: String, required: true },
  fetchFn: { type: Function, required: true }, // 拉取函数：getFourGMerchantRank / getFourGPackageRank
  nameKey: { type: String, required: true }, // 名称字段：merchantName / packageName
  nameColTitle: { type: String, default: '名称' }, // 名称列表头：卡商排名→卡商、套餐排名→套餐
  idKey: { type: String, default: '' }, // 名称下方副行ID字段（套餐排名传 packageId；卡商排名不传即不渲染）
  fallbackName: { type: String, default: '未识别' } // 名称空值兜底文案
})

const RANK_OPTIONS = [
  { label: '按订单量', value: 1 },
  { label: '按设备规模', value: 2 },
  { label: '按人民币营收', value: 3 },
  { label: '按美元营收', value: 4 }
]

const rankType = ref(1)
const rows = ref([])
const loading = ref(false)
const error = ref('')

async function load() {
  error.value = ''
  loading.value = true
  try {
    const res = await props.fetchFn()
    if (res.code === 0) {
      rows.value = res?.data?.list || []
    } else {
      throw new Error(res.msg || res.message || `${props.title}获取失败`)
    }
  } catch (e) {
    error.value = e.message || '网络请求失败'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const safeRows = computed(() => (Array.isArray(rows.value) ? rows.value : []))

// 依据当前排名方式排序并附加 rank
const displayRows = computed(() => {
  const list = [...safeRows.value]
  const val = (r) => {
    switch (rankType.value) {
      case 2: return r.deviceCount || 0
      case 3: return r.revenue?.amountCny || 0
      case 4: return r.revenue?.amountUsd || 0
      default: return r.orderCount || 0
    }
  }
  list.sort((a, b) => val(b) - val(a))
  return list.map((r, idx) => ({
    key: idx,
    rank: idx, // 0-based，徽标判断用
    name: r[props.nameKey] || props.fallbackName,
    subId: props.idKey ? (r[props.idKey] || '') : '', // 副行ID（仅套餐排名展示）
    orderCount: toThousand(r.orderCount || 0),
    deviceCount: toThousand(r.deviceCount || 0),
    amount: {
      cny: `¥ ${fen2yuanK(r.revenue?.amountCny)}`,
      usd: `$ ${fen2yuanK(r.revenue?.amountUsd)}`
    }
  }))
})

const columns = computed(() => [
  { title: '排名', dataIndex: 'rank', width: 60, align: 'center', key: 'rank' },
  { title: props.nameColTitle, dataIndex: 'name', key: 'name' },
  { title: '订单量', dataIndex: 'orderCount', width: 90, align: 'right', key: 'orderCount' },
  { title: '设备规模', dataIndex: 'deviceCount', width: 90, align: 'right', key: 'deviceCount' },
  { title: '营收', dataIndex: 'amount', width: 150, align: 'right', key: 'amount' }
])

// 固定可视 5 行高度（超出内部滚动，表头固定），底部保留分页器
const pagination = computed(() => ({
  pageSize: 10,
  size: 'small',
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 条`
}))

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
  <a-card variant="borderless" class="rk-card">
    <template #title>
      <span class="rk-head">
        <span class="rk-title">{{ title }}</span>
        <span class="rk-divider" />
        <span class="rk-rank-label">排名方式</span>
      </span>
    </template>
    <template #extra>
      <a-select v-model:value="rankType" :options="RANK_OPTIONS" size="small" class="rk-select w-110!" />
    </template>
    <a-spin :spinning="loading">
      <div class="rk-body">
        <a-table
          v-if="!error"
          :data-source="displayRows"
          :columns="columns"
          :pagination="pagination"
          :scroll="{ y: 300 }"
          size="small"
          class="rk-table"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'rank'">
              <span v-if="medal(record.rank)" class="rk-medal" :style="{ background: medal(record.rank).bg }">{{ medal(record.rank).text }}</span>
              <span v-else class="rk-plain">{{ record.rank + 1 }}</span>
            </template>
            <template v-else-if="column.key === 'name'">
              <div class="rk-name">{{ record.name }}</div>
              <div v-if="record.subId" class="rk-sub">{{ record.subId }}</div>
            </template>
            <template v-else-if="column.key === 'orderCount'">
              <strong>{{ record.orderCount }}</strong>
            </template>
            <template v-else-if="column.key === 'deviceCount'">
              <strong>{{ record.deviceCount }}</strong>
            </template>
            <template v-else-if="column.key === 'amount'">
              <div class="rk-amount">{{ record.amount.cny }}</div>
              <div class="rk-amount">{{ record.amount.usd }}</div>
            </template>
          </template>
          <template #emptyText>
            <a-empty description="暂无数据" />
          </template>
        </a-table>
        <div v-else class="rk-error">
          <span class="rk-error-msg">{{ error }}</span>
          <a-button size="small" @click="load"><template #icon><ReloadOutlined /></template>重试</a-button>
        </div>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.rk-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
}
/* 卡片正文统一 400px（表格卡基准高度 = 表头 + 5 行 + 分页器），图表卡同步加高 */
.rk-body {
  height: 400px;
  display: flex;
  flex-direction: column;
}
.rk-head {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}
.rk-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.rk-divider {
  width: 1px;
  height: 16px;
  background: #d9d9d9;
}
.rk-rank-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}
.rk-select {
  width: 140px;
}
/* a-table 根节点即 .ant-table-wrapper，直接给高度 */
.rk-table {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
}
/* DOM：.ant-table-wrapper > .ant-spin > .ant-spin-container > (.ant-table + .ant-table-pagination)
   逐层拉伸，body 内部滚动、分页器固定底部 */
.rk-table :deep(.ant-spin) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.rk-table :deep(.ant-spin-container) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.rk-table :deep(.ant-table) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.rk-table :deep(.ant-table-container) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.rk-table :deep(.ant-table-body) {
  flex: 1 1 auto;
  min-height: 0;
  max-height: none !important;
  overflow-y: auto !important;
}
.rk-table :deep(.ant-table-pagination) {
  flex: none;
  margin: 8px 0 0;
}
.rk-medal {
  display: inline-block;
  min-width: 40px;
  padding: 2px 8px;
  border-radius: 10px;
  color: #fff;
  font-weight: 600;
  font-size: 12px;
  text-align: center;
}
.rk-plain {
  color: #909399;
}
.rk-name {
  font-weight: 500;
}
.rk-sub {
  font-size: 12px;
  color: #909399;
}
.rk-amount {
  white-space: nowrap;
}
.rk-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 100%;
}
.rk-error-msg {
  color: #606266;
  font-size: 13px;
}
</style>
