<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, EnvironmentOutlined, PlusOutlined, SettingOutlined } from '@antdv-next/icons'
import {
  getActivityStrategyList,
  deleteActivityStrategy,
  publishActivityStrategy,
  pauseActivityStrategy,
  resumeActivityStrategy,
  endActivityStrategy,
  getActivityAppList
} from '@/api/operation/activity.js'
import AddStrategyDrawer from './components/AddStrategyDrawer.vue'
import DetailDrawer from './components/DetailDrawer.vue'

const { message, modal } = App.useApp()
const router = useRouter()

// 筛选
const filterForm = reactive({
  status: null,
  region: '',
  appCode: '',
  keyword: ''
})

const statusOptions = [
  { label: '全部状态', value: null },
  { label: '草稿', value: 1 },
  { label: '进行中', value: 2 },
  { label: '已暂停', value: 3 },
  { label: '已结束', value: 4 },
  { label: '已过期', value: 5 }
]

const appOptions = ref([
  { label: '全部APP', value: '' }
])

const regionOptions = [
  { label: '全部区域', value: '' },
  { label: '国内', value: 'domestic' },
  { label: '海外', value: 'overseas' }
]

// 表格数据
const tableData = ref([])
const loading = ref(false)
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 抽屉控制
const addDrawerVisible = ref(false)
const detailDrawerVisible = ref(false)
const editData = ref(null)
const detailData = ref(null)

// 状态标签映射
const statusMap = {
  1: { text: '草稿', type: 'default' },
  2: { text: '进行中', type: 'success' },
  3: { text: '已暂停', type: 'warning' },
  4: { text: '已结束', type: 'default' },
  5: { text: '已过期', type: 'default' }
}

const statusStyleMap = {
  4: { color: '#4A5568', borderColor: '#4A5568' },
  5: { color: '#A0AEC0', borderColor: '#A0AEC0' }
}

// 表格列
const columns = [
  { key: 'name', title: '活动名称', width: 200 },
  { key: 'period', title: '活动周期', width: 170 },
  { key: 'status', title: '活动状态', width: 100 },
  { key: 'regions', title: '投放区域', width: 100 },
  { key: 'appNames', title: '投放APP', width: 140 },
  { key: 'userSegments', title: '投放用户分群', width: 140 },
  { key: 'popupInterval', title: '弹窗频率', width: 120 },
  { key: 'pkg', title: '套餐配置', width: 110 },
  { key: 'remark', title: '备注', width: 120 },
  { key: 'action', title: '操作', width: 200, fixed: 'right' }
]

// 分页配置
const tablePagination = computed(() => ({
  current: pageNum.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== pageNum.value) pageNum.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  fetchList()
}

// 操作按钮
function getOperations(row) {
  const ops = []
  switch (row.status) {
    case 1:
      ops.push({ label: '编辑', action: 'edit', type: 'primary' })
      ops.push({ label: '删除', action: 'delete', type: 'danger' })
      ops.push({ label: '发布', action: 'publish', type: 'success' })
      break
    case 2:
      ops.push({ label: '查看', action: 'view', type: 'primary' })
      ops.push({ label: '暂停', action: 'pause', type: 'warning' })
      break
    case 3:
      ops.push({ label: '查看', action: 'view', type: 'primary' })
      ops.push({ label: '恢复', action: 'resume', type: 'success' })
      ops.push({ label: '结束', action: 'end', type: 'danger' })
      break
    case 4:
    case 5:
      ops.push({ label: '查看', action: 'view', type: 'primary' })
      ops.push({ label: '复制新建', action: 'copy', type: 'primary' })
      ops.push({ label: '删除', action: 'delete', type: 'danger' })
      break
  }
  return ops
}

function fmtShort(ms) {
  if (!ms) return ''
  const d = new Date(ms)
  const pad = n => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 查询
async function handleSearch() {
  pageNum.value = 1
  await fetchList()
}

// 重置
function handleReset() {
  filterForm.status = null
  filterForm.region = ''
  filterForm.appCode = ''
  filterForm.keyword = ''
  handleSearch()
}

// 获取列表
async function fetchList() {
  loading.value = true
  try {
    const res = await getActivityStrategyList({
      status: filterForm.status || undefined,
      region: filterForm.region || undefined,
      appCode: filterForm.appCode || undefined,
      keyword: filterForm.keyword || undefined,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.total || 0
    }
  } catch {
    message.error('获取列表失败')
  } finally {
    loading.value = false
  }
}

// 添加
function handleAdd() {
  editData.value = null
  addDrawerVisible.value = true
}

// 编辑
function handleEdit(row) {
  editData.value = row
  addDrawerVisible.value = true
}

// 查看
function handleView(row) {
  detailData.value = row
  detailDrawerVisible.value = true
}

// 删除
function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: '确认删除该活动策略？',
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      await deleteActivityStrategy(row.id)
      message.success('删除成功')
      fetchList()
    }
  })
}

