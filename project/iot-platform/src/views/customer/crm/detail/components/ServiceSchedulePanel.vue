<script setup>
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons'
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { getServiceScheduleList, deleteServiceSchedule } from '@/api/customer/crm.js'
import ServiceScheduleFormDrawer from './ServiceScheduleFormDrawer.vue'
import ScheduleGantt from './ScheduleGantt.vue'

const { message, modal } = App.useApp()

const props = defineProps({
  companyId: { type: String, default: '' },
  readonly: { type: Boolean, default: false },
})

const loading = ref(false)
const view = ref('gantt')
const keyword = ref('')
const statusFilter = ref(undefined)
const rangeMonths = ref(3)

const tableData = ref([])
const page = ref(1), pageSize = ref(10), total = ref(0)

const formVisible = ref(false)
const editRow = ref(null)

const statusOptions = [
  { label: '待开始', value: 1 },
  { label: '进行中', value: 2 },
  { label: '已完成', value: 3 },
]
const statusMap = { 1: { text: '待开始', color: 'default' }, 2: { text: '进行中', color: 'blue' }, 3: { text: '已完成', color: 'green' } }

const viewOptions = [
  { label: '甘特图', value: 'gantt' },
  { label: '列表', value: 'list' },
]
const rangeOptions = [
  { label: '近1月', value: 1 },
  { label: '近3月', value: 3 },
  { label: '近6月', value: 6 },
]

const columns = [
  { title: '服务内容', dataIndex: 'serviceContent', key: 'serviceContent', width: 200, ellipsis: true },
  { title: '开始时间', key: 'startTime', width: 170 },
  { title: '结束时间', key: 'endTime', width: 170 },
  { title: '平台客服', key: 'responsible', width: 160 },
  { title: '状态', key: 'status', width: 100 },
  { title: '里程碑', key: 'isMilestone', width: 90 },
  { title: '备注', dataIndex: 'remark', key: 'remark', width: 160, ellipsis: true },
  { title: '操作', key: 'action', width: 140, fixed: 'right' },
]
if (props.readonly) columns.pop()

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function fmt(ts) { return ts ? dayjs.unix(ts).format('YYYY-MM-DD') : '-' }

function buildParams(extra = {}) {
  const p = { page: page.value, pageSize: pageSize.value, ...extra }
  if (props.companyId) p.companyId = props.companyId
  if (keyword.value) p.keyword = keyword.value
  if (statusFilter.value) p.status = statusFilter.value
  return p
}

async function loadList() {
  loading.value = true
  try {
    if (view.value === 'gantt') {
      const res = await getServiceScheduleList(buildParams({ page: 1, pageSize: 500 }))
      if (res.code === 0) tableData.value = res.data?.list || []
    } else {
      const res = await getServiceScheduleList(buildParams())
      if (res.code === 0) {
        tableData.value = res.data?.list || []
        total.value = res.data?.page?.totalCount || 0
      }
    }
  } finally { loading.value = false }
}

function switchView() { page.value = 1; loadList() }
function handleStatusChange() { page.value = 1; loadList() }

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  loadList()
}

function openForm(row) { editRow.value = row || null; formVisible.value = true }

function handleDelete(row) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除服务排期「${row.serviceContent}」？此操作不可恢复`,
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteServiceSchedule(row.id)
      if (res.code === 0) { message.success('已删除'); loadList() }
    },
  })
}

onMounted(loadList)
</script>

<template>
  <div class="schedule-panel">
    <div v-if="readonly" class="readonly-tip mb-16">服务排期由平台客服维护，企业仅可查看</div>

    <div class="toolbar mb-16">
      <a-space>
        <a-radio-group v-model:value="view" :options="viewOptions" option-type="button" button-style="solid" @change="switchView" />
        <a-input-search v-model:value="keyword" placeholder="服务内容" allow-clear style="width: 200px" @search="handleStatusChange" />
        <a-select v-model:value="statusFilter" :options="statusOptions" allow-clear placeholder="全部状态" style="width: 140px" @change="handleStatusChange" />
        <a-select v-if="view === 'gantt'" v-model:value="rangeMonths" :options="rangeOptions" style="width: 120px" @change="loadList" />
      </a-space>
      <a-button v-if="!readonly" type="primary" @click="openForm()"><template #icon><PlusOutlined /></template>新增服务排期</a-button>
    </div>

    <a-spin :spinning="loading">
      <ScheduleGantt v-if="view === 'gantt'" :items="tableData" :range-months="rangeMonths" />
      <a-table v-else :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 1100 }" row-key="id"
        bordered size="middle" :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'startTime'">{{ fmt(record.startTime) }}</template>
          <template v-else-if="column.key === 'endTime'">{{ fmt(record.endTime) }}</template>
          <template v-else-if="column.key === 'responsible'">
            <div>{{ record.responsibleName || '-' }}</div>
            <div v-if="!readonly && record.account" class="text-gray-400 font-mono" style="font-size: 12px">{{ record.account }}</div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusMap[record.status]?.color">{{ statusMap[record.status]?.text }}</a-tag>
          </template>
          <template v-else-if="column.key === 'isMilestone'">
            <a-tag v-if="record.isMilestone" color="purple">里程碑</a-tag>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4">
              <a-button type="link" size="small" class="p-0" @click="openForm(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button color="danger" variant="link" size="small" class="p-0" @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText><a-empty description="暂无服务排期" /></template>
      </a-table>
    </a-spin>

    <ServiceScheduleFormDrawer v-model:open="formVisible" :company-id="companyId" :edit-data="editRow" @success="loadList" />
  </div>
</template>

<style scoped>
.toolbar { display: flex; align-items: center; justify-content: space-between; }
.readonly-tip { background: #fffbe6; border: 1px solid #ffe58f; color: #8c6d1f; padding: 8px 12px; border-radius: 4px; font-size: 13px; }
</style>
