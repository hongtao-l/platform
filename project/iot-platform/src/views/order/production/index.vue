<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-form :model="query" layout="inline" @submit.prevent>
        <a-form-item>
          <a-select placeholder="请选择来源类型" v-model:value="query.sourceType" style="width: 150px" :options="sourceTypeOptions" allow-clear />
        </a-form-item>
        <a-form-item>
          <productSelect v-model="query.productId" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="query.dateRange" value-format="X" format="YYYY-MM-DD"
            separator="→" :placeholder="['开始日期', '结束日期']" style="width: 280px" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button class="ml-8" @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :columns="columns" :scroll="{ x: 1150 }" bordered
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'sourceType'">
            <a-tag v-if="record.sourceType === 1" color="blue">企业采购</a-tag>
            <a-tag v-else-if="record.sourceType === 2" color="success">平台直充</a-tag>
            <a-tag v-else-if="record.sourceType === 3" color="warning">平台退款</a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ record.createdAt ? fmtUnix(record.createdAt) : '—' }}
          </template>
          <template v-else-if="column.key === 'serialNumber'">
            {{ record.serialNumber || '—' }}
          </template>
          <template v-else-if="column.key === 'product'">
            <div class="font-600">{{ record.productName }}</div>
            <div class="text-12 color-#999">ID: {{ record.productId }}</div>
          </template>
          <template v-else-if="column.key === 'purchaseCount'">
            <span :style="{ color: record.purchaseCount < 0 ? '#f56c6c' : '' }">
              {{ (record.purchaseCount ?? 0).toLocaleString() }}
            </span>
          </template>
          <template v-else-if="column.key === 'unitPrice'">
            {{ record.sourceType === 1 ? '¥' + fen2yuan(record.unitPrice) : '—' }}
          </template>
          <template v-else-if="column.key === 'amount'">
            <span v-if="record.sourceType === 1" class="color-#e6a23c font-600">¥{{ fen2yuan(record.amount) }}</span>
            <span v-else>—</span>
          </template>
          <template v-else-if="column.key === 'relatedWorkOrder'">
            {{ record.relatedWorkOrder || '—' }}
          </template>
        </template>
        <template #emptyText><a-empty v-if="!loading" description="暂无数据" /></template>
      </a-table>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { fen2yuan, fmtUnix } from '@/utils/index.js'
import productSelect from '@/components/searchSelect/productSelect.vue'
import { getProduceAuthList } from '@/api/order/produceAuth.js'

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const query = ref({
  sourceType: 0,
  productId: '',
  dateRange: [],
})

const sourceTypeOptions = [
  { value: 0, label: '全部' },
  { value: 1, label: '企业采购' },
  { value: 2, label: '平台直充' },
  { value: 3, label: '平台退款' },
]

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

const columns = [
  { title: '来源类型', key: 'sourceType', width: 100, align: 'center' },
  { title: '时间', key: 'createdAt', width: 160 },
  { title: '订单编号', key: 'serialNumber', dataIndex: 'serialNumber', width: 160 },
  { title: '产品信息', key: 'product', width: 180 },
  { title: '数量', key: 'purchaseCount', width: 100, align: 'center' },
  { title: '采购单价(CNY)', key: 'unitPrice', width: 130, align: 'center' },
  { title: '总价(CNY)', key: 'amount', width: 120, align: 'center' },
  { title: '关联工单', key: 'relatedWorkOrder', dataIndex: 'relatedWorkOrder', width: 160 },
]

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  query.value = { sourceType: 0, productId: '', dateRange: [] }
  page.value = 1
  getList()
}

async function getList() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value,
    }
    if (query.value.sourceType) {
      params.sourceType = query.value.sourceType
    }
    if (query.value.productId) {
      params.productId = query.value.productId
    }
    if (Array.isArray(query.value.dateRange) && query.value.dateRange.length === 2) {
      params.startTime = query.value.dateRange[0]
      params.endTime = query.value.dateRange[1]
    }
    const res = await getProduceAuthList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

getList()
</script>

<style scoped>
.page-title {
  font-size: 16px;
  font-weight: 600;
}
</style>
