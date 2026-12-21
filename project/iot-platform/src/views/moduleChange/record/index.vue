<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="toolbar">
        <div class="toolbar__filters">
          <a-input v-model:value="search.license" placeholder="License" allow-clear style="width: 200px" />
          <a-range-picker v-model:value="search.range" show-time style="width: 360px" />
          <companySelect v-model="search.targetCompanyId" style="width: 240px" />
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </div>
        <div class="toolbar__actions">
          <a-button v-hasPermi="'moduleChange:record:export'" type="primary" @click="handleExport">
            <template #icon><DownloadOutlined /></template>导出
          </a-button>
        </div>
      </div>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 1500 }" row-key="id"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'pcba'">
            <div>{{ record.pcbaProductName || '-' }}</div>
            <div class="sub-text">{{ record.pcbaProductId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'target'">
            <div>{{ record.targetProductName || '-' }}</div>
            <div class="sub-text">{{ record.targetProductId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'targetCompany'">
            <div>{{ record.targetCompanyName || '-' }}</div>
            <div class="sub-text">{{ record.targetCompanyId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'source'">
            <a-tag :color="record.orderType === 1 ? 'blue' : 'purple'">
              {{ record.orderType === 1 ? '产测工具' : '后台管理' }}
            </a-tag>
            <div class="sub-text">{{ record.orderName }} / {{ record.orderNo }}</div>
          </template>
          <template v-else-if="column.key === 'result'">
            <a-tag :color="record.result === 1 ? 'green' : 'red'">
              {{ record.result === 1 ? '成功' : '失败' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'changedAt'">
            {{ formatDateTime(record.changedAt) }}
          </template>
        </template>
      </a-table>
    </a-card>

  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from '@antdv-next/icons'
import companySelect from '@/components/searchSelect/companySelect.vue'
import {
  listModuleChangeRecords,
  exportModuleChangeRecords,
} from '@/api/moduleChange/index.js'
import { formatDateTime } from '@/utils/index.js'

const { message } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const search = reactive({ license: '', range: null, targetCompanyId: '' })

const columns = [
  { key: 'license', title: 'License', dataIndex: 'license', width: 200 },
  { key: 'pcba', title: '方案产品', width: 200 },
  { key: 'target', title: '整机产品', width: 200 },
  { key: 'targetCompany', title: '整机企业', width: 180 },
  { key: 'changedAt', title: '变更时间', width: 180, align: 'center' },
  { key: 'source', title: '来源', width: 240 },
  { key: 'result', title: '结果', width: 90, align: 'center' },
]
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共${t}条记录`,
}))

function buildParams() {
  const params = {
    license: search.license,
    targetCompanyId: search.targetCompanyId || undefined,
    page: page.value,
    pageSize: pageSize.value,
  }
  if (search.range && search.range.length === 2) {
    params.changedAtStart = search.range[0].unix()
    params.changedAtEnd = search.range[1].unix()
  }
  return params
}

async function getList() {
  loading.value = true
  try {
    const res = await listModuleChangeRecords(buildParams())
    if (res?.code === 0) {
      tableData.value = res.data.list || []
      total.value = res.data.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}
function handleReset() {
  search.license = ''
  search.range = null
  search.targetCompanyId = ''
  page.value = 1
  getList()
}
function handleTableChange(pager) {
  if (pager && (pager.current !== page.value || pager.pageSize !== pageSize.value)) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
  }
}

async function handleExport() {
  const { page: _page, pageSize: _pageSize, ...params } = buildParams()
  const res = await exportModuleChangeRecords(params)
  if (res?.code === 0 && res.data?.fileUrl) {
    window.open(res.data.fileUrl, '_blank')
  } else {
    message.error('导出失败')
  }
}

getList()
</script>

<style scoped lang="scss">
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;

  &__filters {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

.sub-text {
  color: #999;
  font-size: 12px;
}
</style>
