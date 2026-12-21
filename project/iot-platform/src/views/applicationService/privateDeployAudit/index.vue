<script setup>
import { ref, onMounted, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, SettingOutlined } from '@antdv-next/icons'
import { listDeployOrders, deployService, reDeployService } from '@/api/applicationService/privateDeployAudit.js'
import { formatUtcTime } from '@/utils/index.js'
import AuditModal from './components/AuditModal.vue'
import DeployProgressDrawer from './components/DeployProgressDrawer.vue'
import UpgradeModal from './components/UpgradeModal.vue'
import UpgradeProgressDrawer from './components/UpgradeProgressDrawer.vue'

const { message, modal } = App.useApp()

const searchForm = ref({
  auditStatus: undefined,
  deployStatus: undefined,
  dateRange: []
})

const auditStatusOptions = [
  { label: '待审核', value: 0 },
  { label: '已通过', value: 1 },
  { label: '已驳回', value: 2 },
]
const deployStatusOptions = [
  { label: '部署中', value: 1 },
  { label: '已完成', value: 2 },
  { label: '部署失败', value: 3 },
  { label: '升级中', value: 4 },
]

const tableData = ref([])
const loading = ref(false)
const pagination = ref({ page: 1, pageSize: 10, total: 0 })

const columns = [
  { key: 'company', title: '申请企业', dataIndex: 'companyName', width: 160 },
  { key: 'region', title: '服务区域', width: 110 },
  { key: 'maxDevices', title: '最大设备数（万）', width: 120, align: 'right' },
  { key: 'tier', title: '匹配配置', width: 90, align: 'center' },
  { key: 'platformCost', title: '平台成本/月', width: 130, align: 'right' },
  { key: 'enterpriseCost', title: '企业需付', width: 120, align: 'right' },
  { key: 'auditStatus', title: '审核状态', width: 90, align: 'center' },
  { key: 'deployStatus', title: '部署状态', width: 100, align: 'center' },
  { key: 'submitTime', title: '提交时间', dataIndex: 'submitTime', width: 160 },
  { key: 'action', title: '操作', width: 170, fixed: 'right' },
]

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: pagination.value.page,
  pageSize: pagination.value.pageSize,
  total: pagination.value.total,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== pagination.value.page) pagination.value.page = pager.current
  if (pager.pageSize !== pagination.value.pageSize) pagination.value.pageSize = pager.pageSize
  fetchList()
}

const auditModalData = ref(null)
const auditModalVisible = ref(false)

const progressDrawerData = ref(null)
const progressDrawerVisible = ref(false)

const upgradeModalData = ref(null)
const upgradeModalVisible = ref(false)

const upgradeProgressData = ref(null)
const upgradeProgressVisible = ref(false)

onMounted(() => { fetchList() })

async function fetchList() {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize
    }
    if (searchForm.value.auditStatus !== undefined && searchForm.value.auditStatus !== null) {
      params.auditStatus = String(searchForm.value.auditStatus)
    }
    if (searchForm.value.deployStatus !== undefined && searchForm.value.deployStatus !== null) {
      params.deployStatus = String(searchForm.value.deployStatus)
    }
    if (searchForm.value.dateRange && searchForm.value.dateRange.length === 2) {
      params.startTime = searchForm.value.dateRange[0]
      params.endTime = searchForm.value.dateRange[1]
    }
    const res = await listDeployOrders(params)
    tableData.value = res?.data?.list || []
    pagination.value.total = res?.data?.total || 0
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.value.page = 1
  fetchList()
}

function reset() {
  searchForm.value = { auditStatus: undefined, deployStatus: undefined, dateRange: [] }
  pagination.value.page = 1
  fetchList()
}

// 操作
function getOperations(row) {
  if (row.auditStatus === 0) return [{ label: '审核', action: 'audit', type: 'primary' }]
  if (row.auditStatus === 1 && row.deployStatus === 0) return [{ label: '部署服务', action: 'deploy', type: 'primary' }]
  if (row.auditStatus === 1 && row.deployStatus === 1) return [{ label: '查看进度', action: 'progress', type: 'default' }]
  if (row.auditStatus === 1 && row.deployStatus === 3) return [{ label: '重新部署', action: 'reDeploy', type: 'warning' }]
  return []
}

