<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { SettingOutlined, WarningFilled, SearchOutlined, ReloadOutlined, ProfileOutlined, InboxOutlined, HistoryOutlined, TeamOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getEndTimeStamp } from '@/utils/index.js'
import { useAppStore } from '@/stores/app.js'
import {
  getCrmCustomerList, archiveCrmCustomer, batchArchiveCrmCustomer,
  batchTransferCrmCustomer, restoreCrmCustomer, getCrmTagCategoryList, getCrmTagList,
  getCrmViewConfig, saveCrmViewConfig, getCrmCustomerStats, getCsSelectOptions
} from '@/api/customer/crm.js'
import hmContainer from '@/layouts/hmContainer.vue'
import ArchivedDrawer from './components/ArchivedDrawer.vue'
import BatchTransferDialog from './components/BatchTransferDialog.vue'
import ColumnConfigDialog from './components/ColumnConfigDialog.vue'
import TagGroup from './components/TagGroup.vue'

const { message, modal } = App.useApp()
const router = useRouter()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// 搜索条件
const searchForm = reactive({
  keyword: '', companyId: '', responsibleUserId: null, hasRisk: null, companyStatus: 2, lastLoginRange: []
})
// 最后登录时间快捷选项：起始固定 2000-01-01（与后端 COALESCE 口径配套，含从未登录企业），
// 结束取「今日 - N」，提交时再经 getEndTimeStamp 扩展到次日 0 点
const lastLoginPresets = [
  { label: '7天未登录', value: [dayjs('2000-01-01'), dayjs().subtract(7, 'day')] },
  { label: '1个月未登录', value: [dayjs('2000-01-01'), dayjs().subtract(1, 'month')] },
  { label: '三个月未登录', value: [dayjs('2000-01-01'), dayjs().subtract(3, 'month')] },
]
const searchTagMap = reactive({})
// 标签分类数据
const subAccounts = ref([])
const tagCategories = ref([])
const tagCascaderOptions = ref([])
const allTagsForSearch = ref([])
async function loadTagData() {
  tagCategories.value = (await getCrmTagCategoryList()).data?.list || []
  allTagsForSearch.value = (await getCrmTagList({})).data?.list || []
  tagCascaderOptions.value = tagCategories.value.map(c => ({
    id: c.id, name: c.name,
    children: allTagsForSearch.value.filter(t => t.categoryId === c.id).map(t => ({ id: t.id, name: t.name }))
  }))
}

// 列表
const loading = ref(false)
const tableData = ref([])
const page = ref(1), pageSize = ref(20), total = ref(0)
const selectedRows = ref([])
const selectedCompanyIds = computed(() => selectedRows.value.map(r => r.companyId))

// 列自定义（标签分类列动态生成 key: tag_cat_{id}）
const defaultColumns = computed(() => {
  const cols = { weight: true, companyName: true, aliasName: true, contactPerson: false, contactPhone: false, responsible: true, currentIssues: true, hasRisk: true, updatedAt: true, lastLoginTime: true }
  tagCategories.value.forEach(c => { cols['tag_cat_' + c.id] = true })
  return cols
})
const visibleColumns = ref({ ...defaultColumns.value })

// 弹窗
const archivedVisible = ref(false), archivedCount = ref(0)
const transferVisible = ref(false)
const columnVisible = ref(false)

async function getList() {
  loading.value = true
  try {
    const params = {
      page: page.value, pageSize: pageSize.value,
      keyword: (searchForm.keyword || '').trim() || undefined,
      companyId: (searchForm.companyId || '').trim() || undefined,
      responsibleUserId: searchForm.responsibleUserId, hasRisk: searchForm.hasRisk,
      companyStatus: searchForm.companyStatus,
      tagIds: Object.values(searchTagMap).flat().filter(Boolean).length > 0 ? Object.values(searchTagMap).flat().filter(Boolean) : undefined,
      orderBy: sortField.value || undefined, orderType: sortOrder.value || undefined
    }
    // 最后登录时间区间：起始秒 + 结束日次日 0 点（保证含结束当天）
    if (searchForm.lastLoginRange?.length === 2) {
      params.lastLoginTimeStart = parseInt(searchForm.lastLoginRange[0])
      params.lastLoginTimeEnd = getEndTimeStamp(searchForm.lastLoginRange[1])
    }
    const res = await getCrmCustomerList(params)
    tableData.value = res.data?.list || []
    total.value = res.data?.page?.totalCount || 0
  } finally { loading.value = false }
}

