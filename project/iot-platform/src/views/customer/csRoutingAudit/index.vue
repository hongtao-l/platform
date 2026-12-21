<script setup>
import { ref, computed, onMounted } from 'vue'
import { ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getAuditLogs } from '@/api/customer/csLicenseRouting.js'

const resourceTypeOptions = [
  { value: 'seat_group', label: '客服组' },
  { value: 'seat_group_member', label: '客服组成员' },
  { value: 'license_mapping', label: 'License 映射' },
  { value: 'product_id_mapping', label: 'ProductID 映射' },
  { value: 'company_id_mapping', label: 'CompanyID 映射' },
  { value: 'dev_model_mapping', label: 'DevModel 映射（旧）' },
  { value: 'default_group_alert_config', label: '默认组告警配置' },
  { value: 'smtp_config', label: 'SMTP 配置' },
  { value: 'external_api_key', label: '外部 API Key' },
]

const actionLabels = {
  create: '创建',
  update: '更新',
  delete: '删除',
  add_member: '添加成员',
  remove_member: '移除成员',
  batch_import: '批量导入',
  revoke: '吊销',
}

const actionColors = {
  create: 'success',
  update: 'processing',
  delete: 'error',
  add_member: 'success',
  remove_member: 'warning',
  batch_import: 'warning',
  revoke: 'error',
}

const resourceTypeLabels = Object.fromEntries(resourceTypeOptions.map((o) => [o.value, o.label]))

const operatorRoleOptions = [
  { value: 'platform_admin', label: '平台管理员' },
  { value: 'enterprise_admin', label: '企业管理员' },
  { value: 'external_system', label: '第三方系统' },
]
const operatorRoleLabels = Object.fromEntries(operatorRoleOptions.map((o) => [o.value, o.label]))

const list = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const resourceType = ref(undefined)
const operatorId = ref('')
const operatorRole = ref(undefined)
const companyId = ref('')
const timeRange = ref(null)

const detailOpen = ref(false)
const detail = ref(null)

const columns = [
  { title: '时间', key: 'createdAt', width: 180 },
  { title: '操作人', key: 'operator', width: 180 },
  { title: '角色', key: 'operatorRole', width: 120 },
  { title: '企业 ID', key: 'company', width: 100 },
  { title: '资源类型', key: 'resourceType', width: 160 },
  { title: '资源 ID', key: 'resourceId', width: 120 },
  { title: '操作', key: 'action', width: 110 },
  { title: 'IP', key: 'ipAddress', width: 140 },
  { title: '操作', key: 'op', width: 100, fixed: 'right' },
]

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchList()
  },
}))

const detailItems = computed(() => {
  const row = detail.value || {}
  return [
    { key: 'createdAt', label: '时间', content: formatTs(row.createdAt) },
    {
      key: 'operator',
      label: '操作人',
      content: row.operatorName
        ? `${row.operatorName} (${row.operatorId ?? '-'})`
        : row.operatorId
          ? `ID ${row.operatorId}`
          : '-',
    },
    { key: 'company', label: '企业 ID', content: row.companyId || '-' },
    {
      key: 'operatorRole',
      label: '角色',
      content: operatorRoleLabels[row.operatorRole] || row.operatorRole || '-',
    },
    {
      key: 'resourceType',
      label: '资源类型',
      content: resourceTypeLabels[row.resourceType] || row.resourceType || '-',
    },
    { key: 'resourceId', label: '资源 ID', content: row.resourceId ?? '-' },
    { key: 'action', label: '操作', content: actionLabels[row.action] || row.action || '-' },
    { key: 'ipAddress', label: 'IP', content: row.ipAddress || '-' },
  ]
})

async function fetchList() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value,
      resourceType: resourceType.value || undefined,
      operatorId: operatorId.value.trim() || undefined,
      operatorRole: operatorRole.value || undefined,
      companyId: companyId.value.trim() || undefined,
    }
    if (timeRange.value?.length === 2) {
      params.startTime = dayjs(timeRange.value[0]).unix()
      params.endTime = dayjs(timeRange.value[1]).unix()
    }
    const res = await getAuditLogs(params)
    if (res.code !== 0) return
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  resourceType.value = undefined
  operatorId.value = ''
  operatorRole.value = undefined
  companyId.value = ''
  timeRange.value = null
  page.value = 1
  fetchList()
}

function showDetail(row) {
  detail.value = row
  detailOpen.value = true
}

function formatTs(ts) {
  if (!ts) return '-'
  return dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss')
}

onMounted(fetchList)
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-12 mb-12 flex-wrap">
      <a-input
        v-model:value="operatorId"
        placeholder="操作人 ID"
        allow-clear
        style="width: 160px"
        @press-enter="handleSearch"
      />
      <a-select
        v-model:value="operatorRole"
        :options="operatorRoleOptions"
        placeholder="操作人角色"
        allow-clear
        style="width: 160px"
      />
      <a-select
        v-model:value="resourceType"
        :options="resourceTypeOptions"
        placeholder="资源类型"
        allow-clear
        style="width: 180px"
      />
      <a-input
        v-model:value="companyId"
        placeholder="企业 ID"
        allow-clear
        style="width: 130px"
        @press-enter="handleSearch"
      />
      <a-range-picker
        v-model:value="timeRange"
        show-time
        format="YYYY-MM-DD HH:mm"
        :placeholder="['开始时间', '结束时间']"
      />
      <a-button type="primary" @click="handleSearch">
        <template #icon><SearchOutlined /></template>
        查询
      </a-button>
      <a-button @click="handleReset">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
    </div>

    <a-card variant="borderless">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="id"
        bordered
        size="middle"
        :scroll="{ x: 1220 }"
        :pagination="tablePagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <a-tag :color="actionColors[record.action] || 'default'">
              {{ actionLabels[record.action] || record.action }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
          <template v-else-if="column.key === 'operator'">
            <div>{{ record.operatorName || '-' }}</div>
            <div class="c-secondary" style="font-size: 12px">{{ record.operatorId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'operatorRole'">
            {{ operatorRoleLabels[record.operatorRole] || record.operatorRole || '-' }}
          </template>
          <template v-else-if="column.key === 'company'">{{ record.companyId || '-' }}</template>
          <template v-else-if="column.key === 'resourceType'">
            {{ resourceTypeLabels[record.resourceType] || record.resourceType }}
          </template>
          <template v-else-if="column.key === 'resourceId'">{{ record.resourceId ?? '-' }}</template>
          <template v-else-if="column.key === 'ipAddress'">{{ record.ipAddress || '-' }}</template>
          <template v-else-if="column.key === 'op'">
            <a-button type="link" size="small" class="p-0" @click="showDetail(record)">详情</a-button>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" description="暂无审计记录" />
        </template>
      </a-table>
    </a-card>

    <a-modal v-model:open="detailOpen" title="审计详情" :width="680" destroy-on-hidden>
      <a-descriptions :items="detailItems" :column="2" bordered size="small" />
      <div class="mt-16 mb-8 font-600">变更前</div>
      <pre class="json-block">{{ detail?.beforeData || 'null' }}</pre>
      <div class="mt-12 mb-8 font-600">变更后</div>
      <pre class="json-block">{{ detail?.afterData || 'null' }}</pre>
      <template #footer>
        <a-button @click="detailOpen = false">关闭</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.json-block {
  max-height: 220px;
  overflow: auto;
  padding: 12px;
  background: #f5f5f5;
  border-radius: 8px;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