function handleAction(row, op) {
  switch (op.action) {
    case 'audit':
      auditModalData.value = row
      auditModalVisible.value = true
      break
    case 'deploy':
      handleDeploy(row)
      break
    case 'reDeploy':
      handleReDeploy(row)
      break
    case 'progress':
      progressDrawerData.value = row
      progressDrawerVisible.value = true
      break
    case 'upgrade':
      upgradeModalData.value = row
      upgradeModalVisible.value = true
      break
    case 'upgradeProgress':
      upgradeProgressData.value = row
      upgradeProgressVisible.value = true
      break
  }
}

function handleDeploy(row) {
  modal.confirm({
    title: '提示',
    content: '确认部署服务？',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      await deployService({ orderId: row.id })
      message.success('服务部署已触发')
      fetchList()
    }
  })
}

function handleReDeploy(row) {
  modal.confirm({
    title: '提示',
    content: '确认重新部署？',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      await reDeployService({ orderId: row.id })
      message.success('重新部署已触发')
      fetchList()
    }
  })
}

function onAuditSuccess() {
  auditModalVisible.value = false
  fetchList()
}

function onUpgradeSuccess() {
  upgradeModalVisible.value = false
  fetchList()
}

// 格式化
const auditTagColor = (s) => ({ 0: 'blue', 1: 'success', 2: 'red' }[s] || 'default')
const deployTagColor = (s) => ({ 1: 'default', 2: 'success', 3: 'red', 4: 'default' }[s] || 'default')
const auditLabel = (s) => ({ 0: '待审核', 1: '已通过', 2: '已驳回' }[s] || s)
const deployLabel = (s) => ({ 1: '部署中', 2: '已完成', 3: '部署失败', 4: '升级中' }[s] || '--')
</script>

