<script setup>
import { useRouter } from 'vue-router'
import { App, Modal } from 'antdv-next'
import { EyeOutlined, DeleteOutlined, UserAddOutlined, SwapOutlined, ToolOutlined, UndoOutlined, ReloadOutlined, CloseOutlined, CheckCircleOutlined, PaperClipOutlined } from '@antdv-next/icons'
import { getTicketManageList, getTicketStats, claimTicket, assignTicket, releaseTicket, deleteTicketManage } from '@/api/customer/ticketManage.js'
import { getCsSelectOptions } from '@/api/customer/csAccount.js'
import { fmtUnix } from '@/utils/index.js'
import ManageFilter from './components/ManageFilter.vue'
import CrmFilter from './components/CrmFilter.vue'

const { message } = App.useApp()

// 通用工单表格组件（工单管理页 / 客户详情客户工单Tab 共用）
// - filterType: 'manage'=工单管理页查询（企业名称/分类/优先级/状态/处理人）; 'crm'=客户详情查询（分类/优先级/状态/处理人/客户账号/关键词）
// - companyId: 传入则按企业过滤，并隐藏"企业信息"列；不传则为工单管理全量视图
// - readonly: 归档态等只读场景，隐藏写操作（领取/分配/释放/删除）
// - showStats: 是否显示顶部统计卡片
const props = defineProps({
  companyId: String,
  readonly: Boolean,
  showStats: Boolean,
  filterType: { type: String, default: 'manage' },
})

const router = useRouter()
const tableData = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const error = ref(false)

const stats = reactive({ pendingCount: 0, processingCount: 0, todayNewCount: 0 })

const filterForm = reactive({
  companyId: '', category: null, priority: null, status: null,
  handlerId: null, handlerKeyword: '', keyword: '', handlerType: '1',
})

// 分配弹窗
const dialogVisible = ref(false)
const targetTicketNo = ref('')
const csOptions = ref([])
const selectedCsId = ref(null)

const statusMap = {
  1: { label: '待处理', type: 'info' },
  2: { label: '处理中', type: 'warning' },
  3: { label: '已解决', type: 'success' },
  4: { label: '已关闭', type: 'info' },
}
const priorityMap = {
  1: { label: '低', type: 'info' },
  2: { label: '普通', type: '' },
  3: { label: '高', type: 'warning' },
  4: { label: '紧急', type: 'danger' },
}
const categoryMap = { 1: '技术对接', 2: 'BUG', 3: '需求', 4: '其他' }

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  fetchList()
}

// 表格列定义（企业信息列仅在非企业视角展示）
const columns = computed(() => {
  const cols = [
    { title: '序号', key: 'index', width: 60, align: 'center', fixed: 'left' },
    { title: '工单编号', key: 'ticketNo', width: 220, fixed: 'left', ellipsis: true },
    { title: '标题', dataIndex: 'title', key: 'title', width: 250, ellipsis: true },
  ]
  if (!props.companyId) {
    cols.push({ title: '企业信息', key: 'company', width: 200 })
  }
  cols.push(
    { title: '分类', key: 'category', width: 90, align: 'center' },
    { title: '优先级', key: 'priority', width: 80, align: 'center' },
    { title: '附件', key: 'attachments', width: 90, align: 'center' },
    { title: '状态', key: 'status', width: 80, align: 'center' },
    { title: '处理人', key: 'handler', width: 130 },
    { title: '创建时间', key: 'createdAt', width: 160 },
    { title: '操作', key: 'action', width: 200, align: 'center', fixed: 'right' },
  )
  return cols
})

// 横向滚动：列宽总和 + 余量（有 fixed 列必须显式 :scroll.x）
const scrollX = computed(() => {
  const sum = columns.value.reduce((acc, col) => acc + (col.width || 0), 0)
  return sum + 60
})

// el-tag type → a-tag color 映射
function tagColor(type) {
  if (type === 'warning') return 'orange'
  if (type === 'danger') return 'red'
  if (type === 'success') return 'green'
  return undefined
}

// 平台运营（非企业角色）或归档态：不可写
const canOperate = computed(() => !props.readonly)

function fetchStats() {
  if (!props.showStats) return
  getTicketStats().then(res => {
    stats.pendingCount = res.data.pendingCount || 0
    stats.processingCount = res.data.processingCount || 0
    stats.todayNewCount = res.data.todayNewCount || 0
  }).catch(() => {})
}

