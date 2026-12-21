<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { listPrivateDeployBills } from '@/api/finance/index.js'
import BillDrawer from '@/views/applicationService/privateDeployAudit/components/BillDrawer.vue'

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const searchForm = ref({
  companyName: '',
  companyId: '',
})

const columns = [
  { key: 'company', title: '需付企业', width: 200 },
  { key: 'region', title: '服务区域', width: 120 },
  { key: 'maxDevices', title: '最大设备数', width: 110, align: 'right' },
  { key: 'serverConfig', title: '服务器配置', width: 160 },
  { key: 'platformCost', title: '平台月租成本', width: 130, align: 'right' },
  { key: 'enterpriseCost', title: '企业月租需付', width: 150, align: 'right' },
  { key: 'action', title: '操作', width: 100, align: 'center', fixed: 'right' },
]

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (searchForm.value.companyName) params.companyName = searchForm.value.companyName
    if (searchForm.value.companyId) params.companyId = searchForm.value.companyId
    const res = await listPrivateDeployBills(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.total || 0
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
  searchForm.value = { companyName: '', companyId: '' }
  handleSearch()
}

function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  getList()
}

function fmtMoney(v) {
  if (v == null || v === '') return '--'
  return `¥ ${Number(v).toFixed(2)}`
}

// 未配商务：月租费成本比 = 0（未配置）
function isBizNotConfigured(record) {
  return (record.monthlyCostRate || 0) <= 0
}

// 查看账单抽屉
const billDrawerVisible = ref(false)
const billDrawerOrder = ref(null)
function openBill(row) {
  // BillDrawer 依赖 order.id 拉取账单，finance 行字段为 orderId，这里做一次映射
  billDrawerOrder.value = {
    id: row.orderId,
    orderId: row.orderId,
    companyId: row.companyId,
    companyName: row.companyName,
    maxDevices: row.maxDevices,
    platformCost: row.platformCost,
    enterpriseCost: row.enterpriseCost,
    configSnapshot: row.configSnapshot,
  }
  billDrawerVisible.value = true
}

getList()
</script>

<template>
  <hm-container>
    <a-card>
      <div class="text-18 font-600 mb-16">私有部署账单</div>

      <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
        <a-form-item>
          <a-input v-model:value="searchForm.companyName" placeholder="请输入企业名称" allow-clear style="width: 200px;" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="searchForm.companyId" placeholder="请输入企业 ID" allow-clear style="width: 200px;" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch">
              <template #icon><SearchOutlined /></template>查询
            </a-button>
            <a-button @click="handleReset">
              <template #icon><ReloadOutlined /></template>重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="orderId"
        :pagination="tablePagination" :scroll="{ x: 1100 }" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'company'">
            <div>{{ record.companyName || '-' }}</div>
            <div class="text-12" style="color: #909399;">ID: {{ record.companyId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'region'">{{ record.regionAreaName || record.regionAreaCode || '--' }}</template>
          <template v-else-if="column.key === 'maxDevices'">{{ record.maxDevices?.toLocaleString() || '--' }}</template>
          <template v-else-if="column.key === 'serverConfig'">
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
          <template v-else-if="column.key === 'platformCost'">{{ fmtMoney(record.platformCost) }}</template>
          <template v-else-if="column.key === 'enterpriseCost'">
            <div v-if="isBizNotConfigured(record)">
              <span style="color: #909399;">¥ 0.00</span>
              <a-tag color="error" style="margin-left: 4px;">未配商务</a-tag>
            </div>
            <span v-else>{{ fmtMoney(record.enterpriseCost) }}</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="openBill(record)">查看账单</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <BillDrawer v-model:visible="billDrawerVisible" :order="billDrawerOrder" />
  </hm-container>
</template>

<style scoped>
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
