<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import companyDoubleCascader from '@/components/searchSelect/companyDoubleCascader.vue'
import FromProductSelect from './components/FromProductSelect2.vue'
import FromCompanySelect from './components/FromCompanySelect.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { useAppStore } from '@/stores/app.js'
import { getShareAgainList } from '@/api/share/again.js'
import { deleteShareApp, getAppInfoByAppIds } from '@/api/share/app.js'
import AgainChildExpand from './components/AgainChildExpand.vue'
import DeviceListDrawer from '@/views/share/app/components/DeviceListDrawer.vue'
import ShareAppDialog from '@/views/share/app/components/ShareAppDialog.vue'
import ManageShareDrawer from '@/views/share/app/components/ManageShareDrawer.vue'
import { CopyOutlined, QuestionCircleOutlined, SearchOutlined, ReloadOutlined, AppstoreOutlined, SettingOutlined, DeleteOutlined } from '@antdv-next/icons'
const { message, modal } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 平台企业作用域 ──
const scopeCompanyId = ref('')
const scopeCompanies = ref([])
const scopeCompanyName = computed(() => {
  const item = scopeCompanies.value.find(i => i.companyId === scopeCompanyId.value)
  return item?.companyName || ''
})
function handleCompaniesLoaded(list) {
  scopeCompanies.value = list || []
}
watch(scopeCompanyId, () => {
  // 切换企业后清空上一家企业的筛选条件与展开行，避免残留条件导致空列表
  queryForm.value.fromCompanyId = ''
  queryForm.value.productId = ''
  queryForm.value.toCompanyId = ''
  queryForm.value.toCompanyType = null
  expandedRowKeys.value = []
  page.value = 1
  getList()
})

// ── 搜索 ──
const queryForm = ref({
  fromCompanyId: '',
  productId: '',
  license: '',
  toCompanyId: '',
  toCompanyType: null,
})

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// ── 表格分页 ──
function handlePageChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  getList()
}

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  queryForm.value = { fromCompanyId: '', productId: '', license: '', toCompanyId: '', toCompanyType: null }
  page.value = 1
  getList()
}

async function getList() {
  // 平台账号未选择企业时页面为空，不请求后端
  if (isPlatform.value && !scopeCompanyId.value) {
    tableData.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (isPlatform.value) params.companyId = scopeCompanyId.value
    if (queryForm.value.fromCompanyId) params.fromCompanyId = queryForm.value.fromCompanyId
    if (queryForm.value.productId) params.productId = queryForm.value.productId
    if (queryForm.value.license) params.license = queryForm.value.license
    if (queryForm.value.toCompanyId) params.toCompanyId = queryForm.value.toCompanyId
    const res = await getShareAgainList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

// ── 复制 ──
const { copy } = useClipboard({ legacy: true })
function copyText(text) {
  copy(text).then(() => message.success('已复制'))
}

// ── 分润应用弹窗 ──
const appDialogVisible = ref(false)
const appDialogList = ref([])
const appDialogLoading = ref(false)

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

// ── 再分润抽屉 ──
const manageDrawerVisible = ref(false)
const manageDrawerRow = ref(null)

function openManageDrawer(row) {
  manageDrawerRow.value = row
  manageDrawerVisible.value = true
}

// ── 删除再分润 ──
function handleDelete(row) {
  modal.confirm({
    title: '风险提示',
    content: '你正在操作删除再分润配置，一旦删除此分润配置下的所有的子级分润配置都将被删除，删除将不可恢复！',
    okText: '确认删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        const res = await deleteShareApp(row.id)
        if (res.code === 0) { message.success('已删除'); getList() }
      } catch { /* handled by request interceptor */ }
    },
  })
}

