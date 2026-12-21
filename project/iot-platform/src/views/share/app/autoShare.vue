<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import productSelect from './components/productSelect.vue'
import companyDoubleCascader from '@/components/searchSelect/companyDoubleCascader.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import CreateShareDrawer from './autoComponent/CreateShareDrawer.vue'
import ShareAppDialog from './components/ShareAppDialog.vue'
import EnterpriseAutoShare from './enterpriseAutoShare.vue'
import { getAutoShareList, deleteAutoShare, updateAutoShareStatus } from '@/api/share/autoShare.js'
import { getAppInfoByAppIds } from '@/api/share/app.js'
import { useAppStore } from '@/stores/app.js'
import { SearchOutlined, ReloadOutlined, PlusOutlined, AppstoreOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'

const { message, modal } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 平台企业作用域（页面统一持有，与 App分润 / 企业分润配置共享） ──
const scopeCompanyId = defineModel('scopeCompanyId', { type: String, default: '' })
const props = defineProps({
  appCompanyName: { type: String, default: '' },
})
const emit = defineEmits(['companyLoaded'])

function handleCompanyLoaded(list) {
  if (Array.isArray(list)) emit('companyLoaded', list)
}

function ensureCompanySelected() {
  if (isPlatform.value && !scopeCompanyId.value) {
    message.warning('请先选择 App 企业')
    return false
  }
  return true
}

watch(scopeCompanyId, () => {
  // 切换企业后清空上一家企业的查询条件
  searchForm.value = {
    productId: '',
    shareType: '',
    toCompanyId: '',
    toCompanyType: null,
  }
  page.value = 1
  getList()
})

// ── 子Tab ──
const activeSubTab = ref('product')
const tabItems = [
  { key: 'product', label: '产品分润配置' },
  { key: 'enterprise', label: '企业分润配置' },
]

// ── 搜索 ──
const searchForm = ref({
  productId: '',
  shareType: '',
  toCompanyId: '',
  toCompanyType: null,
})

const shareMethodOptions = [
  { label: '直接分润', value: 1 },
  { label: '分销分润', value: 2 },
]

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  searchForm.value = {
    productId: '',
    shareType: '',
    toCompanyId: '',
    toCompanyType: null,
  }
  page.value = 1
  getList()
}

async function getList() {
  // 平台账号：必须按顶部所选 App 企业查看；未选企业时展示空列表
  if (isPlatform.value && !scopeCompanyId.value) {
    tableData.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value, type: 1 }
    // 平台账号：按所选 App 企业（发起企业）过滤，等同于该企业账号入参
    if (isPlatform.value) params.fromCompanyId = scopeCompanyId.value
    if (searchForm.value.productId) params.productId = searchForm.value.productId
    if (searchForm.value.shareType) params.shareType = searchForm.value.shareType
    if (searchForm.value.toCompanyId) params.toCompanyId = searchForm.value.toCompanyId
    const res = await getAutoShareList(params)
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

// ── 创建/编辑抽屉 ──
const drawerVisible = ref(false)
const drawerEditData = ref(null)

function handleCreate() {
  if (!ensureCompanySelected()) return
  drawerEditData.value = null
  drawerVisible.value = true
}

function handleEdit(row) {
  if (!ensureCompanySelected()) return
  drawerEditData.value = {
    id: row.id,
    fromCompanyId: row.fromCompanyId,
    fromCompanyName: row.fromCompanyName,
  }
  drawerVisible.value = true
}

function handleDrawerSuccess() {
  getList()
}

// ── 删除（接口: DELETE /profitShare/autoConfig/{id}，path参数 id: integer） ──
function handleDelete(row) {
  if (!ensureCompanySelected()) return
  modal.confirm({
    title: '删除确认',
    content: `确定删除「${row.productName || '该产品'}」的自动分润配置吗？删除后该产品下新产生的 License 将不会自动配置分润。`,
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await deleteAutoShare(Number(row.id))
        if (res.code === 0) {
          message.success('已删除')
          getList()
        }
      } catch { /* ignore */ }
    },
  })
}

