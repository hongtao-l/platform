<script setup>
import { CheckOutlined, CloseOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'

import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import CooperativeCompanySelect from '@/components/select/cooperativeCompanySelect.vue'
import ProductAuthSelect from './ProductAuthSelect.vue'
import {
  getSaasAuthList,
  approveAuthorization,
  rejectAuthorization,
  cancelAuthorization
} from '@/api/saas/selfSaas.js'

const props = defineProps({
  saasId: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})

const { message, modal } = App.useApp()

const tableData = ref([])
const loading = ref(false)
const total = ref(0)
const productSelectRef = ref(null)

const filter = reactive({ page: 1, pageSize: 10, applyCompanyId: '', productId: '' })

async function fetchList() {
  loading.value = true
  try {
    const params = { page: filter.page, pageSize: filter.pageSize }
    if (filter.applyCompanyId) params.applyCompanyId = filter.applyCompanyId
    if (filter.productId) params.productId = filter.productId
    const [listRes] = await Promise.all([
      getSaasAuthList(params),
      productSelectRef.value?.loadList().catch(() => {})
    ])
    if (listRes.code === 0) {
      tableData.value = listRes.data?.list || []
      total.value = listRes.data?.page?.totalCount || 0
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
  filter.applyCompanyId = ''
  filter.productId = ''
  filter.page = 1
  fetchList()
}

function onApplyCompanyChange(val) {
  filter.applyCompanyId = val || ''
  handleSearch()
}

function onProductChange(val) {
  filter.productId = val?.productId || ''
  handleSearch()
}

function handleApprove(row) {
  modal.confirm({
    title: '确认授权',
    content: '确认同意该产品的授权申请？',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      const res = await approveAuthorization({ id: row.id })
      if (res.code === 0) {
        message.success('授权成功')
        fetchList()
      } else {
        message.error(res.message || '操作失败')
      }
    },
  })
}

function handleReject(row) {
  modal.confirm({
    title: '确认拒绝',
    content: '确认拒绝该产品的授权申请？',
    okText: '确认',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await rejectAuthorization({ id: row.id })
      if (res.code === 0) {
        message.success('已拒绝')
        fetchList()
      } else {
        message.error(res.message || '操作失败')
      }
    },
  })
}

function handleCancel(row) {
  modal.confirm({
    title: '确认取消授权',
    content: '该产品将无法在当前 SaaS 中访问，确认取消？',
    okText: '确认',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await cancelAuthorization({ id: row.id })
      if (res.code === 0) {
        message.success('已取消授权')
        fetchList()
      } else {
        message.error(res.message || '操作失败')
      }
    },
  })
}

const statusMap = {
  1: { label: '待确认', color: 'warning' },
  2: { label: '授权成功', color: 'success' },
  3: { label: '已拒绝', color: 'red' },
  4: { label: '对方已撤销', color: 'default' },
  5: { label: '已取消', color: 'default' },
}

const columns = [
  { key: 'applyCompany', title: '申请企业', width: 160, ellipsis: true },
  { key: 'product', title: '授权产品', width: 160, ellipsis: true },
  { key: 'status', title: '状态', width: 110, align: 'center' },
  { key: 'applyTime', title: '申请时间', width: 175 },
  { key: 'action', title: '操作', width: 170, fixed: 'right', align: 'center' },
]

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
  <a-card hoverable class="auth-card">
    <template #title>
      <div class="card-header">
        <span class="card-title">产品授权申请</span>
      </div>
    </template>

    <a-alert
      type="info"
      :closable="false"
      title="您的所有产品均默认授权此SaaS应用，无需配置。同时您可授权其他企业的产品使用您的SaaS应用。"
      show-icon
      class="auth-alert"
    />

    <a-form layout="inline" class="auth-search-form">
      <a-form-item>
        <CooperativeCompanySelect
          v-model="filter.applyCompanyId"
          @change="onApplyCompanyChange"
        />
      </a-form-item>
      <a-form-item>
        <ProductAuthSelect
          ref="productSelectRef"
          v-model="filter.productId"
          :saas-id="props.saasId"
          @change="onProductChange"
        />
      </a-form-item>
      <a-form-item>
        <a-space>
          <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
          <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
        </a-space>
      </a-form-item>
    </a-form>

    <a-table
      :loading="loading"
      :data-source="tableData"
      :columns="columns"
      row-key="id"
      class="auth-table"
      :scroll="{ x: 775 }"
      :pagination="tablePagination"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'applyCompany'">
          <div>{{ record.applyCompanyName }}</div>
          <div class="text-muted small">{{ record.applyCompanyId }}</div>
        </template>
        <template v-else-if="column.key === 'product'">
          <div>{{ record.productName }}</div>
          <div class="text-muted small">{{ record.productId }}</div>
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
          <template v-if="record.status === 1">
            <a-button type="link" size="small" :disabled="disabled" @click="handleApprove(record)"><template #icon><CheckOutlined /></template>同意</a-button>
            <a-button type="link" danger size="small" :disabled="disabled" @click="handleReject(record)"><template #icon><CloseOutlined /></template>拒绝</a-button>
          </template>
          <a-button
            v-else-if="record.status === 2"
            type="link"
            danger
            size="small"
            :disabled="disabled"
            @click="handleCancel(record)"
          >
            <template #icon><CloseOutlined /></template>取消授权
          </a-button>
          <span v-else class="text-muted">—</span>
        </template>
      </template>
      <template #emptyText>
        <a-empty description="暂无授权申请" />
      </template>
    </a-table>
  </a-card>
</template>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.auth-alert {
  margin-bottom: 16px;
}

.auth-search-form {
  margin-bottom: 16px;
}

.auth-table {
  border-radius: 4px;
}

.text-muted {
  color: #c0c4cc;
}

.small {
  font-size: 12px;
}
</style>
