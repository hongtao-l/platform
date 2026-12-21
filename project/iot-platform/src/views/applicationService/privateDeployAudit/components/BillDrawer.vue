<script setup>
import { ref, watch, computed } from 'vue'
import { DownloadOutlined } from '@antdv-next/icons'
import { getBillDetail, listAdditionalFees, exportBillDetail, exportAdditionalFees } from '@/api/applicationService/privateDeployAudit.js'
import { saveAs } from '@/utils/download.js'
import dayjs from 'dayjs'

const props = defineProps({
  visible: { type: Boolean, default: false },
  order: { type: Object, default: null }
})
const emit = defineEmits(['update:visible', 'refresh'])

const activeTab = ref('monthly')
const billTabItems = [
  { key: 'monthly', label: '基础配置账单' },
  { key: 'elastic', label: '弹性账单' },
]

// 基础配置账单
const data = ref([])
const loading = ref(false)
const total = ref(0)
const payableTotal = ref(0)
const pageNo = ref(1)
const pageSize = ref(10)

// 弹性账单
const elasticData = ref([])
const elasticTotal = ref(0)
const elasticPayableTotal = ref(0)
const elasticLoading = ref(false)
const elasticPageNo = ref(1)
const elasticPageSize = ref(10)
const elasticDateRange = ref([])

watch(() => props.visible, (val) => {
  if (val && props.order) {
    activeTab.value = 'monthly'
    pageNo.value = 1
    elasticPageNo.value = 1
    elasticDateRange.value = []
    fetchData()
    fetchElastic()
  }
})

async function fetchData() {
  loading.value = true
  try {
    const res = await getBillDetail({ orderId: props.order.id, pageNo: pageNo.value, pageSize: pageSize.value })
    data.value = res?.data?.list || []
    total.value = res?.data?.total || 0
    payableTotal.value = res?.data?.payableTotal || 0
  } finally {
    loading.value = false
  }
}

async function fetchElastic() {
  elasticLoading.value = true
  try {
    const params = { orderId: props.order.id, pageNo: elasticPageNo.value, pageSize: elasticPageSize.value }
    if (elasticDateRange.value && elasticDateRange.value.length === 2) {
      params.startDate = elasticDateRange.value[0]
      params.endDate = elasticDateRange.value[1]
    }
    const res = await listAdditionalFees(params)
    elasticData.value = res?.data?.list || []
    elasticTotal.value = res?.data?.total || 0
    elasticPayableTotal.value = res?.data?.payableTotal || 0
  } finally {
    elasticLoading.value = false
  }
}

function handleMonthlyPageChange(page) {
  pageNo.value = page
  fetchData()
}

function handleElasticPageChange(page) {
  elasticPageNo.value = page
  fetchElastic()
}

function onElasticRangeChange() {
  elasticPageNo.value = 1
  fetchElastic()
}

function buildElasticParams() {
  const params = { orderId: props.order.id }
  if (elasticDateRange.value && elasticDateRange.value.length === 2) {
    params.startDate = elasticDateRange.value[0]
    params.endDate = elasticDateRange.value[1]
  }
  return params
}

