<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, WarningFilled, AuditOutlined, EyeOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { getSaasAuditList } from '@/api/saas/saasAudit.js'
import { useClipboard } from '@vueuse/core'
import AuditDrawer from './components/AuditDrawer.vue'
import ConfigDrawer from './components/ConfigDrawer.vue'
import companySelect from '@/components/select/companySelect.vue'

const { message } = App.useApp()
const { copy } = useClipboard()

const tableData = ref([])
const loading = ref(false)
const total = ref(0)

const filter = reactive({
  page: 1,
  pageSize: 10,
  status: undefined,
  companyId: '',
  saasId: ''
})

// 抽屉控制
const auditVisible = ref(false)
const configVisible = ref(false)
const currentRow = ref(null)

async function fetchList() {
  loading.value = true
  try {
    const params = { page: filter.page, pageSize: filter.pageSize }
    if (filter.status !== undefined && filter.status !== '') params.status = filter.status
    if (filter.companyId) params.companyId = filter.companyId
    if (filter.saasId) params.saasId = filter.saasId

    const res = await getSaasAuditList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleReset() {
  filter.status = undefined
  filter.companyId = ''
  filter.saasId = ''
  filter.page = 1
  fetchList()
}

function handleSearch() {
  filter.page = 1
  fetchList()
}

function openAudit(row) {
  currentRow.value = row
  auditVisible.value = true
}

function openConfig(row) {
  currentRow.value = row
  configVisible.value = true
}

function onAuditSuccess() {
  auditVisible.value = false
  fetchList()
}

async function copyText(text) {
  try {
    console.log(text)
    await copy(text)
    message.success('已复制')
  } catch {
    message.error('复制失败，请手动复制')
  }
}

const statusMap = {
  0: { label: '待审核', color: 'warning' },
  1: { label: '已生效', color: 'success' },
  2: { label: '已驳回', color: 'red' },
  3: { label: '已停用', color: 'default' }
}

const statusOptions = [
  { label: '待审核', value: 0 },
  { label: '已生效', value: 1 },
  { label: '已驳回', value: 2 },
  { label: '已停用', value: 3 },
]

const columns = [
  { key: 'company', title: '企业', width: 140, ellipsis: true },
  { key: 'appName', title: '应用名称', width: 140, ellipsis: true, dataIndex: 'appName' },
  { key: 'saasId', title: 'SaaS ID', width: 150 },
  { key: 'appDescription', title: '应用描述', width: 160, ellipsis: true, dataIndex: 'appDescription' },
  { key: 'status', title: '状态', width: 120, align: 'center' },
  { key: 'createdAt', title: '提交时间', width: 170 },
  { key: 'action', title: '操作', width: 180, fixed: 'right', align: 'center' },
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
  <div class="saas-audit-page">
    <!-- 筛选区 -->
    <a-card variant="borderless" class="filter-card">
      <a-form :model="filter" layout="inline">
        <a-form-item>
          <companySelect v-model="filter.companyId" class="w-200" @change="handleSearch" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="filter.saasId" placeholder="输入SaaS ID" allow-clear style="width: 200px" @press-enter="handleSearch" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="filter.status" placeholder="请选择审核状态" allow-clear style="width: 140px" :options="statusOptions" @change="handleSearch" />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 表格 -->
    <a-card variant="borderless">
      <a-table
        :loading="loading"
        :data-source="tableData"
        :columns="columns"
        bordered
        row-key="id"
        :scroll="{ x: 1080 }"
        :pagination="tablePagination"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'company'">
            <div>{{ record.companyName }}</div>
            <div class="text-muted small">{{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'saasId'">
            <span v-if="record.saasId" class="monospace">{{ record.saasId }}</span>
            <span v-else>—</span>
            <a-button
              v-if="record.saasId"
              type="link"
              size="small"
              @click="copyText(record.saasId)"
            >
              <template #icon><CopyOutlined /></template>
            </a-button>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusMap[record.status]?.color || 'default'">
              {{ statusMap[record.status]?.label || '未知' }}
            </a-tag>
            <a-tooltip
              v-if="record.status === 2 && record.rejectReason"
              :title="record.rejectReason"
            >
              <WarningFilled class="reject-icon" />
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ formatTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-hasPermi="'app:saasAudit:audit'" v-if="record.status === 0" type="link" @click="openAudit(record)"><template #icon><AuditOutlined /></template>审核</a-button>
            <a-button v-else-if="record.status === 1" type="link" @click="openConfig(record)"><template #icon><EyeOutlined /></template>查看配置</a-button>
            <span v-else class="text-muted">—</span>
          </template>
        </template>

        <template #emptyText>
          <a-empty description="暂无审核数据" />
        </template>
      </a-table>
    </a-card>

    <!-- 审核抽屉 -->
    <AuditDrawer v-model="auditVisible" :row="currentRow" @success="onAuditSuccess" />

    <!-- 查看配置抽屉 -->
    <ConfigDrawer v-model="configVisible" :row="currentRow" />
  </div>
</template>

<style scoped>
.saas-audit-page {
  padding: 16px;
  background: #f5f7fa;
  min-height: 100vh;
}

.filter-card {
  margin-bottom: 16px;
}

.monospace {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  background: #f5f7fa;
  padding: 1px 6px;
  border-radius: 3px;
}

.text-muted {
  color: #c0c4cc;
}

.small {
  font-size: 12px;
}

.reject-icon {
  color: #f56c6c;
  margin-left: 4px;
  cursor: pointer;
  font-size: 16px;
  vertical-align: middle;
}

.small {
  font-size: 12px;
}
</style>