function fetchList() {
  loading.value = true
  error.value = false
  const params = {
    status: filterForm.status ?? 0,
    category: filterForm.category ?? 0,
    priority: filterForm.priority ?? 0,
    keyword: filterForm.keyword || '',
    page: page.value,
    pageSize: pageSize.value,
  }
  if (props.companyId) params.companyId = props.companyId
  else if (filterForm.companyId) params.companyId = filterForm.companyId
  // 处理人筛选：模式1=姓名模糊，模式2=客服账号单选
  if (filterForm.handlerType === '2') {
    params.handlerId = filterForm.handlerId ?? 0
    params.handlerKeyword = ''
  } else {
    params.handlerKeyword = filterForm.handlerKeyword || ''
    params.handlerId = 0
  }
  getTicketManageList(params).then(res => {
    tableData.value = res.data.list || []
    total.value = res.data.page?.totalCount || 0
  }).catch(() => {
    error.value = true
    if (!props.companyId) message.error('加载失败')
  }).finally(() => { loading.value = false })
}

function onSearch(payload) {
  Object.assign(filterForm, payload)
  page.value = 1
  fetchList()
}

function onReset() {
  Object.assign(filterForm, {
    companyId: '', category: null, priority: null, status: null,
    handlerId: null, handlerKeyword: '', keyword: '', handlerType: '1',
  })
  page.value = 1
  fetchList()
}

function viewDetail(ticketNo) {
  // 携带来源，工单详情页返回时按来源跳转（客户详情Tab进入则返回客户详情，工单管理进入则返回工单管理）
  const from = props.filterType === 'crm' ? 'crm' : 'manage'
  router.push({ path: `/customer/ticket-manage/detail/${ticketNo}`, query: { from } })
}

function handleClaim(ticketNo) {
  Modal.confirm({
    content: '确认领取该工单？',
    onOk: () => claimTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('已领取')
      fetchList(); fetchStats()
    }).catch(() => {}),
  })
}

function openAssignDialog(ticketNo) {
  if (csOptions.value.length === 0) {
    getCsSelectOptions().then(res => {
      csOptions.value = res.data.list || []
    })
  }
  targetTicketNo.value = ticketNo
  selectedCsId.value = null
  dialogVisible.value = true
}

function confirmAssign() {
  if (!selectedCsId.value) { message.warning('请选择客服'); return }
  assignTicket(targetTicketNo.value, { handlerId: selectedCsId.value }).then(res => {
    if (res.code !== 0) return
    message.success('已分配')
    dialogVisible.value = false
    fetchList(); fetchStats()
  })
}

function handleRelease(ticketNo) {
  Modal.confirm({
    content: '确认释放该工单？释放后其他客服可重新领取',
    onOk: () => releaseTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已释放')
      fetchList(); fetchStats()
    }).catch(() => {}),
  })
}

function handleDeleteManage(ticketNo) {
  Modal.confirm({
    title: '确认删除',
    content: '确认删除该工单？删除后不可恢复',
    onOk: () => deleteTicketManage(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已删除')
      fetchList(); fetchStats()
    }).catch(() => {}),
  })
}

onMounted(() => {
  getCsSelectOptions().then(res => {
    csOptions.value = res.data.list || []
  }).catch(() => {})
  fetchStats()
  fetchList()
})
</script>

