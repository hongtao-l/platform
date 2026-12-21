<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined, RollbackOutlined, SearchOutlined } from '@antdv-next/icons'
import { getAuthorizedSaasList, revokeAuthorization } from '@/api/saas/authorizedSaas.js'
import AddAuthDrawer from './components/AddAuthDrawer.vue'
import ProductSelect from '@/components/select/productSelect.vue'

const { message, modal } = App.useApp()

const tableData = ref([])
const loading = ref(false)
const total = ref(0)
const addVisible = ref(false)

const filter = reactive({
  page: 1,
  pageSize: 10,
  productId: '',
  status: undefined
})

const statusOptions = [
  { label: '待对方确认', value: 1 },
  { label: '授权成功', value: 2 },
  { label: '对方已拒绝', value: 3 },
  { label: '已撤销', value: 4 },
  { label: '对方取消授权', value: 5 },
]

const columns = [
  { key: 'product', title: '授权产品', width: 150 },
  { key: 'applyCompany', title: '产品企业', width: 140, ellipsis: true },
  { key: 'saas', title: 'SaaS应用', width: 140 },
  { key: 'saasCompany', title: 'SaaS企业', width: 140, ellipsis: true },
  { key: 'status', title: '状态', width: 120, align: 'center' },
  { key: 'applyTime', title: '申请时间', width: 170 },
  { key: 'action', title: '操作', width: 100, fixed: 'right', align: 'center' },
]

async function fetchList() {
  loading.value = true
  try {
    const params = { page: filter.page, pageSize: filter.pageSize }
    if (filter.productId) params.productId = filter.productId
    if (filter.status !== undefined && filter.status !== '') params.status = filter.status

    const res = await getAuthorizedSaasList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  filter.page = 1
  fetchList()
}

function handleReset() {
  filter.productId = ''
  filter.status = undefined
  filter.page = 1
  fetchList()
}

function openAdd() {
  addVisible.value = true
}

function onAddSuccess() {
  addVisible.value = false
  fetchList()
}

function handleRevoke(row) {
  modal.confirm({
    title: '确认撤销',
    content: '确认撤销该授权申请？',
    okText: '确认撤销',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await revokeAuthorization({ id: row.id })
      if (res.code === 0) {
        message.success('授权已撤销')
        fetchList()
      } else {
        message.error(res.message || '操作失败')
      }
    },
  })
}

const statusMap = {
  1: { label: '待对方确认', color: 'warning' },
  2: { label: '授权成功', color: 'success' },
  3: { label: '对方已拒绝', color: 'red' },
  4: { label: '已撤销', color: 'default' },
  5: { label: '对方已取消', color: 'default' },
}

function formatTime(ts) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleString('zh-CN')
}

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
  current: filter.page,
  pageSize: filter.pageSize,
  total: total,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  filter.page = pager.current
  filter.pageSize = pager.pageSize
  fetchList()
}

onMounted(fetchList)
</script>

<template>
  <hmContainer>


    <!-- 筛选区 -->
    <a-card variant="borderless" class="filter-card">
      <a-form :model="filter" layout="inline">
        <a-form-item>
          <ProductSelect v-model:value="filter.productId" placeholder="可输入产品名称或产品Id查询" style="width: 220px"
            @change="handleSearch" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="filter.status" placeholder="请选择授权状态" allow-clear style="width: 160px"
            :options="statusOptions" @change="handleSearch" />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch"><template #icon>
                <SearchOutlined />
              </template>查询</a-button>
            <a-button @click="handleReset"><template #icon>
                <ReloadOutlined />
              </template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
      <a-button v-hasPermi="'product:authorizedSaas:add'" type="primary" @click="openAdd">
        <template #icon>
          <PlusOutlined />
        </template>
        添加授权
      </a-button>
    </a-card>

    <!-- 表格 -->
    <a-card variant="borderless">
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :scroll="{ x: 1050 }" :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'product'">
            <div>{{ record.productName }}</div>
            <div class="text-muted small">{{ record.productId }}</div>
          </template>
          <template v-else-if="column.key === 'applyCompany'">
            {{ record.applyCompanyName }}
          </template>
          <template v-else-if="column.key === 'saas'">
            <div>{{ record.saasName }}</div>
            <div class="text-muted small">{{ record.saasId }}</div>
          </template>
          <template v-else-if="column.key === 'saasCompany'">
            {{ record.saasCompanyName }}
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusMap[record.status]?.color || 'default'">
              {{ statusMap[record.status]?.label || '未知' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'applyTime'">
            {{ formatTime(record.applyTime) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-hasPermi="'product:authorizedSaas:revoke'" v-if="record.status === 1" type="link" danger @click="handleRevoke(record)">
              <template #icon>
                <RollbackOutlined />
              </template>撤销
            </a-button>
            <span v-else class="text-muted">—</span>
          </template>
        </template>
        <template #emptyText>
          <a-empty description="暂无授权记录" />
        </template>
      </a-table>
    </a-card>

    <!-- 添加授权抽屉 -->
    <AddAuthDrawer v-model:open="addVisible" @success="onAddSuccess" />
  </hmContainer>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}

.filter-card {
  margin-bottom: 16px;
}

.text-muted {
  color: #c0c4cc;
}

.small {
  font-size: 12px;
}
</style>
