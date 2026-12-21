<template>
  <a-card variant="borderless" class="dash-card">
    <div class="flex items-center justify-between card-title">
      <h3 class="text-18 font-bold m-0">畅销套餐</h3>
      <div class="flex items-center gap-8">
        <a-select v-model:value="refundPolicy" style="width: 120px" :options="policyOptions" @change="handleChange" />
        <a-segmented v-model:value="region" :options="regionOptions" @change="handleChange" />
      </div>
    </div>
    <a-spin :spinning="loading" class="dash-spin">
      <div class="dash-table-wrap">
        <a-table
          :data-source="data"
          :columns="columns"
          :pagination="tablePagination"
          size="small"
          row-key="packageId"
          bordered
          class="dash-table"
          :scroll="{ y: TABLE_SCROLL_Y }"
          @change="handleTableChange"
        >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'rank'">
            <span v-if="record.rank === 1" class="rank-badge gold">1</span>
            <span v-else-if="record.rank === 2" class="rank-badge silver">2</span>
            <span v-else-if="record.rank === 3" class="rank-badge bronze">3</span>
            <span v-else class="rank-plain">{{ record.rank }}</span>
          </template>
          <template v-else-if="column.key === 'package'">
            <div class="cell-main">{{ record.packageName || '—' }}</div>
            <div class="cell-sub">{{ record.packageId }}</div>
          </template>
          <template v-else-if="column.key === 'salesCount'">
            {{ formatCount(record.salesCount) }}
          </template>
          <template v-else-if="column.key === 'salesAmount'">
            <span class="amount" :style="{ color: region === 1 ? '#fa8c16' : '#722ed1' }">
              {{ region === 1 ? '¥' : '$' }}{{ formatAmount(region === 1 ? record.salesCny : record.salesOversea) }}
            </span>
          </template>
        </template>
        </a-table>
      </div>
    </a-spin>
  </a-card>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { message } from 'antdv-next'
import { fen2yuan } from '@/utils/index'
import { getHotPackage } from '@/api/entData/orderDashboard'

// 畅销套餐：数据请求自包含（全量累计存量订单，无时间范围；退款口径与国内/海外切换均在组件内触发重拉）
// 分页：默认 page=1&pageSize=10；表格可视高度固定 5 行（scroll.y），多余行与翻页在表格内部滚动/分页
const TABLE_SCROLL_Y = 240 // 可视约 5 行内容高度（small 行高约 39px + 表头 40px + 留白）
const PAGE_SIZE = 10

const data = ref([])
const loading = ref(false)
const pagination = ref({ page: 1, pageSize: PAGE_SIZE, total: 0 })

const tablePagination = computed(() => ({
  current: pagination.value.page,
  pageSize: pagination.value.pageSize,
  total: pagination.value.total,
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 条`,
}))

const policyOptions = [
  { label: '剔除退款', value: 1 },
  { label: '包含退款', value: 2 },
]
const regionOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 },
]

const refundPolicy = ref(1)
const region = ref(1)

async function load() {
  loading.value = true
  try {
    const res = await getHotPackage({
      refundPolicy: refundPolicy.value,
      region: region.value,
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
    })
    if (res.code === 0) {
      data.value = Array.isArray(res.data?.list) ? res.data.list : []
      const pg = res.data?.page || {}
      pagination.value.page = pg.page || 1
      pagination.value.pageSize = pg.pageSize || PAGE_SIZE
      pagination.value.total = pg.totalCount || 0
    } else message.error(res.message || '畅销套餐获取失败')
  } catch {
    message.error('畅销套餐获取失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)

// 切换退款口径/国内海外：回到第 1 页并重新拉取
function handleChange() {
  pagination.value.page = 1
  load()
}

// a-table 内置分页翻页/切换 pageSize：更新分页状态后重拉
function handleTableChange(pager) {
  if (pager.current !== pagination.value.page) pagination.value.page = pager.current
  if (pager.pageSize !== pagination.value.pageSize) pagination.value.pageSize = pager.pageSize
  load()
}

const columns = [
  { key: 'rank', title: '排名', width: 56 },
  { key: 'package', title: '套餐名称', dataIndex: 'packageName' },
  { key: 'salesCount', title: '销量', dataIndex: 'salesCount', align: 'right' },
  { key: 'salesAmount', title: '销售金额', dataIndex: 'salesCny', align: 'right' },
]

function formatCount(v) {
  return Number(v || 0).toLocaleString()
}
function formatAmount(v) {
  return fen2yuan(Number(v || 0))
}
</script>

<style scoped>
.card-title {
  margin-bottom: 16px;
}
.cell-main {
  color: #333;
}
.cell-sub {
  color: #999;
  font-size: 12px;
}
.amount {
  font-weight: 600;
}
/* 表格：内容区 flex 铺满（Grid 等高拉伸），min-height 兜底；表格可视区固定 5 行（scroll.y 产生内部 y 滚动条），分页在下方固定 */
.dash-table-wrap {
  flex: 1 1 auto;
  min-height: 300px;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.dash-table {
  flex: 1 1 auto;
  min-height: 0;
}
.dash-table :deep(.ant-table-body) {
  overflow-y: auto;
}
/* 表格上方无分页时内容顶对齐；分页紧凑贴表格 */
.dash-table :deep(.ant-table-pagination) {
  margin: 8px 0 0;
}
.rank-badge {
  display: inline-block;
  width: 20px;
  height: 20px;
  border-radius: 4px;
  line-height: 20px;
  text-align: center;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}
.rank-badge.gold {
  background: linear-gradient(135deg, #f6d365, #fda085);
}
.rank-badge.silver {
  background: linear-gradient(135deg, #cfd9df, #a0aab2);
}
.rank-badge.bronze {
  background: linear-gradient(135deg, #e0a66c, #c9743c);
}
.rank-plain {
  color: #999;
}
</style>
