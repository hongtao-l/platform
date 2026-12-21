<template>
  <a-drawer v-model:open="visible" title="转移明细" :size="600" destroy-on-hidden>
    <!-- 转移信息卡片 -->
    <a-descriptions bordered :column="2" size="small" :items="summaryItems">
      <template #contentRender="{ item }">
        <template v-if="item.key === 'status'">
          <a-tag :color="statusTagColor">{{ statusLabel }}</a-tag>
        </template>
        <template v-else>
          {{ item.content }}
        </template>
      </template>
    </a-descriptions>

    <!-- 设备清单 -->
    <div class="section-block">
      <div class="section-header">
        <span class="section-title">设备清单</span>
        <div class="section-actions">
          <a-input v-model:value="deviceSearch" placeholder="搜索 License" size="small" allow-clear
            @keyup.enter="loadDevices" style="width: 180px" />
          <a-button size="small" @click="loadDevices">
            <template #icon><SearchOutlined /></template>
            查询
          </a-button>
          <a-button size="small" @click="handleExport" :loading="exporting">
            <template #icon><DownloadOutlined /></template>
            导出
          </a-button>
        </div>
      </div>

      <a-table :data-source="deviceList" :columns="deviceColumns" :loading="deviceLoading" bordered row-key="license" size="small"
        :pagination="devicePage.total > devicePage.pageSize ? deviceTablePagination : false" @change="handleDevicePageChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'license'">
            {{ record.license }}
          </template>
          <template v-else-if="column.key === 'transferStatus'">
            <a-tag :color="transferStatusColor(record.transferStatus)">
              {{ transferStatusLabel(record.transferStatus) }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'bindStatus'">
            {{ record.bindStatus === 1 ? '已绑定' : '未绑定' }}
          </template>
        </template>
      </a-table>
    </div>

    <!-- 操作日志 -->
    <div class="section-block">
      <div class="section-header">
        <span class="section-title">操作日志</span>
      </div>
      <a-timeline v-if="logs.length > 0" :items="timelineItems" />
      <div v-else class="empty-tip">暂无操作日志</div>
    </div>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import dayjs from 'dayjs'
import { SearchOutlined, DownloadOutlined } from '@antdv-next/icons'
import { saveAs } from '@/utils/download.js'
import { getTransferDetailAPI, getTransferDevicesAPI, exportTransferDevicesAPI } from '@/api/device/transfer.js'

const visible = defineModel({ default: false })
const props = defineProps({
  transfer: { type: Object, default: null },
  perspective: { type: String, default: 'sender' },
})

const detail = ref({})
const logs = ref([])
const deviceList = ref([])
const deviceLoading = ref(false)
const exporting = ref(false)
const deviceSearch = ref('')
const devicePage = reactive({ page: 1, pageSize: 20, total: 0 })

// 设备清单分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const deviceTablePagination = computed(() => ({
  current: devicePage.page,
  pageSize: devicePage.pageSize,
  total: devicePage.total,
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

const senderStatusMap = {
  1: { label: '待对方确认', color: 'default' },
  2: { label: '对方已接收', color: 'success' },
  3: { label: '对方已拒绝', color: 'red' },
  4: { label: '我已撤销', color: 'default' },
}
const receiverStatusMap = {
  1: { label: '待我接收', color: 'default' },
  2: { label: '我已接收', color: 'success' },
  3: { label: '我已拒绝', color: 'red' },
  4: { label: '对方已撤销', color: 'default' },
}
const statusLabel = ref('')
const statusTagColor = ref('default')

const transferStatusMap = {
  0: { label: '正常', color: 'default' },
  1: { label: '转移中', color: 'warning' },
  2: { label: '已转移', color: 'success' },
}
function transferStatusColor(s) { return transferStatusMap[s]?.color || 'default' }
function transferStatusLabel(s) { return transferStatusMap[s]?.label || '未知' }

const actionMap = { 1: '发起转移', 2: '确认接收', 3: '拒绝接收', 4: '撤销转移' }
function logActionLabel(type) { return actionMap[type] || '操作' }

const summaryItems = computed(() => {
  const items = [
    { key: 'transferNo', label: '任务单号', content: detail.value.transferNo },
    { key: 'createdAt', label: '发起时间', content: formatTime(detail.value.createdAt) },
  ]
  if (props.perspective === 'sender') {
    items.push(
      { key: 'targetCompany', label: '接收企业', content: `${detail.value.targetCompanyName}（${detail.value.targetCompanyId}）` },
      { key: 'product', label: '转移产品', content: `${detail.value.productName}（${detail.value.productId}）` },
    )
  } else {
    items.push(
      { key: 'sourceCompany', label: '来源企业', content: `${detail.value.sourceCompanyName}（${detail.value.sourceCompanyId}）` },
      { key: 'product', label: '关联产品', content: `${detail.value.productName}（${detail.value.productId}）` },
    )
  }
  items.push(
    { key: 'deviceCount', label: '设备数量', content: `${detail.value.deviceCount} 台` },
    { key: 'status', label: '状态' },
    { key: 'remark', label: '转移备注', content: detail.value.remark || '—', span: 2 },
  )
  if (detail.value.rejectReason) {
    items.push({ key: 'rejectReason', label: '拒绝原因', content: detail.value.rejectReason, span: 2 })
  }
  return items
})

const timelineItems = computed(() =>
  logs.value.map(log => ({
    key: log.id ?? log.createdAt,
    label: formatTime(log.createdAt),
    content: `${logActionLabel(log.actionType)} — ${log.companyName} / ${log.operatorName}`,
    color: 'blue',
  }))
)

const deviceColumns = [
  { key: 'license', title: 'License 编号', dataIndex: 'license' },
  { key: 'transferStatus', title: '转移状态', width: 100 },
  { key: 'bindStatus', title: '绑定状态', width: 100 },
]

function formatTime(ts) {
  if (!ts) return '—'
  return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
}

async function loadDetail() {
  if (!props.transfer?.id) return
  const res = await getTransferDetailAPI({ id: props.transfer.id })
  if (res.code === 0) {
    detail.value = res.data.info || {}
    logs.value = res.data.logs || []
    const statusMap = props.perspective === 'sender' ? senderStatusMap : receiverStatusMap
    const s = statusMap[detail.value.status]
    statusLabel.value = s?.label || ''
    statusTagColor.value = s?.color || 'default'
  }
}

async function loadDevices() {
  if (!props.transfer?.id) return
  deviceLoading.value = true
  try {
    const res = await getTransferDevicesAPI({
      id: props.transfer.id,
      license: deviceSearch.value,
      page: devicePage.page,
      pageSize: devicePage.pageSize,
    })
    if (res.code === 0) {
      deviceList.value = res.data.list || []
      devicePage.total = res.data.page?.totalCount || 0
    }
  } finally {
    deviceLoading.value = false
  }
}

// 分页变化回调（script 中定义，统一写法避免模板内联赋值）
function handleDevicePageChange(pager) {
  devicePage.page = pager.current
  devicePage.pageSize = pager.pageSize
  loadDevices()
}

async function handleExport() {
  if (!props.transfer?.id) return
  exporting.value = true
  try {
    const res = await exportTransferDevicesAPI({ id: props.transfer.id })
    saveAs(res, `设备清单_${props.transfer.transferNo || 'export'}.xlsx`)
  } finally {
    exporting.value = false
  }
}

// 打开时重置并加载（antd 无 @open 事件，用 watch visible）
watch(visible, (val) => {
  if (val) handleOpen()
})

function handleOpen() {
  deviceSearch.value = ''
  devicePage.page = 1
  if (props.transfer?.id) {
    loadDetail()
    loadDevices()
  }
}
</script>

<style scoped>
.section-block {
  margin-top: 24px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  position: relative;
  padding-left: 10px;
}
.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background-color: #1677ff;
}
.section-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.empty-tip {
  text-align: center;
  padding: 24px 0;
  color: #999;
  font-size: 13px;
}
</style>