async function handleExportMonthly() {
  try {
    const res = await exportBillDetail({ orderId: props.order.id })
    saveAs(res, `月度账单_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  } catch (e) {
    console.error('导出月度账单失败:', e)
  }
}

async function handleExportElastic() {
  try {
    const res = await exportAdditionalFees(buildElasticParams())
    saveAs(res, `弹性账单_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  } catch (e) {
    console.error('导出弹性账单失败:', e)
  }
}

function parseServerConfig(raw) {
  if (!raw) return null
  if (typeof raw === 'string') {
    try { return JSON.parse(raw) } catch { return null }
  }
  return raw
}

const headerItems = computed(() => [
  { key: 'companyName', label: '需付企业', content: props.order?.companyName || props.order?.companyId },
  { key: 'maxDevices', label: '当前设备数', content: props.order?.maxDevices?.toLocaleString() },
  { key: 'serverConfig', label: '服务器配置', content: props.order?.configSnapshot?.tierName || '--' },
  { key: 'platformCost', label: '当前平台月租成本', content: `¥ ${(props.order?.platformCost || 0).toFixed(2)}` },
  { key: 'enterpriseCost', label: '当前企业月租需付', content: `¥ ${(props.order?.enterpriseCost || 0).toFixed(2)}` },
])

const monthlyColumns = [
  { key: 'billNo', title: '账单编号', dataIndex: 'billNo', width: 160 },
  { key: 'yearMonth', title: '结算月份', dataIndex: 'yearMonth', width: 120 },
  { key: 'billDate', title: '出账日', dataIndex: 'billDate', width: 110 },
  { key: 'deviceCount', title: '设备数', dataIndex: 'deviceCount', width: 90, align: 'right' },
  { key: 'serverConfig', title: '服务器配置', width: 240 },
  { key: 'serviceDays', title: '服务时长', width: 74, align: 'center' },
  { key: 'platformCostMonthly', title: '平台成本/月', dataIndex: 'platformCostMonthly', width: 130, align: 'right' },
  { key: 'enterpriseCostMonthly', title: '企业需付/月', dataIndex: 'enterpriseCostMonthly', width: 130, align: 'right' },
  { key: 'payableAmount', title: '应付金额', dataIndex: 'payableAmount', width: 130, align: 'right' },
]

const elasticColumns = [
  { key: 'billNo', title: '账单编号', dataIndex: 'billNo', width: 160 },
  { key: 'billDate', title: '出账日', dataIndex: 'billDate', width: 110 },
  { key: 'feeItemName', title: '费用项', dataIndex: 'feeItemName', width: 140 },
  { key: 'costPerUnit', title: '成本单价', dataIndex: 'costPerUnit', width: 120, align: 'right' },
  { key: 'usage', title: '用量', dataIndex: 'usage', width: 120, align: 'right' },
  { key: 'usageUnit', title: '用量单位', dataIndex: 'usageUnit', width: 100, align: 'center' },
  { key: 'platformCost', title: '平台成本', dataIndex: 'platformCost', width: 120, align: 'right' },
  { key: 'enterpriseCost', title: '企业需付', dataIndex: 'enterpriseCost', width: 120, align: 'right' },
  { key: 'remark', title: '备注', dataIndex: 'remark', width: 120 },
]
</script>

<template>
  <a-drawer :open="visible" title="费用账单" :size="1000" @close="emit('update:visible', false)" destroy-on-hidden>
    <div v-if="order" class="bill-header">
      <a-descriptions :items="headerItems" :column="2" bordered size="small" />
    </div>

    <a-tabs v-model:active-key="activeTab" :items="billTabItems">
      <template #contentRender="{ item }">
        <!-- 基础配置账单 -->
        <template v-if="item.key === 'monthly'">
          <div class="toolbar">
            <a-button size="small" @click="handleExportMonthly">
              <template #icon><DownloadOutlined /></template>导出列表
            </a-button>
          </div>

          <a-table :data-source="data" :columns="monthlyColumns" :loading="loading" :pagination="false"
            :scroll="{ x: 1100 }" style="margin-top: 12px" row-key="id" size="small">
            <template #emptyText>
              <a-empty v-if="!loading" description="暂无费用数据" :styles="{ padding: '40px 0' }" />
            </template>
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'billDate'">{{ record.billDate || '--' }}</template>
              <template v-else-if="column.key === 'deviceCount'">{{ record.deviceCount?.toLocaleString() || '--' }}</template>
              <template v-else-if="column.key === 'serverConfig'">
                <template v-if="parseServerConfig(record.serverConfig)?.rds">
                  <div class="sc-rds">{{ parseServerConfig(record.serverConfig).rds }}</div>
                </template>
                <span v-else>--</span>
              </template>
              <template v-else-if="column.key === 'serviceDays'">{{ record.serviceDays || '--' }}/{{ record.totalDays || '--' }} 天</template>
              <template v-else-if="column.key === 'platformCostMonthly'">¥ {{ (record.platformCostMonthly || 0).toFixed(2) }}</template>
              <template v-else-if="column.key === 'enterpriseCostMonthly'">¥ {{ (record.enterpriseCostMonthly || 0).toFixed(2) }}</template>
              <template v-else-if="column.key === 'payableAmount'">
                <strong class="amount-highlight">¥ {{ (record.payableAmount || 0).toFixed(2) }}</strong>
              </template>
            </template>
          </a-table>
          <div v-if="!loading && data.length > 0" class="bill-total">
            基础配置累计应付：<strong class="amount-highlight">¥ {{ payableTotal.toFixed(2) }}</strong>
          </div>
          <a-pagination
            v-if="total > pageSize"
            style="margin-top: 12px; justify-content: flex-end"
            :total="total" :page-size="pageSize" :current="pageNo" :show-size-changer="false"
            @change="handleMonthlyPageChange" />
        </template>

        <!-- 弹性账单 -->
        <template v-else-if="item.key === 'elastic'">
          <div class="elastic-filter">
            <span class="elastic-filter__label">出账日区间</span>
            <a-range-picker v-model:value="elasticDateRange" value-format="YYYY-MM-DD" @change="onElasticRangeChange" />
            <a-button class="elastic-filter__export" size="small" @click="handleExportElastic">
              <template #icon><DownloadOutlined /></template>导出列表
            </a-button>
          </div>
          <a-table :data-source="elasticData" :columns="elasticColumns" :loading="elasticLoading"
            :pagination="false" :scroll="{ x: 850 }" style="margin-top: 12px" row-key="id" size="small">
            <template #emptyText>
              <a-empty v-if="!elasticLoading" description="暂无弹性账单" :styles="{ padding: '40px 0' }" />
            </template>
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'billDate'">{{ record.billDate || '--' }}</template>
              <template v-else-if="column.key === 'costPerUnit'">¥ {{ (record.costPerUnit || 0).toFixed(4) }}</template>
              <template v-else-if="column.key === 'usage'">{{ (record.usage || 0).toFixed(4) }}</template>
              <template v-else-if="column.key === 'platformCost'">¥ {{ (record.platformCost || 0).toFixed(2) }}</template>
              <template v-else-if="column.key === 'enterpriseCost'">¥ {{ (record.enterpriseCost || 0).toFixed(2) }}</template>
              <template v-else-if="column.key === 'remark'">{{ record.remark || '--' }}</template>
            </template>
          </a-table>
          <div v-if="elasticData.length > 0" class="additional-total">
            弹性账单合计：<strong>¥ {{ elasticPayableTotal.toFixed(2) }}</strong>
          </div>
          <a-pagination
            v-if="elasticTotal > elasticPageSize"
            style="margin-top: 12px; justify-content: flex-end"
            :total="elasticTotal" :page-size="elasticPageSize" :current="elasticPageNo" :show-size-changer="false"
            @change="handleElasticPageChange" />
        </template>
      </template>
    </a-tabs>
  </a-drawer>
</template>

<style scoped>
.bill-header { margin-bottom: 12px; }
.toolbar { display: flex; justify-content: flex-end; margin-bottom: 12px; }
.server-config-cell { font-size: 13px; line-height: 1.6; }
.sc-line { white-space: nowrap; margin-bottom: 2px; }
.sc-rds { color: #606266; margin-top: 1px; }
.bill-total { text-align: right; margin-top: 12px; font-size: 14px; color: #606266; }
.amount-highlight { color: #409eff; }
.additional-total { text-align: right; margin-top: 12px; font-size: 14px; color: #606266; }
.elastic-filter { display: flex; align-items: center; gap: 12px; }
.elastic-filter__label { font-size: 14px; color: #606266; }
.elastic-filter__export { margin-left: auto; }
</style>
