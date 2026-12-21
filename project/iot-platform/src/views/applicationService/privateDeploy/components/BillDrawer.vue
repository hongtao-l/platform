<script setup>
import { ref, watch, computed } from 'vue'
import { DownloadOutlined } from '@antdv-next/icons'
import { getMyMonthlyFees, exportMyMonthlyFees } from '@/api/applicationService/privateDeploy.js'
import { listAdditionalFees, exportAdditionalFees } from '@/api/applicationService/privateDeployAudit.js'
import { saveAs } from '@/utils/download.js'
import dayjs from 'dayjs'

const props = defineProps({
  visible: { type: Boolean, default: false },
  order: { type: Object, default: null }
})
const emit = defineEmits(['update:visible'])

const activeTab = ref('monthly')
const billTabItems = [
  { key: 'monthly', label: '基础配置账单' },
  { key: 'elastic', label: '弹性账单' },
]
const monthlyData = ref([])
const monthlyLoading = ref(false)
const monthlyTotal = ref(0)
const monthlyPayableTotal = ref(0)
const monthlyPageNo = ref(1)
const monthlyPageSize = ref(10)
const elasticData = ref([])
const elasticLoading = ref(false)
const elasticTotal = ref(0)
const elasticPayableTotal = ref(0)
const elasticPageNo = ref(1)
const elasticPageSize = ref(10)
const elasticDateRange = ref([])

const monthlyColumns = [
  { key: 'billNo', title: '账单编号', dataIndex: 'billNo', width: 160 },
  { key: 'yearMonth', title: '结算月份', dataIndex: 'yearMonth', width: 120 },
  { key: 'billDate', title: '出账日', width: 110 },
  { key: 'deviceCount', title: '设备数', width: 90, align: 'right' },
  { key: 'serverConfig', title: '服务器配置', width: 240 },
  { key: 'serviceDays', title: '服务时长', width: 90, align: 'center' },
  { key: 'enterpriseCostMonthly', title: '企业需付/月', width: 130, align: 'right' },
  { key: 'payableAmount', title: '应付金额', width: 130, align: 'right' },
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

const monthlyPagination = computed(() => ({
  current: monthlyPageNo.value,
  pageSize: monthlyPageSize.value,
  total: monthlyTotal.value,
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 条`,
}))

const elasticPagination = computed(() => ({
  current: elasticPageNo.value,
  pageSize: elasticPageSize.value,
  total: elasticTotal.value,
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 条`,
}))

watch(() => props.visible, (val) => {
  if (val && props.order) {
    activeTab.value = 'monthly'
    monthlyPageNo.value = 1
    elasticPageNo.value = 1
    elasticDateRange.value = []
    fetchMonthly()
    fetchElastic()
  }
})

function handleMonthlyTableChange(pager) {
  monthlyPageNo.value = pager.current
  if (pager.pageSize && pager.pageSize !== monthlyPageSize.value) monthlyPageSize.value = pager.pageSize
  fetchMonthly()
}

function handleElasticTableChange(pager) {
  elasticPageNo.value = pager.current
  if (pager.pageSize && pager.pageSize !== elasticPageSize.value) elasticPageSize.value = pager.pageSize
  fetchElastic()
}

async function fetchMonthly() {
  monthlyLoading.value = true
  try {
    const res = await getMyMonthlyFees({ orderId: props.order.id, pageNo: monthlyPageNo.value, pageSize: monthlyPageSize.value })
    monthlyData.value = res?.data?.list || []
    monthlyTotal.value = res?.data?.total || 0
    monthlyPayableTotal.value = res?.data?.payableTotal || 0
  } finally {
    monthlyLoading.value = false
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
    const res = await exportMyMonthlyFees({ orderId: props.order.id })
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
</script>

<template>
  <a-drawer :open="visible" title="查看账单" :size="860" @close="emit('update:visible', false)" destroy-on-hidden>
    <a-tabs v-model:active-key="activeTab" :items="billTabItems">
      <template #contentRender="{ item }">
        <template v-if="item.key === 'monthly'">
          <div class="toolbar">
            <a-button size="small" @click="handleExportMonthly">
              <template #icon><DownloadOutlined /></template>导出列表
            </a-button>
          </div>
          <a-table :data-source="monthlyData" :columns="monthlyColumns" :loading="monthlyLoading" size="small"
            :pagination="monthlyTotal > monthlyPageSize ? monthlyPagination : false" :scroll="{ x: 900 }" row-key="id"
            @change="handleMonthlyTableChange">
            <template #emptyText>
              <a-empty v-if="!monthlyLoading" description="暂无费用数据" :styles="{ image: { height: '60px' } }" />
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
              <template v-else-if="column.key === 'enterpriseCostMonthly'">¥ {{ (record.enterpriseCostMonthly || 0).toFixed(2) }}</template>
              <template v-else-if="column.key === 'payableAmount'"><strong>¥ {{ (record.payableAmount || 0).toFixed(2) }}</strong></template>
            </template>
          </a-table>
          <div v-if="!monthlyLoading && monthlyData.length > 0" class="bill-total">
            基础配置累计应付：<strong class="amount-highlight">¥ {{ monthlyPayableTotal.toFixed(2) }}</strong>
          </div>
        </template>

        <template v-else-if="item.key === 'elastic'">
          <div class="elastic-filter">
            <span class="elastic-filter__label">出账日区间</span>
            <a-range-picker v-model:value="elasticDateRange" value-format="YYYY-MM-DD" @change="onElasticRangeChange" />
            <a-button class="elastic-filter__export" size="small" @click="handleExportElastic">
              <template #icon><DownloadOutlined /></template>导出列表
            </a-button>
          </div>
          <a-table :data-source="elasticData" :columns="elasticColumns" :loading="elasticLoading" size="small"
            :pagination="elasticTotal > elasticPageSize ? elasticPagination : false" :scroll="{ x: 850 }" row-key="id"
            @change="handleElasticTableChange" style="margin-top: 12px">
            <template #emptyText>
              <a-empty v-if="!elasticLoading" description="暂无弹性账单" :styles="{ image: { height: '60px' } }" />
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
        </template>
      </template>
    </a-tabs>
  </a-drawer>
</template>

<style scoped>
.sc-line { margin-bottom: 2px; }
.sc-rds { color: #606266; margin-top: 1px; }
.bill-total { text-align: right; margin-top: 12px; font-size: 14px; color: #606266; }
.additional-total { text-align: right; margin-top: 12px; font-size: 14px; color: #606266; }
.amount-highlight { color: #409eff; }
.elastic-filter { display: flex; align-items: center; gap: 12px; }
.elastic-filter__label { font-size: 14px; color: #606266; }
.elastic-filter__export { margin-left: auto; }
.toolbar { display: flex; justify-content: flex-end; margin-bottom: 12px; }
</style>
