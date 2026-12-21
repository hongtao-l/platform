<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import { getShareAppList, deleteShareApp, getAppInfoByAppIds } from '@/api/share/app.js'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { useAppStore } from '@/stores/app.js'
import SearchForm from './components/SearchForm.vue'
import CreateShareDrawer from './components/CreateShareDrawer.vue'
import ManageShareDrawer from './components/ManageShareDrawer.vue'
import ContinueShareDrawer from './components/ContinueShareDrawer.vue'
import ShareAppDialog from './components/ShareAppDialog.vue'
import DeviceListDrawer from './components/DeviceListDrawer.vue'
import ChildBatchExpand from './components/ChildBatchExpand.vue'
import { useRouter } from 'vue-router'
import { PlusOutlined, CopyOutlined, AppstoreOutlined, SettingOutlined, DeleteOutlined } from '@antdv-next/icons'
const { message, modal } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 平台企业作用域（由页面统一持有，三个位置共享） ──
const scopeCompanyId = defineModel('scopeCompanyId', { type: String, default: '' })
const props = defineProps({
  appCompanyName: { type: String, default: '' },
})
const emit = defineEmits(['companyLoaded'])

// 企业下拉加载完成后上抛，供页面缓存名称与首次默认企业
function handleCompanyLoaded(list) {
  emit('companyLoaded', list)
}

// 平台账号未选择企业时不允许以「平台账号」身份创建
function ensureCompanySelected() {
  if (isPlatform.value && !scopeCompanyId.value) {
    message.warning('请先选择 App 企业')
    return false
  }
  return true
}

watch(scopeCompanyId, () => {
  // 切换企业后清空上一家企业的查询条件，避免残留条件导致空列表
  searchRef.value?.resetForm?.()
  page.value = 1
  getList()
})

// ── 搜索 ──
const searchRef = ref()
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

function handleSearch(formData) {
  page.value = 1
  getList(formData)
}

function handleReset() {
  page.value = 1
  getList()
}

async function getList(formData) {
  // 平台账号：App分润必须按顶部所选 App 企业查看；未选企业时展示空列表（不做全量查询）
  if (isPlatform.value && !scopeCompanyId.value) {
    tableData.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const q = formData || searchRef.value?.form || {}
    const params = { page: page.value, pageSize: pageSize.value }
    // 平台账号：按所选 App 企业（分出方）过滤，等同于该企业账号入参
    if (isPlatform.value) params.fromCompanyId = scopeCompanyId.value
    if (q.productId) params.productId = q.productId
    if (q.deviceScope) params.deviceScope = q.deviceScope
    if (q.license) params.license = q.license
    if (q.toCompanyId) params.toCompanyId = q.toCompanyId
    if (q.produceOrderId) params.produceOrderId = q.produceOrderId
    const res = await getShareAppList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

// ── 表格自带分页 ──
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pagination) {
  page.value = pagination.current || 1
  pageSize.value = pagination.pageSize || 10
  getList()
}

// ── 删除分润 ──
const createDrawerVisible = ref(false)
const manageDrawerVisible = ref(false)
const manageDrawerRow = ref(null)

const continueDrawerVisible = ref(false)
const continueDrawerRow = ref(null)
const continueDrawerContext = ref({ deviceSource: 1, deviceScope: 1 })

function handleCreate() {
  if (!ensureCompanySelected()) return
  createDrawerVisible.value = true
}

function openManageDrawer(row) {
  manageDrawerRow.value = row
  manageDrawerVisible.value = true
}

function handleContinueShare(batchData, context = {}) {
  continueDrawerRow.value = batchData
  continueDrawerContext.value = {
    deviceSource: context.deviceSource ?? 1,
    deviceScope: context.deviceScope ?? 1,
  }
  continueDrawerVisible.value = true
}

function handleDelete(row) {
  modal.confirm({
    title: '风险提示',
    content: '你正在操作删除分润配置，一旦删除此分润配置下的所有的子级分润配置都将被删除（可能会影响到你的客户分润），删除将不可恢复！',
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await deleteShareApp(row.id)
        if (res.code === 0) {
          message.success('已删除')
          getList()
        }
      } catch {
        // handled by request interceptor
      }
    },
  })
}

// ── 复制 ──
const { copy } = useClipboard({ legacy: true })
function copyText(text) {
  copy(text).then(() => message.success('已复制'))
}

// 分润设备范围标签
function deviceScopeTag(type) {
  if (type === 1) return 'blue'
  if (type === 2) return 'warning'
  return 'default'
}

function deviceScopeLabel(type) {
  if (type === 1) return '按生产分润'
  if (type === 2) return '指定设备分润'
  return type || '—'
}

