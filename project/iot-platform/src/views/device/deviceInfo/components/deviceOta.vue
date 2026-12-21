<template>
  <div class="device-ota-container">
    <!-- 提示区 -->
    <a-alert type="info" :closable="false" title="固件升级是实时下发，状态回传存在一定延迟" />

    <!-- 设备摘要区 -->
    <div class="device-summary">
      <a-row :gutter="24">
        <a-col :span="8">
          <span class="summary-label">设备 License：</span>
          <code>{{ license }}</code>
        </a-col>
        <a-col :span="8">
          <span class="summary-label">当前固件版本：</span>
          <span>{{ deviceInfo.dynamicData?.firmwareVersion || '--' }}</span>
          <a-tooltip title="从 PaaS 获取最新固件版本">
            <a-button
              type="text"
              size="small"
              class="refresh-version-btn"
              :loading="refreshingVersion"
              @click="refreshFirmwareVersion"
            >
              <template #icon><ReloadOutlined /></template>
            </a-button>
          </a-tooltip>
        </a-col>
        <a-col :span="8">
          <span class="summary-label">产品名称：</span>
          <span>{{ deviceInfo.productName || '--' }} ｜ {{ deviceInfo.productId || '--' }}</span>
        </a-col>
      </a-row>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <a-input
        v-model:value="searchText"
        placeholder="输入目标版本搜索"
        allow-clear
        style="width: 220px"
        @input="handleSearch"
      />
      <!-- 升级中冲突校验后移至提交接口 /device/ota/create，按钮不置灰 -->
      <a-button
        v-if="!isPlatformAdmin"
        type="primary"
        @click="showCreateDialog = true"
      >
        <template #icon><RocketOutlined /></template>
        发起固件OTA
      </a-button>
    </div>

    <!-- 记录表格 -->
    <a-table :loading="loading" :data-source="recordList" :columns="columns" bordered row-key="id" size="middle"
      :pagination="tablePagination" @change="handlePageChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'createdAt'">
          {{ fmtUnix(record.createdAt) }}
        </template>
        <template v-else-if="column.key === 'firmwareSource'">
          <a-tag v-if="record.firmwareSource === 1" color="blue">已定版固件</a-tag>
          <a-tag v-else color="orange">直接上传</a-tag>
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag v-if="record.status === 1" color="orange">升级中</a-tag>
          <a-tag v-else-if="record.status === 2" color="success">成功</a-tag>
          <span v-else class="status-failed">
            <a-tag color="red">失败</a-tag>
            <a-tooltip v-if="record.errMsg" :title="record.errMsg" placement="top">
              <WarningOutlined class="failed-icon" />
            </a-tooltip>
          </span>
        </template>
        <template v-else-if="column.key === 'deviceVersion'">
          <template v-if="record.status === 2 || record.status === 3">
            <span :style="{ color: record.status === 2 && record.targetVersion !== record.deviceFirmwareVersion ? '#f56c6c' : '' }">
              {{ record.deviceFirmwareVersion || '--' }}
            </span>
            <a-tooltip
              v-if="record.status === 2 && record.targetVersion !== record.deviceFirmwareVersion"
              title="设备上报版本与目标版本不一致"
              placement="top"
            >
              <WarningOutlined style="margin-left: 4px; color: #f56c6c" />
            </a-tooltip>
          </template>
          <span v-else>--</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button
            v-if="record.status === 2 || record.status === 3"
            type="link"
            size="small"
            @click="handleReDispatch(record)"
          >
            <template #icon><SendOutlined /></template>
            再次下发
          </a-button>
          <a-tooltip
            v-else
            title="升级中不可再次下发"
            placement="top"
          >
            <span class="disabled-link">再次下发</span>
          </a-tooltip>
        </template>
      </template>
      <template #emptyText>
        <a-empty v-if="searchText" description="未找到匹配的记录" />
        <a-empty v-else description="暂无 OTA 升级记录" />
      </template>
    </a-table>

    <!-- 发起OTA弹窗 -->
    <DeviceOtaDialog
      v-model="showCreateDialog"
      :license="license"
      :product-id="deviceInfo.productId"
      :current-firmware-version="deviceInfo.dynamicData?.firmwareVersion || ''"
      @success="handleOtaSuccess"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { App } from 'antdv-next'
