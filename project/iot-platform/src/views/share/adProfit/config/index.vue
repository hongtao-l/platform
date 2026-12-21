<script setup>
import { DeleteOutlined, EditOutlined, PauseOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { App } from 'antdv-next'
import { getConfigList, getConfigDetail, deleteConfig, toggleConfigStatus } from '@/api/share/adProfit.js'
import { getRelatedCompanies } from '@/api/company/cooperation.js'
import { getAllAppWithPlatforms } from '@/api/app'
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'
import { fmtUnix } from '@/utils/index.js'
import ConfigFormDrawer from './components/ConfigFormDrawer.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 平台企业作用域 ──
const scopeCompanyId = ref('')
// 企业下拉数据（含企业名称），用于「归属企业」列与抽屉展示
const scopeCompanies = ref([])
const scopeCompanyName = computed(() => {
  const item = scopeCompanies.value.find(i => i.companyId === scopeCompanyId.value)
  return item?.companyName || ''
})
watch(scopeCompanyId, () => {
  page.value = 1
  // 切换企业：所有查询条件置空
  filter.toCompanyId = ''
  filter.identifier = ''
  filter.status = null
  fetchList()
  fetchCompanyOptions()
  fetchAppOptions()
})

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const filter = reactive({
  toCompanyId: '',
  identifier: '',
  status: null,
})

const drawerVisible = ref(false)
const editData = ref(null)

const statusOptions = [
  { label: '全部', value: null },
  { label: '生效中', value: 1 },
  { label: '已停用', value: 2 },
]

const configModeMap = { 1: '手动配置', 2: '自动配置' }

const companyOptions = ref([])
const companyLoading = ref(false)
const appOptions = ref([])
const appLoading = ref(false)

async function fetchCompanyOptions() {
  if (isPlatform.value && !scopeCompanyId.value) {
    companyOptions.value = []
    return
  }
  companyLoading.value = true
  try {
    const res = await getRelatedCompanies(isPlatform.value ? scopeCompanyId.value : undefined)
    if (res.code === 0) {
      const list = res.data?.partnerCompanies || []
      companyOptions.value = list.map(item => ({
        label: `${item.companyName} (${item.companyId})`,
        value: item.companyId,
      }))
    }
  } catch { /* ignore */ }
  finally { companyLoading.value = false }
}

async function fetchAppOptions() {
  if (isPlatform.value && !scopeCompanyId.value) {
    appOptions.value = []
    return
  }
  appLoading.value = true
  try {
    // 平台账号：按所选企业取应用；企业账号不传则回退登录企业
    const res = await getAllAppWithPlatforms(isPlatform.value ? scopeCompanyId.value : undefined)
    if (res.code === 0 && Array.isArray(res.data)) {
      const options = []
      res.data.forEach(app => {
        const platforms = app.platforms || []
        platforms.forEach(p => {
          options.push({
            label: `${app.appName} - ${platformTypeKV[p.platformType] || '未知'} · ${Ragionkv[p.region] || ''}`,
            value: p.identifier ?? p.id,
          })
        })
      })
      appOptions.value = options
    }
  } catch { /* ignore */ }
  finally { appLoading.value = false }
}

async function fetchList() {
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
    if (filter.toCompanyId) params.toCompanyId = filter.toCompanyId
    if (filter.identifier) params.identifier = filter.identifier
    if (filter.status) params.status = filter.status
    const res = await getConfigList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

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
  fetchList()
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  filter.toCompanyId = ''
  filter.identifier = ''
  filter.status = null
  page.value = 1
  fetchList()
}

function openCreate() {
  if (isPlatform.value && !scopeCompanyId.value) {
    message.warning('请先选择 App 企业')
    return
  }
  editData.value = null
  drawerVisible.value = true
}

async function openEdit(row) {
  try {
    const res = await getConfigDetail(row.id)
    if (res.code === 0) {
      editData.value = res.data
      drawerVisible.value = true
    }
  } catch { /* 忽略 */ }
}

function handleToggle(row) {
  const newStatus = row.status === 1 ? 2 : 1
  const isDisable = newStatus === 2
  const actionText = isDisable ? '停用' : '启用'
  modal.confirm({
    title: `${actionText}分润规则`,
    content: isDisable
      ? '停用后该规则将不再参与后续分润计算，已生成的账单不受影响。确认停用？'
      : '启用后该规则将在下一结算周期重新参与分润计算。确认启用？',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      await toggleConfigStatus({ id: row.id, status: newStatus })
      message.success(`规则已${actionText}`)
      fetchList()
    },
  })
}

function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: '删除后不可恢复，确认删除？',
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      await deleteConfig(row.id)
      message.success('规则已删除')
      fetchList()
    },
  })
}

function onDrawerClose(refresh) {
  drawerVisible.value = false
  if (refresh) fetchList()
}

onMounted(() => {
  fetchList()
  fetchCompanyOptions()
  fetchAppOptions()
})