// 设备来源标签
function deviceSourceLabel(type) {
  if (type === 1) return '自有设备'
  if (type === 2) return '合作设备'
  return '—'
}

function deviceSourceTag(type) {
  if (type === 1) return 'success'
  if (type === 2) return 'blue'
  return 'default'
}

// ── 分润应用弹窗 ──
const appDialogVisible = ref(false)
const appDialogList = ref([])
const appDialogLoading = ref(false)

function getAppCount(app) {
  if (!app) return 0
  try {
    const ids = JSON.parse(app)
    return Array.isArray(ids) ? ids.length : 0
  } catch {
    return 0
  }
}

async function openAppDialog(row) {
  if (!row.app) return
  appDialogLoading.value = true
  appDialogVisible.value = true
  try {
    const res = await getAppInfoByAppIds({ app: row.app })
    if (res.code === 0) {
      appDialogList.value = res.data || []
    }
  } finally {
    appDialogLoading.value = false
  }
}

// ── 设备列表 Drawer ──
const deviceDrawerVisible = ref(false)
const deviceDrawerRow = ref(null)

function openDeviceDrawer(child) {
  deviceDrawerRow.value = child
  deviceDrawerVisible.value = true
}

// 格式化时间戳
function formatTime(timestamp) {
  if (!timestamp) return '—'
  const d = new Date(timestamp * 1000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
const router = useRouter()
function toCompanyPage() {
  router.push({
    path: "/company/cooperation"
  })
}

// ── 表格列 ──
// 平台账号额外展示「分润上级」（App企业/分出方），放在分润应用右侧
const columns = computed(() => {
  const list = [
    { key: 'serialNumber', title: '分润批次', width: 200 },
    { key: 'app', title: '分润应用', width: 100, align: 'center' },
    { key: 'deviceCompany', title: '设备企业', width: 200 },
    { key: 'product', title: '产品信息', width: 160 },
    { key: 'deviceScope', title: '分润设备范围', width: 180 },
    { key: 'deviceCount', title: '分润设备数', width: 100, align: 'center' },
    { key: 'toCompany', title: '分润企业', width: 180 },
    { key: 'updatedAt', title: '最后操作', width: 160 },
    { key: 'action', title: '操作', width: 220, fixed: 'right' },
  ]
  if (isPlatform.value) {
    list.splice(2, 0, { key: 'fromCompany', title: '分润上级', width: 200 })
  }
  return list
})

getList()
</script>

<template>


  <!-- 说明提示 -->
  <a-alert type="info" show-icon :closable="false" class="mb-16">
    <template #title>
      <span>在你的App上激活的设备，产生增值服务订单，你可将此部分收益对任意企业进行分润配置。App上的设备包含其他企业的设备，你可</span>
      <a-button type="link" size="small" style="padding: 0 2px; vertical-align: baseline"
        @click="toCompanyPage"><template #icon>
          <SettingOutlined />
        </template>点击此处</a-button>
      <span>前往添加使用你App的合作企业，为其配置分润。</span>
    </template>
  </a-alert>

  <!-- 平台账号：企业作用域 -->
  <div v-if="isPlatform" class="mb-16">
    <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="app" type="profit" :auto-default="false"
      placeholder="请选择企业查看App分润" @loaded="handleCompanyLoaded" />
  </div>

  <!-- 搜索表单（平台账号必须先选择 App 企业，查询条件跟随所选企业） -->
  <SearchForm v-if="!isPlatform || scopeCompanyId" ref="searchRef" :company-id="scopeCompanyId" class="mb-16"
    @search="handleSearch" @reset="handleReset" />
  <a-button type="primary" @click="handleCreate" class="mb-12">
    <template #icon>
      <PlusOutlined />
    </template>创建分润
  </a-button>
  <!-- 数据表格 -->
  <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
    :expandable="{ rowExpandable: record => true }" :scroll="{ x: 1600 }" :pagination="tablePagination"
    @change="handleTableChange">
    <template #expandedRowRender="{ record }">
      <ChildBatchExpand :batch-id="record.id" @open-device="openDeviceDrawer" />
    </template>
    <template #bodyCell="{ column, record }">
      <!-- 分润批次 -->
      <template v-if="column.key === 'serialNumber'">
        <div class="flex items-center gap-4">
          <span>{{ record.serialNumber || '—' }}</span>
          <CopyOutlined v-if="record.serialNumber" class="cursor-pointer color-#409eff"
            @click="copyText(record.serialNumber)" />
        </div>
      </template>
      <!-- 分润应用 -->
      <template v-else-if="column.key === 'app'">
        <a-button v-if="getAppCount(record.app)" type="link" size="small" @click="openAppDialog(record)">
          <template #icon>
            <AppstoreOutlined class="mr-4" />
          </template>{{ getAppCount(record.app) }} 个端
        </a-button>
        <span v-else>—</span>
      </template>
      <!-- 分润上级（平台账号：App企业/分出方） -->
      <template v-else-if="column.key === 'fromCompany'">
        <div>
          <div class="font-600">{{ record.fromCompanyName || '—' }}</div>
          <div class="text-12 color-#999">{{ record.fromCompanyId || '' }}</div>
        </div>
      </template>
      <!-- 设备企业 -->
      <template v-else-if="column.key === 'deviceCompany'">
        <div>
          <a-tag :color="deviceSourceTag(record.deviceSource)" class="mb-4">
            {{ deviceSourceLabel(record.deviceSource) }}
          </a-tag>
        </div>
        <div class="font-600">{{ record.deviceSource == 1 ? record.fromCompanyName : record.cooperationCompanyName ||
          '—' }}</div>
        <div class="text-12 color-#999">{{ record.deviceSource == 1 ? record.fromCompanyId : record.cooperationCompanyId
          || '' }}</div>
      </template>
      <!-- 产品信息 -->
      <template v-else-if="column.key === 'product'">
        <div class="font-600">{{ record.productName || '—' }}</div>
        <div class="text-12 color-#999">{{ record.productId || '' }}</div>
      </template>
      <!-- 分润设备范围 -->
      <template v-else-if="column.key === 'deviceScope'">
        <a-tag :color="deviceScopeTag(record.deviceScope)" class="mb-4">
          {{ deviceScopeLabel(record.deviceScope) }}
        </a-tag>
        <template v-if="record.deviceScope == 1">
          <div class="font-600">{{ record.produceOrderName }}</div>
          <div class="text-12 color-#999">{{ record.produceOrderId || '' }}</div>
        </template>
      </template>
      <!-- 分润设备数 -->
      <template v-else-if="column.key === 'deviceCount'">
        <a-button v-if="record.deviceCount" type="link" size="small" @click="openDeviceDrawer(record)">
          <template #icon>
            <SettingOutlined />
          </template>{{ record.deviceCount }}台
        </a-button>
        <span v-else>—</span>
      </template>
      <!-- 分润企业 -->
      <template v-else-if="column.key === 'toCompany'">
        <div v-if="record.directToCompanyCount != null">
          直接分润：{{ record.directToCompanyCount }} 个企业
        </div>
        <div v-if="record.deviceToCompanyCount != null">
          分销分润：{{ record.deviceToCompanyCount }} 个企业
        </div>
        <span v-if="record.directToCompanyCount == null && record.deviceToCompanyCount == null">—</span>
      </template>
      <!-- 最后操作 -->
      <template v-else-if="column.key === 'updatedAt'">
        {{ formatTime(record.updatedAt) }}
      </template>
      <!-- 操作 -->
      <template v-else-if="column.key === 'action'">
        <a-button type="link" size="small" class="mr-12" @click="openManageDrawer(record)">
          <template #icon>
            <SettingOutlined class="mr-4" />
          </template>管理分润
        </a-button>
        <a-button type="link" size="small" danger @click="handleDelete(record)"><template #icon>
            <DeleteOutlined />
          </template>删除分润</a-button>
      </template>
    </template>
  </a-table>

  <!-- 创建分润抽屉 -->
  <CreateShareDrawer v-model="createDrawerVisible" :app-company-id="scopeCompanyId" :app-company-name="appCompanyName"
    @success="getList" @continue-share="handleContinueShare" />

  <!-- 管理分润抽屉（列表页入口，不改） -->
  <ManageShareDrawer v-model="manageDrawerVisible" :row="manageDrawerRow"
    :company-id="manageDrawerRow?.fromCompanyId || ''"
    :company-name="manageDrawerRow?.fromCompanyName || ''" @refresh="getList" />

  <!-- 继续分润抽屉（创建后入口，本次改造） -->
  <ContinueShareDrawer v-model="continueDrawerVisible" :row="continueDrawerRow" :company-id="scopeCompanyId"
    :device-source="continueDrawerContext.deviceSource" :device-scope="continueDrawerContext.deviceScope"
    @refresh="getList" />

  <!-- 分润应用弹窗 -->
  <ShareAppDialog v-model="appDialogVisible" :app-list="appDialogList" :loading="appDialogLoading" />

  <!-- 设备列表抽屉 -->
  <DeviceListDrawer v-model="deviceDrawerVisible" :row="deviceDrawerRow" />
</template>