// ── 标签 ──
// shareType: 1=直接分润, 2=设备分成（分销分润）
function shareTypeLabel(type) {
  if (type === 1) return '直接分润'
  if (type === 2) return '分销分润'
  return '—'
}
function shareTypeColor(type) {
  if (type === 1) return 'success'
  if (type === 2) return 'blue'
  return 'default'
}
function appCount(row) {
  if (!row.app) return 0
  try {
    const ids = JSON.parse(row.app)
    return Array.isArray(ids) ? ids.length : 0
  } catch {
    return 0
  }
}

const columns = computed(() => {
  const cols = [
    { key: 'serialNumber', title: '分润批次', width: 180 },
    { key: 'fromCompany', title: '分润上级', width: 180 },
  ]
  // 平台账号：在「分润上级」右侧展示获利企业（即顶部所选企业）
  if (isPlatform.value) {
    cols.push({ key: 'gainCompany', title: '获利企业', width: 180 })
  }
  cols.push(
    { key: 'product', title: '产品信息', width: 160 },
    { key: 'app', title: '分润应用', width: 100, align: 'center' },
    { key: 'rates', title: '分得比例', width: 160 },
    { key: 'deviceCount', title: '分润设备数', width: 100, align: 'center' },
    { key: 'shareType', title: '上级分润方式', width: 110, align: 'center' },
    { key: 'action', title: '操作', width: 200, fixed: 'right' },
  )
  return cols
})

// 展开行控制
const expandedRowKeys = ref([])