// ── 状态切换（接口: PUT /profitShare/autoConfig/status，body: { id: integer, status: 1启用|2停用 }） ──
function handleToggleStatus(row) {
  if (!ensureCompanySelected()) return
  const newStatus = row.status === 1 ? 2 : 1
  const isClosing = newStatus === 2
  const title = isClosing ? '关闭自动分润' : '开启自动分润'
  const productName = row.productName || '该产品'
  const content = isClosing
    ? `你正在对「${productName}」关闭自动分润配置，关闭后该产品下新产生的License将不会自动配置分润，你确定要关闭吗？`
    : `你正在对「${productName}」开启自动分润配置，开启后该产品下新产生的License将自动配置分润，你确定要开启吗？`

  modal.confirm({
    title,
    content,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await updateAutoShareStatus({ id: Number(row.id), status: newStatus })
        if (res.code === 0) {
          message.success(isClosing ? '已停用' : '已启用')
          row.status = newStatus
        }
      } catch { /* ignore */ }
    },
  })
}

// 分润应用数量（从 raw app JSON 字符串解析）
function getAppCount(app) {
  if (!app) return 0
  try {
    const ids = JSON.parse(app)
    return Array.isArray(ids) ? ids.length : 0
  } catch {
    return 0
  }
}

// 分润应用弹窗（点击时懒加载）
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

// 设备来源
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

// 企业类型标签颜色（合作企业 / 下级企业）
function companyTypeTag(companyType) {
  return companyType === 1 ? 'warning' : 'blue'
}

// ── 表格列 ──
// 平台账号额外展示「发起企业」（App 企业），即当前所选企业
const columns = computed(() => {
  const list = [
    { key: 'app', title: '分润应用', width: 100, align: 'center' },
    { key: 'deviceCompany', title: '设备企业', width: 180 },
    { key: 'product', title: '产品信息', width: 160 },
    { key: 'directShare', title: '自动直接分润', width: 200 },
    { key: 'deviceShare', title: '自动分销分润', width: 160 },
    { key: 'status', title: '状态', width: 80, align: 'center' },
    { key: 'action', title: '操作', width: 190, fixed: 'right' },
  ]
  if (isPlatform.value) {
    list.unshift({ key: 'fromCompany', title: '发起企业', width: 200 })
  }
  return list
})

getList()
</script>

