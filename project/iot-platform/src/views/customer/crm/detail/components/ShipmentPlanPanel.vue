<script setup>
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { getShipmentPlanList, deleteShipmentPlan } from '@/api/customer/crm.js'
import ShipmentPlanFormDrawer from './ShipmentPlanFormDrawer.vue'

const { message, modal } = App.useApp()

const props = defineProps({
  companyId: { type: String, default: '' },
  readonly: { type: Boolean, default: false },
})

const loading = ref(false)
const tableData = ref([])
const page = ref(1), pageSize = ref(10), total = ref(0)

const filters = reactive({ keyword: '', status: undefined, plannedRange: [] })

const statusOptions = [
  { label: '计划中', value: 1 },
  { label: '已出货', value: 2 },
  { label: '已完成', value: 3 },
  { label: '已取消', value: 4 },
]
const statusMap = { 1: { text: '计划中', color: 'blue' }, 2: { text: '已出货', color: 'cyan' }, 3: { text: '已完成', color: 'green' }, 4: { text: '已取消', color: 'default' } }

const formVisible = ref(false)
const editRow = ref(null)

const columns = [
  { title: '下游/目标市场', dataIndex: 'targetMarket', key: 'targetMarket', width: 160, ellipsis: true },
  { title: '产品', key: 'product', width: 200 },
  { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 90 },
  { title: '计划出货时间', key: 'plannedShipTime', width: 170 },
  { title: '实际出货时间', key: 'actualShipTime', width: 170 },
  { title: '状态', key: 'status', width: 100 },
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

function buildParams() {
  const p = { page: page.value, pageSize: pageSize.value }
  if (props.companyId) p.companyId = props.companyId
  if (filters.keyword) p.keyword = filters.keyword
  if (filters.status) p.status = filters.status
  if (filters.plannedRange?.length === 2) {
    p.startTime = parseInt(filters.plannedRange[0])
    p.endTime = parseInt(filters.plannedRange[1])
  }
  return p
}

async function loadList() {
  loading.value = true
  try {
    const res = await getShipmentPlanList(buildParams())
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally { loading.value = false }
}

function handleSearch() { page.value = 1; loadList() }
function handleReset() { filters.keyword = ''; filters.status = undefined; filters.plannedRange = []; page.value = 1; loadList() }

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  loadList()
}

function openForm(row) { editRow.value = row || null; formVisible.value = true }

function handleDelete(row) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除出货计划「${row.targetMarket} · ${row.productName}」？此操作不可恢复`,
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteShipmentPlan(row.id)
      if (res.code === 0) { message.success('已删除'); loadList() }
    },
  })
}

onMounted(loadList)
</script>

<template>
  <div class="shipment-panel">
    <a-form layout="inline" class="mb-16">
      <a-form-item>
        <a-input v-model:value="filters.keyword" placeholder="目标市场/产品名称" allow-clear style="width: 180px" />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="filters.status" :options="statusOptions" allow-clear placeholder="全部状态" style="width: 140px" />
      </a-form-item>
      <a-form-item>
        <a-range-picker v-model:value="filters.plannedRange" value-format="X" :placeholder="['计划开始日期', '计划结束日期']" style="width: 260px" />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
        <a-button class="ml-8" @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
      </a-form-item>
    </a-form>

    <div class="toolbar mb-16">
      <span class="count">共 {{ total }} 条</span>
      <a-button v-if="!readonly" type="primary" @click="openForm()"><template #icon><PlusOutlined /></template>新增出货计划</a-button>
    </div>

    <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 1050 }" row-key="id"
      bordered size="middle" :pagination="tablePagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'product'">
          <div>{{ record.productName }}</div>
          <div class="text-gray-400 font-mono" style="font-size: 12px">{{ record.productId }}</div>
        </template>
        <template v-else-if="column.key === 'plannedShipTime'">{{ fmt(record.plannedShipTime) }}</template>
        <template v-else-if="column.key === 'actualShipTime'">{{ fmt(record.actualShipTime) }}</template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="statusMap[record.status]?.color">{{ statusMap[record.status]?.text }}</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="4">
            <a-button type="link" size="small" class="p-0" @click="openForm(record)"><template #icon><EditOutlined /></template>编辑</a-button>
            <a-button color="danger" variant="link" size="small" class="p-0" @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
          </a-space>
        </template>
      </template>
      <template #emptyText><a-empty description="暂无出货计划" /></template>
    </a-table>

    <ShipmentPlanFormDrawer v-model:open="formVisible" :company-id="companyId" :edit-data="editRow" @success="loadList" />
  </div>
</template>

<style scoped>
.toolbar { display: flex; align-items: center; justify-content: space-between; }
.count { color: #909399; font-size: 13px; }
</style>
