<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, PlusOutlined, EyeOutlined } from '@antdv-next/icons'
import { fmtUnix } from '@/utils/index.js'
import { getDirectTopupList } from '@/api/finance/directTopup.js'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import ProductSelect from '@/components/searchSelect/productSelect.vue'
import CreateDirectTopupDialog from './components/CreateDirectTopupDialog.vue'
import DetailDrawer from './components/DetailDrawer.vue'

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const searchForm = ref({
  operateType: 0,
  companyId: '',
  productId: '',
  operator: '',
})

const operateTypeOptions = [
  { label: '全部', value: 0 },
  { label: '授权直充', value: 1 },
  { label: '授权退款', value: 2 },
]

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (searchForm.value.operateType) params.operateType = searchForm.value.operateType
    if (searchForm.value.companyId) params.companyId = searchForm.value.companyId
    if (searchForm.value.productId) params.productId = searchForm.value.productId
    if (searchForm.value.operator) params.operator = searchForm.value.operator
    const res = await getDirectTopupList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  searchForm.value = { operateType: 0, companyId: '', productId: '', operator: '' }
  handleSearch()
}

const dialogVisible = ref(false)

function openCreate() {
  dialogVisible.value = true
}

function handleCreateSuccess() {
  dialogVisible.value = false
  getList()
}

const detailDrawerVisible = ref(false)
const detailRecordId = ref('')

function openDetail(row) {
  detailRecordId.value = row.recordId
  detailDrawerVisible.value = true
}

function formatAmount(cents) {
  return ((Number(cents) || 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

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
  { title: '记录ID', dataIndex: 'recordId', key: 'recordId', width: 180, ellipsis: true },
  { title: '操作类型', key: 'operateType', width: 100, align: 'center' },
  { title: '操作时间', key: 'createdAt', width: 170 },
  { title: '操作人', dataIndex: 'operator', key: 'operator', width: 120 },
  { title: '所属企业', key: 'company', width: 200 },
  { title: '目标产品', key: 'product', width: 200 },
  { title: '授权数量', key: 'quantity', width: 100, align: 'center' },
  { title: '本次金额', key: 'amount', width: 120, align: 'right' },
  { title: '凭证', key: 'credential', width: 140 },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '操作', key: 'action', width: 120, align: 'center', fixed: 'right' },
]

getList()

defineExpose({ getList })
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="text-18 font-600 mb-16">生产授权直充/退款管理</div>

      <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
        <a-form-item>
          <a-select v-model:value="searchForm.operateType" placeholder="操作类型" style="width: 150px;"
            :options="operateTypeOptions" />
        </a-form-item>
        <a-form-item>
          <CompanySelect v-model="searchForm.companyId" :search-width="240" />
        </a-form-item>
        <a-form-item>
          <ProductSelect v-model="searchForm.productId" :search-width="240" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="searchForm.operator" placeholder="操作人" allow-clear style="width: 160px;" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
            <a-button v-hasPermi="'finance:directTopup:create'" type="primary" @click="openCreate"><template #icon><PlusOutlined /></template>发起操作</a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :loading="loading" bordered :columns="columns" row-key="recordId"
        :pagination="tablePagination" :scroll="{ x: 1350 }" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'operateType'">
            <a-tag :color="record.operateType === 1 ? 'success' : 'warning'">
              {{ record.operateType === 1 ? '授权直充' : '授权退款' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ fmtUnix(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'company'">
            <div>{{ record.companyName }}</div>
            <div class="text-12 color-#999">{{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'product'">
            <div>{{ record.productName }}</div>
            <div class="text-12 color-#999">{{ record.productId }}</div>
          </template>
          <template v-else-if="column.key === 'quantity'">
            <span :style="{ color: record.operateType === 1 ? '#67c23a' : '#f56c6c' }">
              {{ record.operateType === 1 ? '+' : '-' }}{{ record.quantity }}
            </span>
          </template>
          <template v-else-if="column.key === 'amount'">
            ¥{{ formatAmount(record.amount) }}
          </template>
          <template v-else-if="column.key === 'credential'">
            <a-button v-if="record.credentialUrl" type="link" size="small" class="p-0" :href="record.credentialUrl"
              target="_blank"><template #icon><EyeOutlined /></template>查看凭证</a-button>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <span :style="{ color: record.operateType === 1 ? '#67c23a' : '#f56c6c' }">
              {{ record.operateType === 1 ? '已充值' : '已退款' }}
            </span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="openDetail(record)"><template #icon><EyeOutlined /></template>查看详情</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <CreateDirectTopupDialog
      v-model:open="dialogVisible"
      @success="handleCreateSuccess"
    />

    <DetailDrawer
      v-model:open="detailDrawerVisible"
      :record-id="detailRecordId"
    />
  </hmContainer>
</template>