// 复制新建
function handleCopy(row) {
  editData.value = { ...row, name: row.name + '（副本）', id: null, strategyId: null }
  addDrawerVisible.value = true
}

// 状态流转操作
function handleStatusChange(action, row) {
  const actionText = { publish: '发布', pause: '暂停', resume: '恢复', end: '结束' }
  modal.confirm({
    title: '操作确认',
    content: `确认${actionText[action]}该活动？`,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      const apiMap = { publish: publishActivityStrategy, pause: pauseActivityStrategy, resume: resumeActivityStrategy, end: endActivityStrategy }
      const api = apiMap[action]
      if (api) {
        await api(row.id)
        message.success(`${actionText[action]}成功`)
        fetchList()
      }
    }
  })
}

// 操作按钮处理
function handleOperation(row, op) {
  switch (op.action) {
    case 'edit': handleEdit(row); break
    case 'delete': handleDelete(row); break
    case 'publish': handleStatusChange('publish', row); break
    case 'pause': handleStatusChange('pause', row); break
    case 'resume': handleStatusChange('resume', row); break
    case 'end': handleStatusChange('end', row); break
    case 'view': handleView(row); break
    case 'copy': handleCopy(row); break
  }
}

// 跳转套餐配置
function goPackageConfig(row) {
  router.push(`/operation/activity/packageConfig/${row.id}`)
}

// 跳转活动地址配置
function goAddressConfig() {
  router.push('/operation/activity/address')
}

// 获取APP选项
async function fetchAppOptions() {
  const res = await getActivityAppList()
  if (res.code === 0) {
    const apps = (res.data || []).map(app => ({
      label: app.appName,
      value: app.appCode
    }))
    appOptions.value = [{ label: '全部APP', value: '' }, ...apps]
  }
}

onMounted(() => {
  fetchList()
  fetchAppOptions()
})
</script>