import { WarningOutlined, RocketOutlined, SendOutlined, ReloadOutlined } from '@antdv-next/icons'
import { fmtUnix } from '@/utils/index.js'
import { useAppStore } from '@/stores/app.js'
import { listDeviceOtaRecordAPI, reDispatchDeviceOtaAPI } from '@/api/device/deviceOta.js'
import { getDeviceInfo } from '@/api/device/deviceInfo.js'
import DeviceOtaDialog from './DeviceOtaDialog.vue'

const props = defineProps({
  license: { type: String, required: true },
})

const appStore = useAppStore()
const { message, modal } = App.useApp()
const isPlatformAdmin = computed(() => appStore.isPlatform)

const loading = ref(false)
const refreshingVersion = ref(false)
const searchText = ref('')
const recordList = ref([])
const deviceInfo = ref({})
const showCreateDialog = ref(false)
const page = reactive({ page: 1, pageSize: 10, totalCount: 0 })

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
  current: page.page,
  pageSize: page.pageSize,
  total: page.totalCount,
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

const baseColumns = [
  { key: 'createdAt', title: '升级时间', width: 160 },
  { key: 'firmwareSource', title: '固件来源', width: 110 },
  { key: 'targetVersion', title: '目标版本', dataIndex: 'targetVersion', width: 120 },
  { key: 'status', title: '状态', width: 90 },
  { key: 'deviceVersion', title: '设备上报版本', width: 160 },
]
const columns = computed(() => [
  ...baseColumns,
  ...(!isPlatformAdmin.value ? [{ key: 'action', title: '操作', width: 100, fixed: 'right' }] : []),
])

let searchTimer = null

onMounted(() => {
  loadDeviceInfo()
  loadList()
})

async function loadDeviceInfo() {
  try {
    const res = await getDeviceInfo(props.license)
    if (res.code === 0) {
      deviceInfo.value = res.data || {}
      return true
    }
  } catch (e) {
    console.error('获取设备信息失败', e)
  }
  return false
}

// 从 PaaS 获取最新固件版本（/device/detail 会同步 PaaS 返回的 firmwareVersion）
async function refreshFirmwareVersion() {
  refreshingVersion.value = true
  try {
    const ok = await loadDeviceInfo()
    if (!ok) {
      message.error('获取最新固件版本失败')
    }
  } finally {
    refreshingVersion.value = false
  }
}

function handleOtaSuccess() {
  loadList()
  refreshFirmwareVersion()
}

async function loadList() {
  loading.value = true
  try {
    const res = await listDeviceOtaRecordAPI({
      license: props.license,
      search: searchText.value,
      page: page.page,
      pageSize: page.pageSize,
    })
    if (res.code === 0) {
      recordList.value = res.data?.list || []
      page.totalCount = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
  page.page = pager.current
  page.pageSize = pager.pageSize
  loadList()
}

function handleSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.page = 1
    loadList()
  }, 400)
}

async function handleReDispatch(row) {
  const currentVersion = deviceInfo.value.dynamicData?.firmwareVersion || ''
  if (!currentVersion) {
    message.warning('无法获取设备当前固件版本，请刷新页面后重试')
    return
  }
  modal.confirm({
    title: '再次下发确认',
    content: `确定要再次下发固件「${row.targetVersion}」吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await reDispatchDeviceOtaAPI({
          recordId: row.id,
          currentVersion,
        })
        if (res.code === 0) {
          message.success('已重新发起固件升级')
          loadList()
        }
      } catch (e) {
        console.error('再次下发失败', e)
        message.error('操作失败')
      }
    },
  })
}
</script>

<style scoped>
.device-ota-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.device-summary {
  background: #f5f7fa;
  padding: 12px 16px;
  border-radius: 4px;
}
.summary-label {
  color: #909399;
  font-size: 13px;
}
.refresh-version-btn {
  margin-left: 2px;
  color: #909399;
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.disabled-link {
  color: #c0c4cc;
  font-size: 13px;
  cursor: not-allowed;
}
.status-failed {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.failed-icon {
  color: #f56c6c;
  font-size: 14px;
  cursor: pointer;
}
</style>
