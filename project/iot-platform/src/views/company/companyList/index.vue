<template>
  <hmContainer>
    <a-card hoverable>
      <a-alert type="warning" show-icon :closable="false" class="mb-16" title="您可创建您的下级分销商/分润客户，在分润配置中配置下级企业的分润比例。" />

      <a-form layout="inline" @submit.prevent class="mb-16">
        <a-form-item>
          <a-space-compact>
            <a-select v-model:value="query.searchType" style="width: 100px" :options="searchTypeOptions" />
            <a-input v-model:value="query.searchValue" placeholder="请选择企业名称" allow-clear style="width: 160px"
              @press-enter="handleSearch" />
          </a-space-compact>
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="query.registerPhone" placeholder="注册手机号" allow-clear style="width: 120px" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="query.contactPerson" placeholder="联系人" allow-clear style="width: 100px" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="query.companyCode" placeholder="唯一标识码" allow-clear style="width: 120px" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="query.dateRange" :placeholder="['注册开始日期', '注册结束日期']" style="width: 280px" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch">
              <template #icon>
                <SearchOutlined />
              </template>查询
            </a-button>
            <a-button @click="handleReset">
              <template #icon>
                <ReloadOutlined />
              </template>重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-button v-hasPermi="'company:list:add'" type="primary" class="mb-16" @click="addVisible = true">
        <template #icon>
          <PlusOutlined />
        </template>创建下级企业
      </a-button>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered :scroll="{ x: 1000 }"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">{{ index + 1 + (page - 1) * pageSize }}</template>
          <template v-else-if="column.key === 'company'">
            <div class="font-600">{{ record.name }}</div>
            <div class="text-12 color-#999">ID: {{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'registerTime'">
            {{ record.registerTime ? dayjs.unix(record.registerTime).format('YYYY-MM-DD HH:mm:ss') : '-' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" @click="toDetail(record)">
              <template #icon>
                <EyeOutlined />
              </template>查看详情
            </a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <AddDrawer v-model:show="addVisible" @success="getList" />
  </hmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getEndTimeStamp } from '@/utils/index.js'
import dayjs from 'dayjs'
import { SearchOutlined, ReloadOutlined, PlusOutlined, EyeOutlined } from '@antdv-next/icons'
import AddDrawer from './add.vue'
import { getCompanyList } from '@/api/company.js'

const router = useRouter()
const tableData = ref([])
const loading = ref(false)

// 表格列定义
const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '企业信息', key: 'company', width: 180 },
  { title: '唯一标识码', dataIndex: 'companyCode', key: 'companyCode', width: 100 },
  { title: '注册手机号', dataIndex: 'phone', key: 'phone', width: 120 },
  { title: '联系人', dataIndex: 'contactPerson', key: 'contactPerson', width: 80 },
  { title: '联系人电话', dataIndex: 'contactPhone', key: 'contactPhone', width: 120 },
  { title: '注册时间', key: 'registerTime', width: 160 },
  { title: '操作', key: 'action', width: 100, align: 'center' },
]
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const addVisible = ref(false)

const query = ref({
  searchType: 'name',
  searchValue: '',
  registerPhone: '',
  contactPerson: '',
  companyCode: '',
  dateRange: [],
})

const searchTypeOptions = [
  { value: 'name', label: '企业名称' },
  { value: 'companyId', label: '企业ID' },
]

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  query.value = { searchType: 'name', searchValue: '', registerPhone: '', contactPerson: '', companyCode: '', dateRange: [] }
  page.value = 1
  getList()
}

async function getList() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value,
      phone: query.value.registerPhone || undefined,
      contactPerson: query.value.contactPerson || undefined,
      companyCode: query.value.companyCode || undefined,
    }
    if (query.value.searchValue) {
      if (query.value.searchType === 'companyId') {
        params.subCompanyId = query.value.searchValue
      } else {
        params[query.value.searchType] = query.value.searchValue
      }
    }
    if (Array.isArray(query.value.dateRange) && query.value.dateRange.length === 2) {
      // a-range-picker 值为 [dayjs, dayjs]，转回秒级时间戳提交（与原 value-format="X" 保持一致）
      params.startTime = Math.floor(dayjs(query.value.dateRange[0]).valueOf() / 1000)
      params.endTime = getEndTimeStamp(Math.floor(dayjs(query.value.dateRange[1]).valueOf() / 1000))
    }
    const res = await getCompanyList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

// a-table 内置分页（后端分页：current/pageSize 本地，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 统一处理）
function handleTableChange(pagination) {
  page.value = pagination?.current || page.value
  pageSize.value = pagination?.pageSize || pageSize.value
  getList()
}

function toDetail(row) {
  router.push({ path: '/company/detail', query: { companyId: row.companyId } })
}

getList()
</script>