<template>
  <div class="activity-container">
    <a-card variant="borderless" class="activity-card">
      <!-- 面包屑 -->
      <div class="breadcrumb">
        <span>运营管理 / 活动位运营</span>
      </div>

      <!-- 筛选栏 -->
      <div class="filter-bar">
        <a-select v-model:value="filterForm.status" placeholder="全部状态" allow-clear :options="statusOptions" style="width:120px" />
        <a-select v-model:value="filterForm.region" placeholder="全部区域" allow-clear :options="regionOptions" style="width:120px" />
        <a-select v-model:value="filterForm.appCode" placeholder="全部APP" allow-clear :options="appOptions" style="width:140px" />
        <a-input v-model:value="filterForm.keyword" placeholder="搜索策略名称" allow-clear style="width:200px">
          <template #prefix><SearchOutlined /></template>
        </a-input>
        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
      </div>

      <!-- 标题行 -->
      <div class="title-bar">
        <span class="table-title">活动位策略列表</span>
        <div class="title-actions">
          <a-button @click="goAddressConfig"><template #icon><EnvironmentOutlined /></template>活动配置</a-button>
          <a-button v-hasPermi="'operation:activity:add'" type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加活动</a-button>
        </div>
      </div>

      <!-- 策略表格 -->
      <a-table
        :data-source="tableData"
        :columns="columns"
        :loading="loading"
        bordered
        row-key="id"
        :pagination="tablePagination"
        :scroll="{ x: 1400 }"
        class="activity-table"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div>
              <div class="strategy-name">{{ record.name }}</div>
              <div class="strategy-id">{{ record.strategyId }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'period'">
            <div class="time-lines">
              <div>{{ fmtShort(record.startTime) }}</div>
              <div>{{ fmtShort(record.endTime) }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag
              v-if="statusMap[record.status]?.type"
              :color="statusMap[record.status].type"
            >{{ statusMap[record.status].text }}</a-tag>
            <a-tag
              v-else-if="statusStyleMap[record.status]"
              :styles="{ root: statusStyleMap[record.status] }"
            >{{ statusMap[record.status]?.text || record.status }}</a-tag>
            <a-tag v-else>{{ statusMap[record.status]?.text || record.status }}</a-tag>
          </template>
          <template v-else-if="column.key === 'regions'">
            {{ (record.regions || []).map(r => r === 'domestic' ? '国内' : r === 'overseas' ? '海外' : r).join('、') || '-' }}
          </template>
          <template v-else-if="column.key === 'appNames'">
            <div v-if="record.appNames?.length">
              <a-tag v-for="name in record.appNames" :key="name" style="margin:2px">{{ name }}</a-tag>
            </div>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'userSegments'">
            <div v-if="record.userSegmentNames?.length">
              <a-tag v-for="name in record.userSegmentNames" :key="name" color="success" style="margin:2px">{{ name }}</a-tag>
            </div>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'popupInterval'">
            每{{ record.popupInterval }}小时1次
          </template>
          <template v-else-if="column.key === 'pkg'">
            <a-button type="link" size="small" @click="goPackageConfig(record)"><template #icon><SettingOutlined /></template>{{ record.pkgCount || 0 }}个套餐</a-button>
          </template>
          <template v-else-if="column.key === 'remark'">
            <a-tooltip :title="record.remark" :open="record.remark?.length >= 20 ? undefined : false">
              <span class="remark-text">{{ record.remark || '-' }}</span>
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'action'">
            <div class="op-btns">
              <a-button
                v-for="op in getOperations(record)"
                :key="op.action"
                type="link"
                :danger="op.type === 'danger'"
                size="small"
                @click="handleOperation(record, op)"
              ><template #icon><SettingOutlined /></template>{{ op.label }}</a-button>
            </div>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 添加/编辑抽屉 -->
    <AddStrategyDrawer v-model="addDrawerVisible" :edit-data="editData" @success="fetchList" />

    <!-- 查看详情抽屉 -->
    <DetailDrawer v-model="detailDrawerVisible" :detail-data="detailData" @status-change="fetchList" />
  </div>
</template>

<style scoped>
.activity-container {
  height: 100%;
  padding: 20px;
}
.activity-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}
:deep(.activity-card .ant-card-body) {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.breadcrumb {
  margin-bottom: 16px;
  color: #909399;
  font-size: 13px;
}
.filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.table-title {
  font-size: 16px;
  font-weight: 600;
}
.strategy-name {
  font-weight: 600;
  color: #303133;
}
.strategy-id {
  font-size: 12px;
  color: #909399;
}
.remark-text {
  display: inline-block;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.time-lines div {
  line-height: 1.5;
}
.op-btns {
  display: flex;
  flex-wrap: nowrap;
  gap: 0;
}
.title-actions {
  display: flex;
  gap: 8px;
}
.activity-table {
  flex: 1;
}
</style>
