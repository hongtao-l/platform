<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-form :model="queryParams" ref="queryFormRef" layout="inline">
        <a-form-item name="orderId">
          <a-input v-model:value="queryParams.orderId" placeholder="请输入订单编号" allow-clear class="w-180" />
        </a-form-item>
        <a-form-item name="packageName">
          <a-input v-model:value="queryParams.packageName" placeholder="请输入套餐名称" allow-clear class="w-180" />
        </a-form-item>
        <a-form-item name="licence">
          <a-input v-model:value="queryParams.licence" placeholder="请输入License" allow-clear class="w-180" />
        </a-form-item>
        <a-form-item name="iccid">
          <a-input v-model:value="queryParams.iccid" placeholder="请输入ICCID" allow-clear class="w-180" />
        </a-form-item>
        <a-form-item name="payAccount">
          <a-input v-model:value="queryParams.payAccount" placeholder="请输入用户ID" allow-clear class="w-180" />
        </a-form-item>
        <a-form-item name="payState">
          <a-select placeholder="请选择订单状态" v-model:value="queryParams.payState" allow-clear class="min-w-140" :options="payStateOptions" />
        </a-form-item>
        <a-form-item name="corpCode">
          <a-space-compact>
            <a-select v-model:value="queryParams.corpType" style="width: 120px" :options="corpTypeOptions"
              @change="queryParams.corpCode = ''" />
            <a-select v-if="queryParams.corpType === '1'" v-model:value="queryParams.corpCode" style="width: 220px"
              allow-clear show-search placeholder="请选择设备企业"
              :option-filter-prop="['label', 'value']" :options="deptOptions" />
            <a-input v-else v-model:value="queryParams.corpCode" style="width: 220px" placeholder="请输入设备企业ID" allow-clear />
          </a-space-compact>
        </a-form-item>
        <a-form-item name="cardDeptCode">
          <a-space-compact>
            <a-select v-model:value="queryParams.cardDeptType" style="width: 140px" :options="cardDeptTypeOptions"
              @change="queryParams.cardDeptCode = ''" />
            <a-select v-if="queryParams.cardDeptType === '1'" v-model:value="queryParams.cardDeptCode" style="width: 200px"
              allow-clear show-search placeholder="请选择4G卡企业"
              :option-filter-prop="['label', 'value']" :options="cardCorpOptions" />
            <a-input v-else v-model:value="queryParams.cardDeptCode" style="width: 200px" placeholder="请输入4G卡企业ID" allow-clear />
          </a-space-compact>
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="payTime" style="width: 260px" separator="-"
            :placeholder="['支付开始时间', '支付结束时间']" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="refundTime" style="width: 260px" separator="-"
            :placeholder="['退款开始时间', '退款结束时间']" />
        </a-form-item>
        <a-form-item>
          <a-space :size="8">
            <a-button type="primary" @click="handleQuery"><template #icon><SearchOutlined /></template>查询</a-button>
            <a-button @click="resetQuery"><template #icon><ReloadOutlined /></template>重置</a-button>
            <a-button v-hasPermi="'order:old:4g:export'" @click="handleExport"><template #icon><DownloadOutlined /></template>导出</a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :loading="loading" :columns="columns" bordered
        row-key="orderId" :scroll="{ x: 1500 }" :pagination="tablePagination" class="mt-16" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            <span>{{ (queryParams.pageNum - 1) * queryParams.pageSize + index + 1 }}</span>
          </template>
          <template v-else-if="column.key === 'packageName'">
            <div>{{ record.packageName }}</div>
            <div class="text-12 color-#999">{{ record.packageId }}</div>
          </template>
          <template v-else-if="column.key === 'corpName'">
            <div>{{ record.corpName || '-' }}</div>
            <div class="text-12 color-#999">{{ record.corpCode || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'cardDeptName'">
            <div>{{ record.cardDeptName }}</div>
            <div class="text-12 color-#999">{{ record.cardDeptCode }}</div>
          </template>
        </template>
      </a-table>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from '@antdv-next/icons'
import { saveAs } from '@/utils/download'
import { getFlowList, getFlowMenu, exportFlowList } from '../api/financialform'

const { message } = App.useApp()

const queryFormRef = ref(null)
const deptList = ref([])
const deptOptions = ref([])
const cardCorpList = ref([])
const cardCorpOptions = ref([])
const payTime = ref(null)
const refundTime = ref(null)

const queryParams = reactive({
  pageNum: 1, pageSize: 10, corpType: '1', cardDeptType: '1',
  orderId: '', packageName: '', licence: '', iccid: '', payAccount: '', payState: '', corpCode: '', cardDeptCode: '',
})

const loading = ref(false)
const tableData = ref([])
const total = ref(0)

const payStateOptions = [
  { label: '已支付', value: 'SUCCESS' },
  { label: '已退款', value: 'REFUND' },
]
const corpTypeOptions = [
  { value: '1', label: '设备企业' },
  { value: '2', label: '设备企业ID' },
]
const cardDeptTypeOptions = [
  { value: '1', label: '4G卡企业' },
  { value: '2', label: '4G卡企业ID' },
]

function fetchDeptMenu() { getFlowMenu({ columnName: 'deptName' }).then((res) => { deptList.value = res.data; deptOptions.value = res.data }) }
function fetchCardCorpMenu() { getFlowMenu({ columnName: 'cardDeptName' }).then((res) => { cardCorpList.value = res.data; cardCorpOptions.value = res.data }) }

function buildParams() {
  return {
    ...queryParams,
    payTimeMin: Array.isArray(payTime.value) && payTime.value[0] ? dayjs(payTime.value[0]).format('YYYY-MM-DD') : '',
    payTimeMax: Array.isArray(payTime.value) && payTime.value[1] ? dayjs(payTime.value[1]).format('YYYY-MM-DD') : '',
    refundTimeMin: Array.isArray(refundTime.value) && refundTime.value[0] ? dayjs(refundTime.value[0]).format('YYYY-MM-DD') : '',
    refundTimeMax: Array.isArray(refundTime.value) && refundTime.value[1] ? dayjs(refundTime.value[1]).format('YYYY-MM-DD') : '',
  }
}

function getList() {
  loading.value = true
  getFlowList(buildParams()).then((res) => { tableData.value = res.rows || []; total.value = res.total; loading.value = false })
}

function handleQuery() { queryParams.pageNum = 1; getList() }
function resetQuery() {
  payTime.value = null
  refundTime.value = null
  queryFormRef.value?.resetFields()
  handleQuery()
}

async function handleExport() {
  try {
    const blob = await exportFlowList(buildParams())
    saveAs(blob, `4G流量订单_${dayjs().format('YYYY-MM-DD')}.xlsx`)
  } catch (e) { message.error('导出失败') }
}

const tablePagination = computed(() => ({
  current: queryParams.pageNum,
  pageSize: queryParams.pageSize,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  queryParams.pageNum = pager.current
  queryParams.pageSize = pager.pageSize
  getList()
}

const columns = [
  { title: '序号', key: 'index', width: 80, align: 'center' },
  { title: '订单编号', dataIndex: 'orderId', key: 'orderId', width: 200, align: 'center', ellipsis: true },
  { title: '套餐信息', key: 'packageName', width: 160, align: 'center' },
  { title: '卡商', dataIndex: 'cardCorp', key: 'cardCorp', align: 'center', ellipsis: true },
  { title: 'License', dataIndex: 'licence', key: 'licence', width: 160, align: 'center', ellipsis: true },
  { title: 'ICCID', dataIndex: 'iccid', key: 'iccid', width: 160, align: 'center', ellipsis: true },
  { title: '设备企业', key: 'corpName', width: 140, align: 'center' },
  { title: '4G卡企业', key: 'cardDeptName', width: 140, align: 'center' },
  { title: '订单状态', dataIndex: 'payState', key: 'payState', width: 100, align: 'center' },
  { title: '支付时间', dataIndex: 'payTime', key: 'payTime', width: 160, align: 'center', ellipsis: true },
  { title: '退款时间', dataIndex: 'refundTime', key: 'refundTime', width: 160, align: 'center', ellipsis: true },
  { title: '支付通道', dataIndex: 'directIncomePlatform', key: 'directIncomePlatform', align: 'center', ellipsis: true },
  { title: '支付币种', dataIndex: 'currencyType', key: 'currencyType', width: 100, align: 'center' },
  { title: '支付金额', dataIndex: 'payAmount', key: 'payAmount', width: 100, align: 'center' },
  { title: '用户ID', dataIndex: 'payAccount', key: 'payAccount', width: 160, align: 'center', ellipsis: true },
]

onMounted(() => { fetchDeptMenu(); fetchCardCorpMenu(); getList() })
</script>