function handleSearch() { page.value = 1; getList() }
function handleReset() {
  searchForm.keyword = ''; searchForm.companyId = ''
  searchForm.responsibleUserId = null
  searchForm.hasRisk = null; searchForm.companyStatus = 2; searchForm.lastLoginRange = []
  Object.keys(searchTagMap).forEach(k => searchTagMap[k] = []); page.value = 1; getList()
}

function goDetail(companyId) { router.push(`/customer/crm/detail/${companyId}`) }

// 归档
function handleArchive(companyId) {
  modal.confirm({
    title: '确认归档',
    content: '确定归档该客户？归档后跟踪记录将只读',
    okText: '归档',
    cancelText: '取消',
    onOk: async () => {
      try {
        const ar = await archiveCrmCustomer(companyId)
        if (ar.code === 0) { message.success('已归档'); getList() }
      } catch { }
    },
  })
}
function handleBatchArchive() {
  if (selectedRows.value.length === 0) return
  modal.confirm({
    title: '确认归档',
    content: `确定将 ${selectedRows.value.length} 个客户归档？`,
    okText: '归档',
    cancelText: '取消',
    onOk: async () => {
      try {
        const ba = await batchArchiveCrmCustomer({ companyIds: selectedCompanyIds.value })
        if (ba.code === 0) { message.success('已归档'); getList() }
      } catch { }
    },
  })
}

const sortField = ref(''), sortOrder = ref('')
// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pagination, filters, sorter) {
  page.value = pagination?.current || page.value
  pageSize.value = pagination?.pageSize || pageSize.value
  // 仅排序变化时更新排序字段（翻页时 sorter 为空，避免误改排序）
  if (sorter?.field) {
    sortField.value = sorter?.field || ''
    sortOrder.value = sorter?.order === 'ascend' ? 'asc' : 'desc'
    page.value = 1
  }
  getList()
}

// 表格列
const columns = computed(() => {
  const base = []
  if (visibleColumns.value.weight) base.push({ title: '权重', key: 'weight', dataIndex: 'weight', width: 100, sorter: true })
  if (visibleColumns.value.companyName) base.push({ title: '企业名称', key: 'companyName', dataIndex: 'companyName', width: 220, ellipsis: true })
  if (visibleColumns.value.aliasName) base.push({ title: '企业别名', key: 'aliasName', dataIndex: 'aliasName', width: 160, ellipsis: true })
  tagCategories.value.forEach(c => {
    if (visibleColumns.value['tag_cat_' + c.id]) base.push({ title: c.name, key: 'tag_cat_' + c.id, width: 160 })
  })
  if (visibleColumns.value.contactPerson) base.push({ title: '联系人', key: 'contactPerson', dataIndex: 'contactPerson', width: 100 })
  if (visibleColumns.value.contactPhone) base.push({ title: '联系电话', key: 'contactPhone', dataIndex: 'contactPhone', width: 130 })
  if (visibleColumns.value.responsible) base.push({ title: '责任人', key: 'responsible', width: 120 })
  if (visibleColumns.value.currentIssues) base.push({ title: '当前问题', key: 'currentIssues', dataIndex: 'currentIssues', width: 160, ellipsis: true })
  if (visibleColumns.value.hasRisk) base.push({ title: '风险', key: 'hasRisk', width: 60, align: 'center' })
  if (visibleColumns.value.updatedAt) base.push({ title: '最近更新', key: 'updatedAt', dataIndex: 'updatedAt', width: 170, sorter: true })
  if (visibleColumns.value.lastLoginTime) base.push({ title: '最后登录时间', key: 'lastLoginTime', dataIndex: 'lastLoginTime', width: 170 })
  base.push({ title: '操作', key: 'action', width: 160, fixed: 'right' })
  return base
})

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRows.value.map(r => r.companyId),
  onChange: (keys, rows) => { selectedRows.value = rows },
}))

