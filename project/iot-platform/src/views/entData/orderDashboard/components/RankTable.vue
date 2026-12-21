<template>
  <a-card variant="borderless" class="dash-card">
    <div class="flex items-center card-title">
      <h3 class="text-18 font-bold m-0">{{ title }}</h3>
      <a-divider type="vertical" class="mx-12" />
      <span class="rank-label">排名方式</span>
      <a-select v-model:value="rankBy" style="width: 140px" :options="rankByOptions" @change="handleChange" />
    </div>
    <a-spin :spinning="loading" class="dash-spin">
      <div class="dash-table-wrap">
        <a-table
          :data-source="data"
          :columns="columns"
          :pagination="tablePagination"
          size="small"
          :row-key="rowKeyFn"
          bordered
          class="dash-table"
          :scroll="{ x: 640, y: TABLE_SCROLL_Y }"
          @change="handleTableChange"
        >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'rank'">
            <span v-if="record.rank === 1" class="rank-badge gold">1</span>
            <span v-else-if="record.rank === 2" class="rank-badge silver">2</span>
            <span v-else-if="record.rank === 3" class="rank-badge bronze">3</span>
            <span v-else class="rank-plain">{{ record.rank }}</span>
          </template>
          <template v-else-if="column.key === 'customer'">
            <a class="cell-link cell-ellipsis" :title="record.companyName || record.companyId" @click="goDetail(record)">{{ record.companyName || '—' }}</a>
            <div class="cell-sub ellipsis-text" :title="record.companyId">{{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'product'">
            <!-- 明星产品：单行展示，名称溢出省略；完整名称/产品ID 放悬浮 title -->
            <a
              class="cell-link cell-ellipsis"
              :title="record.productName ? (record.productId ? record.productName + '（' + record.productId + '）' : record.productName) : record.productId"
              @click="goDetail(record)"
              >{{ record.productName || '—' }}</a
            >
          </template>
          <template v-else-if="column.key === 'productCompany'">
            <!-- 明星产品：产品所属企业单行展示，名称溢出省略；完整企业名/企业ID 放悬浮 title -->
            <div
              class="cell-main cell-ellipsis"
              :title="record.productCompanyName ? (record.productCompanyId ? record.productCompanyName + '（' + record.productCompanyId + '）' : record.productCompanyName) : record.productCompanyId"
              >{{ record.productCompanyName || '—' }}</div
            >
          </template>
          <template v-else-if="column.key === 'orderCnt'">
            {{ formatCount(record.orderCnt) }}
          </template>
          <template v-else-if="column.key === 'deviceCnt'">
            {{ formatCount(record.deviceCnt) }}
          </template>
          <template v-else-if="column.key === 'revenue'">
            <div class="cell-revenue"><span class="cny">¥{{ formatAmount(record.revenueCny) }}</span></div>
            <div class="cell-revenue"><span class="usd">${{ formatAmount(record.revenueUsd) }}</span></div>
          </template>
        </template>
        </a-table>
      </div>
    </a-spin>
  </a-card>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'antdv-next'
import { fen2yuan } from '@/utils/index'
import { getCustomerRank, getProductRank } from '@/api/entData/orderDashboard'

const props = defineProps({
  type: { type: String, default: 'customer' }, // customer | product
})

// 排名：数据请求自包含（全量累计存量订单，无时间范围；剔除退款/按有效单量），排名方式切换在组件内触发重拉
// 分页：默认 page=1&pageSize=10；表格可视高度固定约 7 行（scroll.y），多余行与翻页在表格内部滚动/分页
const TABLE_SCROLL_Y = 300 // 可视约 7 行内容高度（small 行高约 39px + 表头 40px + 留白）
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

const router = useRouter()
const rankBy = ref(1)

const rankByOptions = [
  { label: '按有效单量', value: 1 },
  { label: '按设备规模', value: 2 },
  { label: '按人民币营收', value: 3 },
  { label: '按美元营收', value: 4 },
]

const title = computed(() => (props.type === 'customer' ? '客户价值排名' : '明星产品'))

async function load() {
  loading.value = true
  const api = props.type === 'customer' ? getCustomerRank : getProductRank
  try {
    const res = await api({
      rankBy: rankBy.value,
      refundPolicy: 1,
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
    })
    if (res.code === 0) {
      data.value = Array.isArray(res.data?.list) ? res.data.list : []
      const pg = res.data?.page || {}
      pagination.value.page = pg.page || 1
      pagination.value.pageSize = pg.pageSize || PAGE_SIZE
      pagination.value.total = pg.totalCount || 0
    } else message.error(res.message || `${title.value}获取失败`)
  } catch {
    message.error(`${title.value}获取失败`)
  } finally {
    loading.value = false
  }
}

onMounted(load)

// row-key：customer 表用 companyId、product 表用 productId（可能为空字符串，回退全局 rank 作唯一键；不用 index，antdv 已废弃 rowKey 的 index 参数）
const rowKeyFn = (record) => record.companyId || record.productId || `rank-${record.rank}`

const columns = computed(() => {
  const base = [{ key: 'rank', title: '排名', width: 56, fixed: 'left' , align: 'center' }]
  if (props.type === 'customer') {
    base.push(
      { width: 160, key: 'customer', title: '客户企业', dataIndex: 'companyName' },
      { width: 80, key: 'orderCnt', title: '有效订单', dataIndex: 'orderCnt', align: 'center' },
      { width: 80, key: 'deviceCnt', title: '设备规模', dataIndex: 'deviceCnt', align: 'center' },
      { width: 80, key: 'revenue', title: '有效营收', dataIndex: 'revenueCny', align: 'center' },
    )
  } else {
    base.push(
      { width: 140, key: 'product', title: '产品', dataIndex: 'productName' },
      { width: 150, key: 'productCompany', title: '产品所属企业', dataIndex: 'productCompanyName' },
      { width: 80, key: 'orderCnt', title: '有效订单', dataIndex: 'orderCnt', align: 'center' },
      { width: 80, key: 'deviceCnt', title: '设备规模', dataIndex: 'deviceCnt', align: 'center' },
      { width: 120, key: 'revenue', title: '有效营收', dataIndex: 'revenueCny', align: 'center' },
    )
  }
  return base
})

function handleChange() {
  // 切换排名方式：回到第 1 页并重新拉取
  pagination.value.page = 1
  load()
}

// a-table 内置分页翻页/切换 pageSize：更新分页状态后重拉
function handleTableChange(pager) {
  if (pager.current !== pagination.value.page) pagination.value.page = pager.current
  if (pager.pageSize !== pagination.value.pageSize) pagination.value.pageSize = pager.pageSize
  load()
}

function goDetail(record) {
  if (props.type === 'customer') {
    if (!record.companyId) return
    router.push({ path: '/company/info', query: { id: record.companyId } })
  } else {
    if (!record.productId) return
    router.push({ path: '/product/info', query: { id: record.productId } })
  }
}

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

.rank-label {
  color: #999;
  font-size: 13px;
  margin-right: 8px;
}

.cell-link {
  color: #1890ff;
  cursor: pointer;
}

.cell-main {
  color: #333;
}

.cell-sub {
  color: #999;
  font-size: 12px;
}

/* 文本省略工具类（主行/链接行/副行通用）：单行溢出省略 + 悬浮 title 展示全文 */
.cell-ellipsis,
.ellipsis-text {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  word-break: keep-all;
}

/* 表格单元格统一不换行（省略号由上面工具类控制），抵御 antd/全局样式导致的自动换行 */
.dash-table :deep(.ant-table-tbody > tr > td) {
  white-space: nowrap;
}

.cny {
  color: #52c41a;
}

.usd {
  color: #1890ff;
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
</style>
