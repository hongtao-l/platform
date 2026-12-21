<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { EyeOutlined, DeleteOutlined, PlusOutlined, SearchOutlined, ReloadOutlined, SettingOutlined } from '@antdv-next/icons'
import { getTicketList, deleteTicket, getTicketProjectList } from '@/api/customer/ticket.js'
import { fmtUnix } from '@/utils/index.js'
import TicketAppSelect from '@/components/select/ticketAppSelect.vue'
import TicketProjectDrawer from '@/components/ticketProject/index.vue'

const { message, modal } = App.useApp()

const router = useRouter()
const tableData = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  fetchList()
}

const queryParams = reactive({
  status: 0,
  keyword: '',
  appId: undefined,   // 所属App（系统平台ID），undefined 表示未选择（后端 >0 才过滤）
  projectId: undefined, // 所属项目ID，undefined 表示未选择
})

// 所属项目选项
const projectOptions = ref([])
const projectDrawerVisible = ref(false)
// 所属App筛选展示名（与 queryParams.appId 联动，重置时清空）
const appFilterDisplay = ref('')

async function loadProjects() {
  const res = await getTicketProjectList({ page: 1, pageSize: 500 })
  if (res.code !== 0) return
  projectOptions.value = res.data.list || []
}

// 项目管理变更后：刷新项目下拉选项，并同步刷新工单列表（项目名列展示最新）
function handleProjectChange() {
  loadProjects()
  fetchList()
}

const statusMap = {
  1: { label: '待处理', color: 'default' },
  2: { label: '处理中', color: 'orange' },
  3: { label: '已解决', color: 'green' },
  4: { label: '已关闭', color: 'default' }
}

const categoryMap = {
  1: '技术对接', 2: 'BUG', 3: '需求', 4: '其他'
}

const priorityMap = {
  1: { label: '低', color: 'default' },
  2: { label: '普通', color: 'default' },
  3: { label: '高', color: 'orange' },
  4: { label: '紧急', color: 'red' }
}

const statusOptions = [
  { value: 0, label: '全部状态' },
  { value: 1, label: '待处理' },
  { value: 2, label: '处理中' },
  { value: 3, label: '已解决' },
  { value: 4, label: '已关闭' },
]

const projectSelectOptions = computed(() => projectOptions.value.map(p => ({ value: p.id, label: p.name })))

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center', fixed: 'left' },
  { title: '工单编号', key: 'ticketNo', width: 220, fixed: 'left' },
  { title: '标题', key: 'title', dataIndex: 'title', width: 200 },
  { title: '工单分类', key: 'category', width: 100, align: 'center' },
  { title: '优先级', key: 'priority', width: 80, align: 'center' },
  { title: '所属App', key: 'appName', width: 160 },
  { title: '所属项目', key: 'projectName', width: 120 },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 160 },
  { title: '最近更新', key: 'updatedAt', width: 160 },
  { title: '操作', key: 'action', fixed: 'right', width: 140, align: 'center' },
]

function fetchList() {
  loading.value = true
  getTicketList({
    ...queryParams,
    status: queryParams.status ?? 0,
    page: page.value,
    pageSize: pageSize.value,
  }).then(res => {
    tableData.value = res.data.list || []
    total.value = res.data.page?.totalCount || 0
  }).catch(() => {
    message.error('加载失败，请刷新重试')
  }).finally(() => { loading.value = false })
}

function onSearch() {
  page.value = 1
  fetchList()
}

function onReset() {
  queryParams.status = 0
  queryParams.keyword = ''
  queryParams.appId = undefined
  queryParams.projectId = undefined
  appFilterDisplay.value = ''
  page.value = 1
  fetchList()
}

function viewDetail(ticketNo) {
  router.push(`/customer/ticket/detail/${ticketNo}`)
}

function onCreate() {
  router.push('/customer/ticket/create')
}

function handleDelete(ticketNo) {
  modal.confirm({
    title: '确认删除',
    content: '确认删除该工单？删除后不可恢复',
    okButtonProps: { danger: true },
    onOk: () => deleteTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已删除')
      fetchList()
    }),
  })
}

onMounted(() => { fetchList(); loadProjects() })
</script>

<template>
  <hmContainer>
    <div class="flex items-center justify-end mb-12">
      <div class="flex items-center gap-8">
        <a-button @click="projectDrawerVisible = true"><template #icon><SettingOutlined /></template>项目管理</a-button>
        <a-button type="primary" @click="onCreate">
          <template #icon><PlusOutlined /></template> 创建工单
        </a-button>
      </div>
    </div>

    <!-- 筛选区 -->
    <a-card class="mb-12">
      <div class="flex flex-wrap items-center gap-12">
        <a-select v-model:value="queryParams.status" placeholder="全部状态" allow-clear style="width: 140px" @change="onSearch" :options="statusOptions" />
        <ticket-app-select
          v-model="queryParams.appId"
          v-model:display-name="appFilterDisplay"
          placeholder="请选择所属App"
          style="width: 220px"
          @change="onSearch"
        />
        <a-select v-model:value="queryParams.projectId" placeholder="所属项目" allow-clear show-search style="width: 180px" @change="onSearch" :options="projectSelectOptions" :option-filter-prop="['label', 'value']" />
        <a-input
          v-model:value="queryParams.keyword"
          placeholder="请输入工单标题"
          allow-clear
          style="width: 240px"
          :maxlength="200"
          @press-enter="onSearch"
        />
        <a-button type="primary" :loading="loading" @click="onSearch">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
        <a-button @click="onReset"><template #icon><ReloadOutlined /></template>重置</a-button>
      </div>
    </a-card>

    <!-- 列表区 -->
    <a-card :loading="loading">
      <a-table :data-source="tableData" :columns="columns" :scroll="{ x: 1560 }" bordered size="middle" :row-key="(r) => r.ticketNo"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + tableData.indexOf(record) + 1 }}</template>
          <template v-else-if="column.key === 'ticketNo'">
            <a-button type="link" @click="viewDetail(record.ticketNo)"><template #icon><SettingOutlined /></template>{{ record.ticketNo }}</a-button>
          </template>
          <template v-else-if="column.key === 'category'">{{ categoryMap[record.category] || record.category }}</template>
          <template v-else-if="column.key === 'priority'">
            <a-tag :color="priorityMap[record.priority]?.color">{{ priorityMap[record.priority]?.label }}</a-tag>
          </template>
          <template v-else-if="column.key === 'appName'">{{ record.appName || '-' }}</template>
          <template v-else-if="column.key === 'projectName'">{{ record.projectName || '-' }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusMap[record.status]?.color">{{ statusMap[record.status]?.label }}</a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            <div>{{ fmtUnix(record.createdAt) }}</div>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            <div>{{ fmtUnix(record.updatedAt) }}</div>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space size="small" wrap>
              <a-button type="link" size="small" @click="viewDetail(record.ticketNo)">
                <template #icon><EyeOutlined /></template>详情
              </a-button>
              <a-button v-if="record.status == '1'" type="link" size="small" danger @click="handleDelete(record.ticketNo)">
                <template #icon><DeleteOutlined /></template>删除
              </a-button>
            </a-space>
          </template>
        </template>

        <template #emptyText>
          <a-empty v-if="!loading" description="暂无工单记录，点击上方「创建工单」发起第一个工单" />
        </template>
      </a-table>
    </a-card>

    <!-- 项目管理抽屉 -->
    <ticket-project-drawer v-model="projectDrawerVisible" @change="handleProjectChange" />
  </hmContainer>
</template>