function getTagGroup(tags, catId) { if (!Array.isArray(tags)) return []; return tags.find(t => t?.categoryId === catId)?.tags || [] }
function weightBarClass(w) { if (w >= 80) return 'bar-red'; if (w >= 50) return 'bar-orange'; return 'bar-blue' }
function fmtTime(ts) { return ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss') : '-' }
// 最后登录时间：0 / 空 表示企业从未登录
function fmtLastLogin(ts) { return ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss') : '从未登录' }

async function loadSubAccounts() { subAccounts.value = (await getCsSelectOptions()).data?.list || [] }

async function initColumns() { try { const cfg = (await getCrmViewConfig()).data; if (cfg?.viewConfig) visibleColumns.value = { ...defaultColumns.value, ...JSON.parse(cfg.viewConfig) } } catch { } }
async function onColumnConfigClose(cols) {
  const payload = { viewConfig: JSON.stringify(cols || visibleColumns.value) }
  console.log('[crm] 保存列设置', payload)
  try {
    const res = await saveCrmViewConfig(payload)
    if (res?.code === 0) {
      message.success('列设置已保存')
    } else {
      message.error(res?.msg || '列设置保存失败')
    }
  } catch (e) {
    console.error('[crm] 保存列设置失败', e)
    message.error('列设置保存失败')
  }
}

const stats = ref({ activeCount: 0, riskCount: 0, weekNewCount: 0 })
async function loadStats() { try { const r = (await getCrmCustomerStats()).data; if (r) Object.assign(stats.value, r) } catch { } }

onMounted(async () => { await Promise.all([loadTagData(), loadSubAccounts(), initColumns(), loadStats()]); getList() })
</script>

<template>
  <hmContainer>
    <!-- 统计卡片 -->
    <div class="stats-row">
      <div class="stat-card"><span class="stat-label">活跃客户</span><span class="stat-value">{{ stats.activeCount }}</span>
      </div>
      <div class="stat-card"><span class="stat-label">有风险客户</span><span class="stat-value" style="color:#E6A23C">{{
        stats.riskCount }}</span></div>
      <div class="stat-card"><span class="stat-label">本周新增</span><span class="stat-value">{{ stats.weekNewCount
          }}</span></div>
    </div>

    <!-- 搜索区 -->
    <div class="search-bar">
      <a-form :model="searchForm" layout="inline" @submit.prevent>
        <a-form-item>
          <a-input v-model:value="searchForm.keyword" placeholder="请输入企业名称或别名" allow-clear style="width:240px" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="searchForm.companyId" placeholder="请输入企业ID" allow-clear style="width:200px" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.responsibleUserId" placeholder="请选择责任人" allow-clear show-search
            style="width:200px"
            :options="subAccounts.map(u => ({ value: u.userId, label: u.userName + ' (' + u.account + ')' }))" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.hasRisk" placeholder="请选择风险" allow-clear style="width:120px"
            :options="[{ value: 1, label: '有风险' }, { value: 0, label: '无风险' }]" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.companyStatus" placeholder="请选择企业状态" allow-clear style="width:140px"
            :options="[{ value: 1, label: '待审核' }, { value: 2, label: '已认证' }, { value: 3, label: '已拒绝' }]" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="searchForm.lastLoginRange" value-format="X" :presets="lastLoginPresets"
            :placeholder="['最后登录-开始', '最后登录-结束']" style="width:280px" />
        </a-form-item>
        <a-form-item v-for="cat in tagCategories" :key="cat.id">
          <a-select v-model:value="searchTagMap[cat.id]" mode="multiple" :placeholder="'请选择' + cat.name" allow-clear
            style="width:200px" :max-tag-count="1"
            :options="allTagsForSearch.filter(t => t.categoryId === cat.id).map(t => ({ value: t.id, label: t.name }))" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch"><template #icon>
              <SearchOutlined />
            </template>查询</a-button>
          <a-button class="ml-8" @click="handleReset"><template #icon>
              <ReloadOutlined />
            </template>重置</a-button>
        </a-form-item>
      </a-form>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <a-button v-hasPermi="'crm:customer:batchArchive'" :disabled="selectedRows.length === 0" @click="handleBatchArchive">
          <template #icon>
            <InboxOutlined />
          </template>批量归档
        </a-button>
        <a-button v-hasPermi="'crm:customer:transfer'" :disabled="selectedRows.length === 0" @click="transferVisible = true">
          <template #icon>
            <TeamOutlined />
          </template>指定客服
        </a-button>
      </div>
      <div class="toolbar-right">
        <a-button v-hasPermi="'crm:customer:archiveView'" @click="archivedVisible = true">
          <template #icon>
            <HistoryOutlined />
          </template>查看归档
        </a-button>
        <a-button type="text" shape="circle" title="列设置" @click="columnVisible = true">
          <SettingOutlined />
        </a-button>
      </div>
    </div>

    <!-- 表格 -->
    <a-card variant="borderless">
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered :row-selection="rowSelection"
        row-key="companyId" :scroll="{ x: 1370 }" size="middle" :pagination="tablePagination"
        @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'weight'">
            <div><span>{{ record.weight }}</span>
              <div class="weight-bar">
                <div class="weight-bar-fill" :style="{ width: record.weight + '%' }"
                  :class="weightBarClass(record.weight)" />
              </div>
            </div>
          </template>
          <template v-else-if="column.key === 'companyName'">
            <a-button type="link" class="p-0 company-name-btn" :title="record.companyName"
              @click="goDetail(record.companyId)"><template #icon><SettingOutlined /></template><span class="company-name-text">{{ record.companyName }}</span></a-button>
          </template>
          <template v-else-if="String(column.key).startsWith('tag_cat_')">
            <TagGroup :tags="getTagGroup(record.tags, Number(String(column.key).split('_')[2]))" :max-show="3" />
          </template>
          <template v-else-if="column.key === 'responsible'">
            <div>{{ record.responsibleUserName }}</div>
            <div class="text-gray-400" style="font-size:12px">{{ record.responsibleAccount }}</div>
          </template>
          <template v-else-if="column.key === 'hasRisk'">
            <a-tooltip v-if="record.hasRisk" title="该客户存在风险" placement="top">
              <WarningFilled style="color:#E6A23C" />
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'updatedAt'">{{ fmtTime(record.updatedAt) }}</template>
          <template v-else-if="column.key === 'lastLoginTime'">{{ fmtLastLogin(record.lastLoginTime) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" class="p-0" @click="goDetail(record.companyId)">
                <template #icon>
                  <ProfileOutlined />
                </template>详情
              </a-button>
              <a-button v-hasPermi="'crm:customer:archive'" color="orange" variant="link" size="small" class="p-0" @click="handleArchive(record.companyId)">
                <template #icon>
                  <InboxOutlined />
                </template>归档
              </a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText><a-empty description="暂无活跃客户" /></template>
      </a-table>
    </a-card>

    <ArchivedDrawer v-model="archivedVisible" @restore="getList" />
    <BatchTransferDialog v-model="transferVisible" :company-ids="selectedCompanyIds" @success="getList" />
    <ColumnConfigDialog v-model="columnVisible" v-model:visible-columns="visibleColumns"
      @confirm="onColumnConfigClose" />
  </hmContainer>
</template>

<style scoped>
.stats-row {
  display: flex;
  gap: 12px;
  margin-bottom: 12px
}

.stat-card {
  flex: 1;
  background: #fff;
  padding: 16px 20px;
  border-radius: 4px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .06);
  display: flex;
  flex-direction: column;
  gap: 4px
}

.stat-label {
  font-size: 13px;
  color: #909399
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #303133
}

.search-bar {
  background: #fff;
  padding: 16px 20px;
  border-radius: 4px;
  margin-bottom: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .06)
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 12px 20px;
  border-radius: 4px;
  margin-bottom: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .06)
}

.toolbar-left,
.toolbar-right {
  display: flex;
  gap: 8px
}

.table-card {
  border-radius: 4px
}

.weight-cell {
  display: flex;
  align-items: center;
  gap: 4px
}

.weight-num {
  font-weight: 600;
  min-width: 24px;
  text-align: right
}

.weight-bar {
  flex: 1;
  height: 4px;
  background: #ebeef5;
  border-radius: 2px
}

.weight-bar-fill {
  height: 100%;
  border-radius: 2px
}

.bar-red {
  background: #F56C6C
}

.bar-orange {
  background: #E6A23C
}

.bar-blue {
  background: #409EFF
}

/* 表格链接列文字超长省略（配合列配置 ellipsis: true） */
.company-name-btn {
  max-width: 100%;
  overflow: hidden;
}

.company-name-text {
  display: inline-block;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}

.sub-text {
  color: #909399;
  font-size: 11px
}
</style>