<template>
  <div>
    <a-tabs v-model:active-key="activeSubTab" :items="tabItems">
      <template #contentRender="{ item }">
        <template v-if="item.key === 'product'">
          <!-- 说明提示 -->
          <a-alert type="info" show-icon :closable="false" class="mb-16"
            title="为减少您的操作频率，您可对任意产品在您的App产生增值服务订单设置分润比例，当已配置的产品生成License，分润比例自动生效。" />

          <!-- 平台账号：企业作用域（查询条件上方） -->
          <div v-if="isPlatform" class="mb-16">
            <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="appAutoProduct" type="profit"
              :auto-default="false" placeholder="请选择企业查看产品分润配置" @loaded="handleCompanyLoaded" />
          </div>

          <!-- 搜索表单（平台账号必须先选择企业，查询条件跟随所选企业） -->
          <a-form v-if="!isPlatform || scopeCompanyId" :model="searchForm" layout="inline" class="mb-16"
            @submit.prevent>
            <a-form-item>
              <productSelect v-model="searchForm.productId" type="1" :company-id="scopeCompanyId"
                :product-type-list="[
                { value: '1', label: '产品名称' },
                { value: '2', label: '产品Id' },
              ]" />
            </a-form-item>
            <a-form-item>
              <a-select v-model:value="searchForm.shareType" placeholder="分成类型" allow-clear style="width: 140px"
                :options="shareMethodOptions" />
            </a-form-item>
            <a-form-item>
              <companyDoubleCascader type1-label="分润下级" type2-label="企业ID" type="1" v-model="searchForm.toCompanyId"
                v-model:company-type="searchForm.toCompanyType" :company-id="scopeCompanyId"
                placeholder="请选择分润下级" />
            </a-form-item>
            <a-form-item>
              <a-space size="small">
                <a-button type="primary" @click="handleSearch">
                  <template #icon><SearchOutlined /></template>查询
                </a-button>
                <a-button @click="handleReset">
                  <template #icon><ReloadOutlined /></template>重置
                </a-button>
              </a-space>
            </a-form-item>
            <a-form-item class="ml-auto">
              <a-button type="primary" @click="handleCreate">
                <template #icon><PlusOutlined /></template>添加自动配置
              </a-button>
            </a-form-item>
          </a-form>

          <!-- 数据表格 -->
          <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
            style="width: 100%"
            :scroll="{ x: 1100 }"
            :pagination="tablePagination"
            @change="handleTableChange">
            <template #bodyCell="{ column, record }">
              <!-- 发起企业（App 企业） -->
              <template v-if="column.key === 'fromCompany'">
                <div class="font-600">{{ record.fromCompanyName || '—' }}</div>
                <div class="text-12 color-#999">{{ record.fromCompanyId || '' }}</div>
              </template>
              <!-- 分润应用 -->
              <template v-else-if="column.key === 'app'">
                <a-button v-if="getAppCount(record.app)" type="link" size="small" @click="openAppDialog(record)">
                  <template #icon><AppstoreOutlined class="mr-4" /></template>{{ getAppCount(record.app) }} 个端
                </a-button>
                <span v-else>—</span>
              </template>
              <!-- 设备企业 -->
              <template v-else-if="column.key === 'deviceCompany'">
                <div>
                  <a-tag :color="deviceSourceTag(record.deviceSource)" class="mb-4">
                    {{ deviceSourceLabel(record.deviceSource) }}
                  </a-tag>
                </div>
                <div class="font-600">{{ record.deviceSource === 1 ? record.fromCompanyName : record.cooperationCompanyName || '—' }}</div>
                <div class="text-12 color-#999">{{ record.deviceSource === 1 ? record.fromCompanyId : record.cooperationCompanyId || '' }}</div>
              </template>
              <!-- 产品信息 -->
              <template v-else-if="column.key === 'product'">
                <div class="font-600">{{ record.productName || '—' }}</div>
                <div class="text-12 color-#999">{{ record.productId || '' }}</div>
              </template>
              <!-- 自动直接分润 -->
              <template v-else-if="column.key === 'directShare'">
                <template v-if="record.directShareConfig?.length">
                  <div v-for="(item, idx) in record.directShareConfig" :key="idx" :class="{ 'mt-8': idx > 0 }">
                    <a-tag :color="companyTypeTag(item.companyType)" class="mr-4">
                      {{ item.companyType === 1 ? '合作企业' : '下级企业' }}
                    </a-tag>
                    <span class="color-#409eff">{{ item.shareRate }}%</span>
                    <div class="text-14 mt-2">{{ item.companyName }}</div>
                    <div class="text-12 color-#999 mt-2">{{ item.companyId }}</div>
                  </div>
                </template>
                <span v-else>—</span>
              </template>
              <!-- 自动分销分润 -->
              <template v-else-if="column.key === 'deviceShare'">
                <template v-if="record.deviceShareConfig?.companyId">
                  <a-tag :color="companyTypeTag(record.deviceShareConfig.companyType)" class="mr-4">
                    {{ record.deviceShareConfig.companyType === 1 ? '合作企业' : '下级企业' }}
                  </a-tag>
                  <span class="color-#409eff">{{ record.deviceShareConfig.shareRate }}%</span>
                  <div class="text-14 mt-2">{{ record.deviceShareConfig?.companyName }}</div>
                  <div class="text-12 color-#999 mt-2">{{ record.deviceShareConfig.companyId }}</div>
                </template>
                <span v-else>—</span>
              </template>
              <!-- 状态 -->
              <template v-else-if="column.key === 'status'">
                <a-switch :checked="record.status === 1" @change="handleToggleStatus(record)" />
              </template>
              <!-- 操作 -->
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" class="mr-12" @click="handleEdit(record)">
                  <template #icon><EditOutlined class="mr-4" /></template>编辑
                </a-button>
                <a-button type="link" size="small" danger @click="handleDelete(record)">
                  <template #icon><DeleteOutlined class="mr-4" /></template>删除
                </a-button>
              </template>
            </template>
          </a-table>

          <!-- 创建/编辑自动分润抽屉 -->
          <CreateShareDrawer v-model="drawerVisible" :edit-data="drawerEditData" :app-company-id="scopeCompanyId"
            :app-company-name="appCompanyName" @success="handleDrawerSuccess" />

          <!-- 分润应用弹窗 -->
          <ShareAppDialog v-model="appDialogVisible" :app-list="appDialogList" :loading="appDialogLoading" />
        </template>

        <template v-else-if="item.key === 'enterprise'">
          <EnterpriseAutoShare v-model:scope-company-id="scopeCompanyId" :app-company-name="appCompanyName"
            @company-loaded="handleCompanyLoaded" />
        </template>
      </template>
    </a-tabs>
  </div>
</template>
