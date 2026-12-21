<template>
  <a-drawer
    v-model:open="innerOpen"
    :title="drawerTitle"
    :size="'80%'"
    destroy-on-hidden
  >
    <a-alert
      type="info"
      show-icon
      class="mb-16"
      description="标签颜色：绿色=通过，红色=失败；「--」表示未上报测试记录；「未烧号」表示该 License 未烧号但有测试记录，计入测试总数，不计入烧号成功/失败数；烧号失败按最终结果计一台，重试成功不重复计数。"
    />

    <div class="toolbar">
      <span class="total-info">共 <strong>{{ total }}</strong> 条明细</span>
      <a-button :loading="exportLoading" @click="handleExport">
        <template #icon><DownloadOutlined /></template>
        导出
      </a-button>
    </div>

    <a-table
      :data-source="detailData"
      :columns="columns"
      bordered
      :loading="loading"
      :locale="{ emptyText: '暂无明细数据' }"
      :scroll="{ x: scrollX }"
      :pagination="tablePagination"
      @change="handlePageChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'license'">
          <a-button type="link" size="small" class="link-btn" @click="openLicenseDetail(record.license)">
            {{ record.license }}
          </a-button>
        </template>

        <template v-else-if="column.key === 'product'">
          <div class="double-row-cell">
            <div class="main-text">{{ record.productName || '-' }}</div>
            <div class="sub-text">{{ record.productId || '-' }}</div>
          </div>
        </template>

        <template v-else-if="column.key === 'orderId'">
          {{ record.orderId || '-' }}
        </template>

        <template v-else-if="column.key === 'burnStatus'">
          <a-tag :color="burnStatusColor(record.burnStatus)">{{ burnStatusLabel(record.burnStatus) }}</a-tag>
        </template>

        <template v-else-if="column.key === 'testItems'">
          <template v-if="record.testItems && record.testItems.length">
            <a-tag v-for="(item, idx) in record.testItems" :key="idx" :color="itemColor(item.result)">
              {{ item.itemName }}{{ resultSuffix(item.result) }}
            </a-tag>
          </template>
          <span v-else class="sub-text">--</span>
        </template>

        <template v-else-if="column.key === 'testTime'">
          {{ formatTime(record.testTime) }}
        </template>
      </template>
    </a-table>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { DownloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getProduceTestStatisticsDetail, exportProduceTestStatisticsDetail } from '@/api/production/testStatistics.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  uid: { type: String, default: '' },
  account: { type: String, default: '' },
  date: { type: String, default: '' },
})
const emit = defineEmits(['update:open'])

const { message } = App.useApp()
const router = useRouter()

// 抽屉显隐统一走 open 双向绑定（antdv-next 已无旧版 visible 写法）
const innerOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
})

const drawerTitle = computed(() => `License 明细 — ${props.account} · ${props.date}`)

const columns = [
  { key: 'license', title: 'License', width: 200 },
  { key: 'product', title: '产品信息', width: 180 },
  { key: 'orderId', title: '工单ID', width: 160 },
  { key: 'burnStatus', title: '烧号状态', width: 110, align: 'center' },
  { key: 'testItems', title: '测试结果', width: 280 },
  { key: 'testTime', title: '测试时间', width: 170, align: 'center', fixed: 'right' },
]

// 有 fixed 列时必须配 scroll.x（否则固定列错位）；跟随列宽求和，避免手写数字与列宽脱节
const scrollX = columns.reduce((sum, c) => sum + (c.width || 0), 0)

const detailData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const exportLoading = ref(false)

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  pageSizeOptions: ['20', '50', '100'],
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

// 打开时初始化：走 watch(open) 而非弹窗的生命周期回调（后者在 antdv-next 下不可靠）
watch(() => props.open, (val) => {
  if (val) {
    page.value = 1
    fetchDetail()
  }
})

async function fetchDetail() {
  if (!props.uid || !props.date) return
  loading.value = true
  try {
    const res = await getProduceTestStatisticsDetail({
      uid: props.uid,
      date: props.date,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      detailData.value = res.data.list ?? []
      total.value = res.data.page?.totalCount ?? 0
    } else {
      message.error('查询明细失败，请重试')
    }
  } catch {
    message.error('查询明细失败，请重试')
  } finally {
    loading.value = false
  }
}

function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  fetchDetail()
}

function openLicenseDetail(license) {
  const route = router.resolve({ path: '/production/license-query', query: { license } })
  window.open(route.href, '_blank')
}

const burnStatusLabelMap = { success: '烧号成功', fail: '烧号失败', none: '未烧号' }
const burnStatusLabel = (v) => burnStatusLabelMap[v] ?? '未烧号'
const burnStatusColor = (v) => (v === 'success' ? 'success' : v === 'fail' ? 'error' : 'warning')

const itemColor = (result) => (result === 'pass' ? 'success' : result === 'fail' ? 'error' : 'default')
const resultSuffix = (result) => (result === 'pass' ? '：通过' : result === 'fail' ? '：失败' : '')

function formatTime(sec) {
  if (!sec) return '-'
  return dayjs.unix(sec).format('YYYY-MM-DD HH:mm:ss')
}

async function handleExport() {
  if (!props.uid || !props.date) return
  exportLoading.value = true
  try {
    const res = await exportProduceTestStatisticsDetail({ uid: props.uid, date: props.date })
    if (res.code === 0 && res.data?.fileUrl) {
      window.open(res.data.fileUrl, '_blank')
      message.success('License 明细导出成功，请查看下载列表')
    } else {
      message.error('导出失败，请稍后重试')
    }
  } catch {
    message.error('导出失败，请稍后重试')
  } finally {
    exportLoading.value = false
  }
}
</script>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.total-info {
  font-size: 14px;
  color: #606266;
}
.total-info strong { color: #303133; }
.double-row-cell { display: flex; flex-direction: column; gap: 3px; }
.main-text { font-size: 14px; font-weight: 500; color: #303133; }
.sub-text { font-size: 12px; color: #909399; }
.link-btn { padding: 0; height: auto; }
</style>