const columns = computed(() => {
  const list = [
    { key: 'toCompany', title: '分润企业', width: 180 },
    { key: 'app', title: '分润app', width: 180 },
    { key: 'configMode', title: '配置模式', width: 100 },
    { key: 'shareRate', title: '分润比例', width: 180 },
    { key: 'status', title: '生效状态', width: 100 },
    { key: 'updatedAt', title: '操作时间', width: 170 },
    { key: 'action', title: '操作', width: 220, fixed: 'right' },
  ]
  // 平台账号：展示归属企业（顶部所选 App 企业 / 分出方）
  if (isPlatform.value) {
    list.unshift({ key: 'fromCompany', title: '归属企业', width: 180 })
  }
  return list
})
</script>

<template>
  <div class="ad-profit-config">
    <div class="page-header">
      <h3>分润配置</h3>
    </div>

    <!-- 平台账号：企业作用域 -->
    <div v-if="isPlatform" class="mb-16">
      <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="adConfig" type="profit"
        placeholder="请选择企业查看广告分润配置" @loaded="scopeCompanies = $event" />
    </div>

    <a-card class="search-card" variant="borderless">
      <a-form :model="filter" layout="inline" @submit.prevent>
        <a-form-item>
          <a-select v-model:value="filter.toCompanyId" show-search allow-clear :loading="companyLoading"
            :option-filter-prop="['label', 'value']" placeholder="请选择分润企业" style="width: 240px"
            :options="companyOptions" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="filter.identifier" show-search allow-clear :loading="appLoading"
            :option-filter-prop="['label', 'value']" placeholder="请选择分润App" style="width: 240px"
            :options="appOptions" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="filter.status" allow-clear placeholder="请选择状态" style="width: 140px"
            :options="statusOptions" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card variant="borderless">
      <div class="toolbar">
        <a-button v-hasPermi="'share:adProfit:config:add'" type="primary" :disabled="isPlatform && !scopeCompanyId" @click="openCreate"><template #icon><PlusOutlined /></template>创建规则</a-button>
      </div>
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" :scroll="{ x: isPlatform ? 1310 : 1130 }" @change="handlePageChange">
        <template #bodyCell="{ column, record }">
          <!-- 归属企业（平台账号：顶部所选 App 企业） -->
          <template v-if="column.key === 'fromCompany'">
            <div>{{ record.fromCompanyName || record.fromCompanyId || scopeCompanyName || '—' }}</div>
            <div class="text-gray">{{ record.fromCompanyId || scopeCompanyId }}</div>
          </template>
          <!-- 分润企业 -->
          <template v-else-if="column.key === 'toCompany'">
            <div>{{ record.toCompanyName || record.toCompanyId }}</div>
            <div class="text-gray">{{ record.toCompanyId }}</div>
          </template>
          <!-- 分润app -->
          <template v-else-if="column.key === 'app'">
            <template v-if="record.configMode === 2">
              <a-tag class="app-tag">全部App</a-tag>
            </template>
            <template v-else-if="record.app && record.app.length">
              <a-tag v-for="(name, i) in record.app" :key="i" class="app-tag">{{ name }}</a-tag>
            </template>
            <span v-else>-</span>
          </template>
          <!-- 配置模式 -->
          <template v-else-if="column.key === 'configMode'">
            <a-tag>{{ configModeMap[record.configMode] || '-' }}</a-tag>
          </template>
          <!-- 分润比例 -->
          <template v-else-if="column.key === 'shareRate'">
            <span>{{ record.shareRate }}%</span>
            <a-tag v-for="(item, i) in record.countryRates" :key="i" class="country-rate-tag">{{ item.countryName ||
              item.country }} {{
                item.rate }}%</a-tag>
          </template>
          <!-- 生效状态 -->
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.status === 1 ? 'success' : 'default'">
              {{ record.status === 1 ? '生效中' : '已停用' }}
            </a-tag>
          </template>
          <!-- 操作时间 -->
          <template v-else-if="column.key === 'updatedAt'">
            {{ fmtUnix(record.updatedAt) }}
          </template>
          <!-- 操作 -->
          <template v-else-if="column.key === 'action'">
            <a-space size="small">
              <a-button v-hasPermi="'share:adProfit:config:edit'" type="link" size="small" @click="openEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button type="link" size="small" :danger="record.status === 1"
                @click="handleToggle(record)">
                <template #icon><PauseOutlined /></template>{{ record.status === 1 ? '停用' : '启用' }}
              </a-button>
              <a-button v-hasPermi="'share:adProfit:config:delete'" type="link" size="small" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <ConfigFormDrawer :visible="drawerVisible" :edit-data="editData"
      :company-id="isPlatform ? scopeCompanyId : ''" :company-name="isPlatform ? scopeCompanyName : ''"
      @close="onDrawerClose" />
  </div>
</template>

<style scoped>
.ad-profit-config {
  padding: 16px;
}

.page-header {
  margin-bottom: 16px;
}

.search-card {
  margin-bottom: 16px;
}

.toolbar {
  margin-bottom: 16px;
}

.text-gray {
  color: #999;
  font-size: 12px;
}

.country-rate-tag {
  display: inline-block;
  margin-left: 4px;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 2px;
  background-color: #fff7e6;
  color: #d46b08;
}

.app-tag {
  display: inline-block;
  margin-bottom: 2px;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 2px;
  background-color: #e6f4ff;
  color: #1677ff;
}
</style>