getList()
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-alert type="info" show-icon :closable="false" class="mb-16"
        title="分销分润：你可对分润上级对你的分润向下再分配。直接分润：为上级对你的分润，仅你自己获得收益，不支持将其再对下分配。" />

      <!-- 搜索 -->
      <!-- 平台账号：企业作用域 -->
      <div v-if="isPlatform" class="mb-16">
        <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="again" type="profit"
          placeholder="请选择企业查看分润再分配" @loaded="handleCompaniesLoaded" />
      </div>

      <a-form v-if="!isPlatform || scopeCompanyId" :model="queryForm" layout="inline" class="mb-16"
        @submit.prevent>
        <a-form-item>
          <FromCompanySelect v-model="queryForm.fromCompanyId" :company-id="scopeCompanyId" />
        </a-form-item>
        <a-form-item>
          <FromProductSelect v-model="queryForm.productId" :company-id="scopeCompanyId" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="queryForm.license" placeholder="License" allow-clear style="width: 160px" />
        </a-form-item>
        <a-form-item>
          <companyDoubleCascader v-model="queryForm.toCompanyId" v-model:company-type="queryForm.toCompanyType"
            placeholder="请选择分润下级" type1-label="分润下级" type2-label="企业Id" :company-id="scopeCompanyId" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button class="ml-8" @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </a-form-item>
      </a-form>

      <!-- 主表格 -->
      <a-table v-model:expandedRowKeys="expandedRowKeys" :data-source="tableData" :columns="columns"
        :loading="loading" bordered row-key="id" :pagination="tablePagination"
        :scroll="{ x: isPlatform ? 1480 : 1300 }" @change="handlePageChange">
        <template #expandedRowRender="{ record }">
          <AgainChildExpand :batch-id="record.id" @open-device="openDeviceDrawer" />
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
          <!-- 分润上级 -->
          <template v-else-if="column.key === 'fromCompany'">
            <div class="font-600">{{ record.fromCompanyName || '—' }}</div>
            <div class="text-12 color-#999">{{ record.fromCompanyId || '' }}</div>
          </template>
          <!-- 获利企业（平台账号：顶部所选企业） -->
          <template v-else-if="column.key === 'gainCompany'">
            <div class="font-600">{{ record.toCompanyName || scopeCompanyName || '—' }}</div>
            <div class="text-12 color-#999">{{ record.toCompanyId || scopeCompanyId || '' }}</div>
          </template>
          <!-- 产品信息 -->
          <template v-else-if="column.key === 'product'">
            <div class="font-600">{{ record.productName || '—' }}</div>
            <div class="text-12 color-#999">{{ record.productId || '' }}</div>
          </template>
          <!-- 分润应用 -->
          <template v-else-if="column.key === 'app'">
            <a-button v-if="record.app" type="link" size="small" @click="openAppDialog(record)">
              <AppstoreOutlined class="mr-4" />{{ appCount(record) }} 个
            </a-button>
            <span v-else>—</span>
          </template>
          <!-- 分得比例 -->
          <template v-else-if="column.key === 'rates'">
            <!-- 仅默认比例 -->
            <template v-if="!record.serviceRates?.length">
              <div class="font-600 color-#409eff">默认 {{ record.shareRate != null ? `${record.shareRate}%` : '—' }}</div>
            </template>
            <!-- 默认 + ≤2 分类 -->
            <template v-else-if="record.serviceRates.length <= 2">
              <div class="font-600 color-#409eff">默认 {{ record.shareRate != null ? `${record.shareRate}%` : '—' }}</div>
              <div v-for="sr in record.serviceRates" :key="sr.catId" class="text-12 color-#999">
                {{ sr.catName }} {{ sr.rate != null ? `${sr.rate}%` : `${record.shareRate}%` }}
              </div>
            </template>
            <!-- 默认 + >2 分类 -->
            <template v-else>
              <div class="font-600 color-#409eff">默认 {{ record.shareRate != null ? `${record.shareRate}%` : '—' }}</div>
              <div class="text-12 color-#999 flex items-center">
                {{ record.serviceRates.length }} 个分类已单独配置
                <a-tooltip placement="top">
                  <template #title>
                    <div v-for="sr in record.serviceRates" :key="sr.catId" style="line-height: 1.6">
                      {{ sr.catName }}: {{ sr.rate != null ? `${sr.rate}%` : `${record.shareRate}%` }}
                    </div>
                  </template>
                  <QuestionCircleOutlined class="cursor-pointer ml-2" />
                </a-tooltip>
              </div>
            </template>
          </template>
          <!-- 分润设备数 -->
          <template v-else-if="column.key === 'deviceCount'">
            <a-button v-if="record.deviceCount" type="link" size="small" @click="openDeviceDrawer(record)">
              <template #icon><SettingOutlined /></template>{{ record.deviceCount }} 台
            </a-button>
            <span v-else>—</span>
          </template>
          <!-- 上级分润方式 -->
          <template v-else-if="column.key === 'shareType'">
            <a-tag :color="shareTypeColor(record.shareType)">
              {{ shareTypeLabel(record.shareType) }}
            </a-tag>
          </template>
          <!-- 操作 -->
          <template v-else-if="column.key === 'action'">
            <!-- 直接分润：不支持再分配 -->
            <template v-if="record.shareType === 1">
              <span class="color-#999">—</span>
            </template>
            <!-- 分销分润：可再分润 -->
            <template v-else>
              <a-button type="link" size="small" class="mr-12" @click="openManageDrawer(record)">
                <SettingOutlined class="mr-4" />再分润
              </a-button>
              <a-button v-hasPermi="'share:profit:again:delete'" v-if="record.directToCompanyCount || record.deviceToCompanyCount" type="link" size="small"
                danger @click="handleDelete(record)">
                <template #icon><DeleteOutlined /></template>删除再分润
              </a-button>
            </template>
          </template>
        </template>
      </a-table>
    </a-card>

    <ManageShareDrawer :show-distribution-type="true" v-model="manageDrawerVisible" :row="manageDrawerRow"
      title-prefix="再分润" company-label="获利企业"
      :company-id="manageDrawerRow?.toCompanyId || ''"
      :company-name="manageDrawerRow?.toCompanyName || ''" @refresh="getList" />
    <ShareAppDialog v-model="appDialogVisible" :app-list="appDialogList" :loading="appDialogLoading" />
    <DeviceListDrawer v-model="deviceDrawerVisible" :row="deviceDrawerRow" />
  </hmContainer>
</template>