<template>
  <div class="ticket-table">
    <!-- 统计卡片（可选） -->
    <a-row v-if="showStats" :gutter="16" class="mb-12">
      <a-col :span="8">
        <a-card hoverable>
          <div class="flex items-center justify-between">
            <span class="c-secondary">待处理</span>
            <span class="text-28 font-600" style="color: #F56C6C">{{ stats.pendingCount }}</span>
          </div>
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card hoverable>
          <div class="flex items-center justify-between">
            <span class="c-secondary">处理中</span>
            <span class="text-28 font-600" style="color: #409EFF">{{ stats.processingCount }}</span>
          </div>
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card hoverable>
          <div class="flex items-center justify-between">
            <span class="c-secondary">今日新增</span>
            <span class="text-28 font-600">{{ stats.todayNewCount }}</span>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 筛选（独立查询组件） -->
    <ManageFilter v-if="filterType === 'manage'" :loading="loading" :cs-options="csOptions"
      @search="onSearch" @reset="onReset" />
    <CrmFilter v-else :loading="loading" :cs-options="csOptions"
      @search="onSearch" @reset="onReset" />

    <!-- 列表 -->
    <a-card :loading="loading">
      <a-alert v-if="error" type="error" :closable="false" class="mb-12">
        <template #title>
          <span>数据加载失败</span>
          <a-button type="link" @click="fetchList">
            <template #icon><ReloadOutlined /></template>重试
          </a-button>
        </template>
      </a-alert>
      <a-table :data-source="tableData" :columns="columns" :row-key="(r) => r.ticketNo" :pagination="tablePagination"
        :scroll="{ x: scrollX }" bordered @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ (page - 1) * pageSize + index + 1 }}
          </template>
          <template v-else-if="column.key === 'ticketNo'">
            <a-button type="link" @click="viewDetail(record.ticketNo)">{{ record.ticketNo }}</a-button>
          </template>
          <template v-else-if="column.key === 'company'">
            <div class="font-600">{{ record.companyName }}</div>
            <div class="c-secondary text-12">ID: {{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'category'">
            <a-tag>{{ categoryMap[record.category] || record.category }}</a-tag>
          </template>
          <template v-else-if="column.key === 'priority'">
            <a-tag :color="tagColor(priorityMap[record.priority]?.type)">{{ priorityMap[record.priority]?.label }}</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="tagColor(statusMap[record.status]?.type)">{{ statusMap[record.status]?.label }}</a-tag>
          </template>
          <template v-else-if="column.key === 'attachments'">
            <a-tooltip v-if="record.attachmentCount > 0" :title="(record.attachmentNames || []).join('\n')">
              <span class="att-count">
                <PaperClipOutlined style="color: #1677ff" />
                {{ record.attachmentCount }}
              </span>
            </a-tooltip>
            <span v-else class="c-secondary">-</span>
          </template>
          <template v-else-if="column.key === 'handler'">
            <template v-if="record.handlerName">
              <div class="font-600">{{ record.handlerName }}</div>
              <div class="c-secondary text-12">{{ record.handlerAccount }}</div>
            </template>
            <span v-else class="c-secondary">-</span>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            <div>{{ fmtUnix(record.createdAt) }}</div>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space size="small" wrap>
              <template v-if="record.status == 1">
                <a-button v-if="canOperate" type="link" @click="handleClaim(record.ticketNo)">
                  <template #icon><UserAddOutlined /></template>领取
                </a-button>
                <a-button v-if="canOperate" type="link" @click="openAssignDialog(record.ticketNo)">
                  <template #icon><SwapOutlined /></template>分配
                </a-button>
                <a-button type="link" @click="viewDetail(record.ticketNo)">
                  <template #icon><EyeOutlined /></template>详情
                </a-button>
                <a-button v-if="canOperate" type="link" danger @click="handleDeleteManage(record.ticketNo)">
                  <template #icon><DeleteOutlined /></template>删除
                </a-button>
              </template>
              <template v-else-if="record.status === 2">
                <a-button v-if="canOperate" type="link" @click="viewDetail(record.ticketNo)">
                  <template #icon><ToolOutlined /></template>处理
                </a-button>
                <a-button v-if="canOperate" type="link" @click="handleRelease(record.ticketNo)">
                  <template #icon><UndoOutlined /></template>释放
                </a-button>
                <a-button type="link" @click="viewDetail(record.ticketNo)">
                  <template #icon><EyeOutlined /></template>详情
                </a-button>
              </template>
              <template v-else>
                <a-button type="link" @click="viewDetail(record.ticketNo)">
                  <template #icon><EyeOutlined /></template>详情
                </a-button>
              </template>
            </a-space>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" :description="companyId ? '该企业暂无工单记录' : '暂无工单记录'" />
        </template>
      </a-table>
    </a-card>

    <!-- 分配弹窗 -->
    <a-modal v-model:open="dialogVisible" title="分配工单" :width="400">
      <a-form>
        <a-form-item label="选择处理人">
          <a-select v-model:value="selectedCsId" placeholder="请选择客服" show-search style="width: 100%"
            :options="csOptions" :field-names="{ label: 'userName', value: 'userId' }" option-filter-prop="userName" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="dialogVisible = false">
          <template #icon><CloseOutlined /></template>取消
        </a-button>
        <a-button type="primary" @click="confirmAssign" :disabled="!selectedCsId">
          <template #icon><CheckCircleOutlined /></template>确认分配
        </a-button>
      </template>
    </a-modal>
  </div>
</template>

<style scoped>
.c-secondary {
  color: #909399;
}
</style>
