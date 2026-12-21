<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-form :model="query" layout="inline" @submit.prevent>
        <a-form-item>
          <productSelect v-model="query.productId" />
        </a-form-item>
        <a-form-item>
          <companySelect v-model="query.companyId" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="query.dateRange" value-format="X" format="YYYY-MM-DD"
            separator="→" :placeholder="['采购开始时间', '采购结束时间']" style="width: 280px" />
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

      <a-table :data-source="tableData" :columns="columns" :scroll="{ x: 1050 }" bordered
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'company'">
            <div class="font-600">{{ record.companyName }}</div>
            <div class="text-12 color-#999">ID: {{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'product'">
            <div class="font-600">{{ record.productName }}</div>
            <div class="text-12 color-#999">ID: {{ record.productId }}</div>
          </template>
          <template v-else-if="column.key === 'purchaseCount'">
            {{ (record.purchaseCount ?? 0).toLocaleString() }}
          </template>
          <template v-else-if="column.key === 'unitPrice'">
            ¥{{ fen2yuan(record.unitPrice) }}
          </template>
          <template v-else-if="column.key === 'amount'">
            <span class="color-#e6a23c font-600">¥{{ fen2yuan(record.amount) }}</span>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ record.createdAt ? fmtUnix(record.createdAt) : '—' }}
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
import companySelect from '@/components/searchSelect/companySelect.vue'
import { getProductionOrderList } from '@/api/order/production.js'

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const query = ref({
  productId: '',
  companyId: '',
  dateRange: [],
})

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
  { title: '订单编号', key: 'serialNumber', dataIndex: 'serialNumber', width: 160 },
  { title: '企业信息', key: 'company', width: 180 },
  { title: '产品信息', key: 'product', width: 180 },
  { title: '采购数量', key: 'purchaseCount', width: 100, align: 'center' },
  { title: '采购单价(CNY)', key: 'unitPrice', width: 130, align: 'center' },
  { title: '总价(CNY)', key: 'amount', width: 120, align: 'center' },
  { title: '采购时间', key: 'createdAt', width: 160 },
]

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  query.value = { productId: '', companyId: '', dateRange: [] }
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
    if (query.value.productId) {
      params.productId = query.value.productId
    }
    if (query.value.companyId) {
      params.companyId = query.value.companyId
    }
    if (Array.isArray(query.value.dateRange) && query.value.dateRange.length === 2) {
      params.startTime = query.value.dateRange[0]
      params.endTime = query.value.dateRange[1]
    }
    const res = await getProductionOrderList(params)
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
