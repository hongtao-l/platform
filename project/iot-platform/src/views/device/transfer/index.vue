<template>
  <HmContainer>
    <a-card class="mb-12">
      <div class="transfer-header flex-between">
        <a-tabs v-model:active-key="activeTab" @change="handleTabChange" :items="tabItems" />
        <a-button v-hasPermi="'device:transfer:add'" v-if="activeTab === 'outgoing'" type="primary" @click="wizardVisible = true">
          <template #icon><PlusOutlined /></template>
          发起转移
        </a-button>
      </div>

      <!-- 筛选区 -->
      <a-form class="filter-form" layout="inline" :model="filter">
        <a-form-item>
          <a-input v-model:value="filter.license" placeholder="License 搜索" allow-clear style="width: 200px" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="filter.transferNo" placeholder="任务单号" allow-clear style="width: 200px" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="filter.status" mode="multiple" placeholder="状态" allow-clear
            style="width: 200px" :options="statusOptions" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="filter.dateRange" value-format="X"
            :placeholder="['发起开始时间', '发起结束时间']" style="width: 300px; max-width: 300px; flex-shrink: 0;" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleQuery">
            <template #icon><SearchOutlined /></template>
            查询
          </a-button>
          <a-button class="ml-12" @click="handleReset">
            <template #icon><ReloadOutlined /></template>
            重置
          </a-button>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card :loading="loading">
      <a-table :data-source="list" :columns="columns" style="width: 100%" bordered row-key="id" :scroll="{ x: 1200 }"
        :locale="tableLocale"
        :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'transferNo'">
            <a-button type="link" size="small" @click="openDetail(record)">{{ record.transferNo }}</a-button>
            <a-button type="link" size="small" @click="copyText(record.transferNo)">
              <template #icon><CopyOutlined /></template>
            </a-button>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ formatTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'product'">
            <div>{{ record.productName }}</div>
            <div class="text-gray-400 text-12">{{ record.productId }}</div>
          </template>
          <template v-else-if="column.key === 'company'">
            <div>{{ activeTab === 'outgoing' ? record.targetCompanyName : record.sourceCompanyName }}</div>
            <div class="text-gray-400 text-12">
              {{ activeTab === 'outgoing' ? record.targetCompanyId : record.sourceCompanyId }}
            </div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColorMap[record.status] || 'default'">
              {{ currentStatusMap[record.status]?.label }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="openDetail(record)">
              <template #icon><ProfileOutlined /></template>
              {{ activeTab === 'outgoing' ? '查看明细' : '查看设备清单' }}
            </a-button>
            <template v-if="!appStore.isPlatform">
              <a-button v-hasPermi="'device:transfer:revoke'" v-if="activeTab === 'outgoing' && record.status === 1" type="link" size="small" danger
                @click="handleRevoke(record)"><template #icon><UndoOutlined /></template>撤销</a-button>
              <template v-if="activeTab === 'incoming' && record.status === 1">
                <a-button type="link" size="small" @click="handleReceive(record)"><template #icon><CheckOutlined /></template>确认接收</a-button>
                <a-button type="link" size="small" danger @click="handleReject(record)"><template #icon><StopOutlined /></template>拒绝</a-button>
              </template>
            </template>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 弹窗/抽屉 -->
    <TransferWizardDialog v-model="wizardVisible" @success="handleRefresh" />
    <TransferDetailDrawer v-model="detailVisible" :transfer="currentTransfer"
      :perspective="activeTab === 'outgoing' ? 'sender' : 'receiver'" />
    <ConfirmReceiveDialog v-model="receiveVisible" :transfer="currentTransfer" @success="handleRefresh" />
    <RejectDialog v-model="rejectVisible" :transfer="currentTransfer" @success="handleRefresh" />
    <RevokeDialog v-model="revokeVisible" :transfer="currentTransfer" @success="handleRefresh" />
  </HmContainer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { CopyOutlined, PlusOutlined, SearchOutlined, ReloadOutlined, ProfileOutlined, CheckOutlined, StopOutlined, UndoOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { listTransfersAPI } from '@/api/device/transfer.js'
import HmContainer from '@/layouts/hmContainer.vue'
import TransferWizardDialog from './components/TransferWizardDialog.vue'
import TransferDetailDrawer from './components/TransferDetailDrawer.vue'
import ConfirmReceiveDialog from './components/ConfirmReceiveDialog.vue'
import RejectDialog from './components/RejectDialog.vue'
import RevokeDialog from './components/RevokeDialog.vue'

const { message } = App.useApp()

const appStore = useAppStore()
const tabs = [
  { name: 'outgoing', label: '由我发起（转出）' },
  { name: 'incoming', label: '待我处理（转入）' },
]
const activeTab = ref('outgoing')
const tabItems = tabs.map(t => ({ key: t.name, label: t.label }))


const filter = reactive({
  license: '',
  transferNo: '',
  status: [],
  dateRange: [],
})

const outgoingStatusMap = {
  1: { label: '待对方确认', color: 'default' },
  2: { label: '对方已接收', color: 'success' },
  3: { label: '对方已拒绝', color: 'red' },
  4: { label: '我已撤销', color: 'default' },
}
const incomingStatusMap = {
  1: { label: '待我接收', color: 'default' },
  2: { label: '我已接收', color: 'success' },
  3: { label: '我已拒绝', color: 'red' },
  4: { label: '对方已撤销', color: 'default' },
}
const currentStatusMap = computed(() =>
  activeTab.value === 'outgoing' ? outgoingStatusMap : incomingStatusMap
)
const statusColorMap = computed(() => {
  const map = {}
  Object.entries(currentStatusMap.value).forEach(([key, item]) => { map[key] = item.color })
  return map
})
const statusOptions = computed(() =>
  Object.entries(currentStatusMap.value).map(([key, item]) => ({
    label: item.label,
    value: Number(key),
  }))
)
const tableLocale = computed(() => ({
  emptyText: activeTab.value === 'outgoing' ? '暂无转出记录' : '暂无待处理的转移',
}))

const list = ref([])
const loading = ref(false)
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
  current: pagination.page,
  pageSize: pagination.pageSize,
  total: pagination.total,
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

const wizardVisible = ref(false)
const detailVisible = ref(false)
const receiveVisible = ref(false)
const rejectVisible = ref(false)
const revokeVisible = ref(false)
const currentTransfer = ref(null)

const columns = computed(() => [
  { key: 'transferNo', title: '任务单号', width: 200 },
  { key: 'createdAt', title: '发起时间', width: 160 },
  { key: 'product', title: activeTab.value === 'outgoing' ? '转移产品' : '关联产品', width: 180 },
  { key: 'deviceCount', title: '设备数量', dataIndex: 'deviceCount', width: 100 },
  { key: 'company', title: activeTab.value === 'outgoing' ? '接收企业' : '来源企业', width: 160 },
  { key: 'status', title: '状态', width: 110 },
  { key: 'action', title: '操作', width: 240, fixed: 'right' },
])

function formatTime(ts) {
  if (!ts) return '—'
  return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
}

async function loadList() {
  loading.value = true
  try {
    const res = await listTransfersAPI({
      type: activeTab.value === 'outgoing' ? 1 : 2,
      license: filter.license,
      transferNo: filter.transferNo,
      status: filter.status.length > 0 ? filter.status.join(',') : '',
      startTime: filter.dateRange[0] || 0,
      endTime: filter.dateRange[1] || 0,
      page: pagination.page,
      pageSize: pagination.pageSize,
    })
    if (res.code === 0) {
      list.value = res.data.list || []
      pagination.total = res.data.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleTabChange() {
  filter.license = ''
  filter.transferNo = ''
  filter.status = []
  filter.dateRange = []
  pagination.page = 1
  loadList()
}

// 分页变化回调（script 中定义，统一写法避免模板内联赋值）
function handlePageChange(pager) {
  pagination.page = pager.current
  pagination.pageSize = pager.pageSize
  loadList()
}

function handleQuery() {
  pagination.page = 1
  loadList()
}

function handleReset() {
  filter.license = ''
  filter.transferNo = ''
  filter.status = []
  filter.dateRange = []
  pagination.page = 1
  loadList()
}

function handleRefresh() {
  pagination.page = 1
  loadList()
}

function openDetail(row) {
  currentTransfer.value = row
  detailVisible.value = true
}

function handleRevoke(row) {
  currentTransfer.value = row
  revokeVisible.value = true
}

function handleReceive(row) {
  currentTransfer.value = row
  receiveVisible.value = true
}

function handleReject(row) {
  currentTransfer.value = row
  rejectVisible.value = true
}

function copyText(text) {
  navigator.clipboard.writeText(text)
  message.success('已复制')
}

loadList()
</script>

<style scoped>
.page-title-bar {
  margin-bottom: 16px;
}
.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}
.transfer-header {
  align-items: center;
}
.flex-between {
  display: flex;
  justify-content: space-between;
}
</style>