<template>
  <hm-container>
    <a-card>
    <!-- 筛选区 -->
    <a-form :model="searchForm" layout="inline">
      <a-form-item>
        <a-select v-model:value="searchForm.auditStatus" :options="auditStatusOptions" placeholder="请选择审核状态" allow-clear style="width: 130px" />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="searchForm.deployStatus" :options="deployStatusOptions" placeholder="请选择部署状态" allow-clear style="width: 130px" />
      </a-form-item>
      <a-form-item>
        <a-range-picker :placeholder="['提交开始时间', '提交结束时间']" v-model:value="searchForm.dateRange" value-format="YYYY-MM-DD" />
      </a-form-item>
      <a-form-item>
        <a-space>
          <a-button type="primary" @click="search"><template #icon><SearchOutlined /></template>查询</a-button>
          <a-button @click="reset"><template #icon><ReloadOutlined /></template>重置</a-button>
        </a-space>
      </a-form-item>
    </a-form>

    <!-- 表格 -->
    <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
      :pagination="tablePagination" :scroll="{ x: 1400 }" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'company'">
          <div>{{ record.companyName || record.companyId }}</div>
          <div class="sub-text">{{ record.companyId }}</div>
        </template>
        <template v-else-if="column.key === 'region'">{{ record.regionAreaName || record.regionAreaCode }}</template>
        <template v-else-if="column.key === 'maxDevices'">{{ (record.maxDevices / 10000).toLocaleString() }}</template>
        <template v-else-if="column.key === 'tier'">
          <a-popover v-if="record.configSnapshot?.tierName" trigger="hover" placement="right" :mouse-enter-delay="0.2">
            <template #content>
              <div class="config-tooltip">
                <div class="tooltip-title">服务器配置详情</div>
                <div class="tooltip-row"><span class="tl">总数量</span><span class="tv">{{ record.configSnapshot.totalCount }} 台</span></div>
                <div class="tooltip-row" v-if="record.configSnapshot.rds">
                  <span class="tl">RDS</span>
                  <div class="tv">
                    <div v-for="(part, i) in record.configSnapshot.rds.split(' ')" :key="i">{{ part }}</div>
                  </div>
                </div>
                <div v-if="record.configSnapshot.details?.length" class="tooltip-details">
                  <div class="tooltip-row"><span class="tl">实例清单</span></div>
                  <table class="mini-table">
                    <thead><tr><th>云主机类型</th><th>机型</th><th>规格</th><th>磁盘(G)</th><th>数量</th></tr></thead>
                    <tbody>
                      <tr v-for="(d, i) in record.configSnapshot.details" :key="i">
                        <td>{{ d.instanceCategory }}</td><td>{{ d.instanceType }}</td><td>{{ d.spec }}</td><td>{{ d.disk }}</td><td>{{ d.count }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </template>
            <span class="config-name-link">{{ record.configSnapshot.tierName }}</span>
          </a-popover>
          <span v-else>--</span>
        </template>
        <template v-else-if="column.key === 'platformCost'">
          {{ record.platformCost > 0 ? '¥ ' + record.platformCost.toFixed(2) : '--' }}
        </template>
        <template v-else-if="column.key === 'enterpriseCost'">
          {{ record.enterpriseCost > 0 ? '¥ ' + record.enterpriseCost.toFixed(2) : '--' }}
        </template>
        <template v-else-if="column.key === 'auditStatus'">
          <a-tooltip :title="record.rejectReason || ''" placement="top" :disabled="record.auditStatus !== 2 || !record.rejectReason">
            <a-tag :color="auditTagColor(record.auditStatus)">{{ auditLabel(record.auditStatus) }}</a-tag>
          </a-tooltip>
        </template>
        <template v-else-if="column.key === 'deployStatus'">
          <a-tag v-if="record.deployStatus || record.deployStatus === 0" :color="deployTagColor(record.deployStatus)">{{ deployLabel(record.deployStatus) }}</a-tag>
          <span v-else class="sub-text">--</span>
        </template>
        <template v-else-if="column.key === 'submitTime'">{{ formatUtcTime(record.submitTime) }}</template>
        <template v-else-if="column.key === 'action'">
          <a-button
            v-for="op in getOperations(record)"
            :key="op.action"
            type="link"
            size="small"
            :color="op.type === 'warning' ? 'gold' : undefined"
            @click="handleAction(record, op)"
          ><template #icon><SettingOutlined /></template>{{ op.label }}</a-button>
        </template>
      </template>
    </a-table>

    <AuditModal v-model:visible="auditModalVisible" :order="auditModalData" @success="onAuditSuccess" />
    <DeployProgressDrawer v-model:visible="progressDrawerVisible" :order="progressDrawerData" />
    <UpgradeModal v-model:visible="upgradeModalVisible" :order="upgradeModalData" @success="onUpgradeSuccess" />
    <UpgradeProgressDrawer v-model:visible="upgradeProgressVisible" :order="upgradeProgressData" @re-upgrade="(row) => { upgradeModalData = row; upgradeModalVisible = true }" />
      </a-card>
  </hm-container>
</template>

<style scoped>
.sub-text { font-size: 12px; color: #909399; }
.config-name-link { color: #409eff; cursor: pointer; border-bottom: 1px dashed #409eff; }
.config-name-link:hover { color: #66b1ff; }

/* tooltip 内容样式 */
.config-tooltip { font-size: 12px; line-height: 1.6; }
.config-tooltip .tooltip-title { font-weight: 600; font-size: 13px; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1px solid #ebeef5; }
.config-tooltip .tooltip-row { display: flex; margin-bottom: 3px; }
.config-tooltip .tooltip-row .tl { color: #909399; min-width: 50px; flex-shrink: 0; }
.config-tooltip .tooltip-row .tv { color: #303133; }
.config-tooltip .tooltip-details { margin-top: 6px; }
.config-tooltip .mini-table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 4px; }
.config-tooltip .mini-table th,
.config-tooltip .mini-table td { border: 1px solid #ebeef5; padding: 2px 4px; text-align: center; }
.config-tooltip .mini-table th { background: #f5f7fa; color: #606266; font-weight: 500; }
</style>
