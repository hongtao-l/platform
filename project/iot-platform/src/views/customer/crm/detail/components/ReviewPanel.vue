<script setup>
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined } from '@antdv-next/icons'
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { getCrmReviewList, deleteCrmReview } from '@/api/customer/crm.js'
import ReviewFormDialog from './ReviewFormDialog.vue'
import ReviewDetailDialog from './ReviewDetailDialog.vue'

const { message, modal } = App.useApp()

const props = defineProps({ companyId: String, crmStatus: String })
const isArchived = computed(() => props.crmStatus === 'archived')

const loading = ref(false)
const tableData = ref([])
const page = ref(1), pageSize = ref(20), total = ref(0)

const formVisible = ref(false), detailVisible = ref(false)
const editRow = ref(null), detailRow = ref(null)

function fmtUnix(ts) { return ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss') : '-' }
const sortOrder = ref('desc')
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
  // 仅排序变化时更新排序（翻页时 sorter 为空，避免误改排序）
  if (sorter?.field) {
    sortOrder.value = sorter?.order === 'ascend' ? 'asc' : 'desc'
    page.value = 1
  }
  loadList()
}

const columns = [
  { title: '复盘时间', key: 'reviewTime', dataIndex: 'reviewTime', width: 170, sorter: true },
  { title: '复盘人员', key: 'reviewer', dataIndex: 'reviewer', width: 120 },
  { title: '问题描述', key: 'problemDescription', dataIndex: 'problemDescription', width: 160, ellipsis: true },
  { title: '产生原因', key: 'causeAnalysis', dataIndex: 'causeAnalysis', width: 140, ellipsis: true },
  { title: '解决方案', key: 'solution', dataIndex: 'solution', width: 140, ellipsis: true },
  { title: '操作', key: 'action', width: 200, fixed: 'right' },
]

async function loadList() {
  loading.value = true
  try {
    const res = await getCrmReviewList(props.companyId, { page: page.value, pageSize: pageSize.value, orderType: sortOrder.value })
    tableData.value = res.data?.list || []; total.value = res.data?.page?.totalCount || 0
  } finally { loading.value = false }
}

function openForm(row) {
  editRow.value = row || null; formVisible.value = true
}
function showDetail(row) { detailRow.value = row; detailVisible.value = true }

function handleDelete(id) {
  modal.confirm({
    title: '确认删除',
    content: '确定删除该复盘记录？此操作不可恢复',
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        const dr = await deleteCrmReview(id)
        if (dr.code === 0) { message.success('已删除'); loadList() }
      } catch {}
    },
  })
}

onMounted(loadList)
</script>

<template>
  <div class="review-panel">
    <div class="mb-16"><a-button type="primary" @click="openForm()" :disabled="crmStatus === 'archived'"><template #icon><PlusOutlined /></template>新增复盘</a-button></div>

    <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 900 }" row-key="id" bordered size="middle"
      :pagination="tablePagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'reviewTime'">{{ fmtUnix(record.reviewTime) }}</template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="4">
            <a-button type="link" size="small" class="p-0" @click="showDetail(record)"><template #icon><EyeOutlined /></template>查看</a-button>
            <a-button type="link" size="small" class="p-0" @click="openForm(record)" :disabled="crmStatus === 'archived'"><template #icon><EditOutlined /></template>编辑</a-button>
            <a-button color="danger" variant="link" size="small" class="p-0" @click="handleDelete(record.id)" :disabled="crmStatus === 'archived'"><template #icon><DeleteOutlined /></template>删除</a-button>
          </a-space>
        </template>
      </template>
      <template #emptyText><a-empty description="暂无项目复盘记录" /></template>
    </a-table>

    <ReviewFormDialog v-model:visible="formVisible" :company-id="companyId" :edit-data="editRow" @success="loadList" />
    <ReviewDetailDialog v-model:visible="detailVisible" :data="detailRow" />
  </div>
</template>
