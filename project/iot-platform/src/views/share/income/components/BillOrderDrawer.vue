<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import { getShareIncomeOrderList, exportShareIncomeOrders } from '@/api/share/income.js'
import { saveAs } from '@/utils/download'
import { formatBillFeeRateDisplay } from '@/utils/index.js'
import { channelKV } from '@/views/applicationService/merchant/enmu.js'
import dayjs from 'dayjs'
import { SearchOutlined, DownloadOutlined, CopyOutlined, ReloadOutlined } from '@antdv-next/icons'
const { message } = App.useApp()

const props = defineProps({
  /** 当前账单分组行数据（来自 /profitShare/bill/list 的 item） */
  bill: { type: Object, default: null },
})

const visible = defineModel({ type: Boolean, default: false })

// ── 账单摘要 ──
const drawerTitle = computed(() => {
  if (!props.bill) return '分润收益详情'
  const sn = props.bill.serialNumbers
  if (!sn) return '分润收益详情'
  const snList = sn.split(',')
  if (snList.length <= 2) return `分润收益详情 - ${sn}`
  return `分润收益详情 - ${snList[0]}, ${snList[1]}...等${snList.length}个批次`
})

const amountDisplay = computed(() => {
  const row = props.bill
  if (!row) return '—'
  const parts = []
  if (row.amountCny != null) parts.push(`¥ ${(Number(row.amountCny) / 100).toFixed(2)}`)
  if (row.amountUsd != null) parts.push(`$ ${(Number(row.amountUsd) / 100).toFixed(2)}`)
  return parts.length ? parts.join('  ') : '—'
})

// ── 账单摘要 items（:items 数组写法） ──
const summaryItems = computed(() => [
  {
    key: 'company',
    label: '分润上级',
    content: props.bill?.companyName || '—',
  },
  { key: 'date', label: '账单日期', content: props.bill?.date || '—' },
  { key: 'amount', label: '分润总额', content: amountDisplay.value },
])

// ── 订单列表 ──
const queryForm = ref({ orderId: '' })
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

const columns = [
  {
    key: 'orderId', title: '订单编号', width: 160,
    customRender: ({ record }) => record.orderId || '—',
  },
  { key: 'license', title: 'License', dataIndex: 'license', width: 120 },
  { key: 'serialNumber', title: '分润批次', dataIndex: 'serialNumber', width: 160, align: 'center' },
  { key: 'package', title: '套餐信息', width: 180 },
  { key: 'serviceCategoryName', title: '服务分类', dataIndex: 'serviceCategoryName', width: 120, align: 'center' },
  { key: 'currency', title: '币种', width: 80, align: 'center' },
  { key: 'amount', title: '订单金额', width: 120, align: 'right' },
  { key: 'packageBaseFee', title: '套餐底价', width: 150, align: 'right' },
  { key: 'paymentChannel', title: '支付通道', width: 120, align: 'center' },
  { key: 'paymentFeeRate', title: '支付费率', width: 140, align: 'center' },
  { key: 'paymentFee', title: '支付手续费', width: 120, align: 'right' },
  { key: 'shareRate', title: '分润比例', width: 100, align: 'center' },
  { key: 'shareAmount', title: '分润金额', width: 120, align: 'right' },
  { key: 'paymentTime', title: '支付时间（UTC）', width: 180 },
  { key: 'outTradeNo', title: '支付单号', dataIndex: 'outTradeNo', width: 180 },
  { key: 'appInfo', title: 'App信息', width: 200 },
  { key: 'refundTime', title: '退款时间', width: 180 },
]

// ── 表格分页 ──
function handlePageChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  getOrderList()
}

function handleSearch() {
  page.value = 1
  getOrderList()
}

function handleReset() {
  queryForm.value = { orderId: '' }
  page.value = 1
  getOrderList()
}

async function getOrderList() {
  if (!props.bill || !props.bill.billIds) return
  loading.value = true
  try {
    const params = {
      billIds: props.bill.billIds,
      page: page.value,
      pageSize: pageSize.value,
    }
    if (queryForm.value.orderId) params.orderId = queryForm.value.orderId
    const res = await getShareIncomeOrderList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

// ── 导出 ──
const exporting = ref(false)

async function handleExport() {
  if (!props.bill || !props.bill.billIds) return
  exporting.value = true
  try {
    const params = {}
    if (queryForm.value.orderId) params.orderId = queryForm.value.orderId
    const blob = await exportShareIncomeOrders(props.bill.billIds, params)
    const sn = props.bill.serialNumbers ? props.bill.serialNumbers.split(',')[0] : props.bill.billIds
    saveAs(blob, `分润账单订单列表-${sn}.xlsx`)
  } catch {
    // handled by request interceptor
  } finally {
    exporting.value = false
  }
}

// ── 复制 ──
const { copy: clipboardCopy } = useClipboard({ legacy: true })
function copyText(text) {
  clipboardCopy(text).then(() => {
    message.success('已复制')
  })
}

// 格式化时间戳（UTC）
function formatTime(ts) {
  if (!ts) return '—'
  return dayjs.unix(ts).utc().format('YYYY-MM-DD HH:mm:ss')
}

// 格式化退款时间字符串
function formatRefundTime(str) {
  if (!str) return '—'
  return dayjs(str).utc().format('YYYY-MM-DD HH:mm:ss')
}

// 打开时加载数据
watch(visible, (val) => {
  if (val && props.bill) {
    queryForm.value = { orderId: '' }
    page.value = 1
    getOrderList()
  }
})
</script>

<template>
  <a-drawer v-model:open="visible" :title="drawerTitle" :size="'65%'" destroy-on-hidden>
    <template v-if="bill">
      <!-- 账单摘要信息 -->
      <a-descriptions :items="summaryItems" :column="2" bordered class="mb-20">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'company'">
            {{ bill.companyName || '—' }}
            <span v-if="bill.companyId" class="color-#999">（{{ bill.companyId }}）</span>
          </template>
        </template>
      </a-descriptions>

      <!-- 订单列表标题 -->
      <h4 class="mb-12 font-600">订单列表（{{ total }} 笔）</h4>

      <!-- 搜索表单 -->
      <a-form layout="inline" class="mb-12" @submit.prevent>
        <a-form-item>
          <a-input
            v-model:value="queryForm.orderId"
            placeholder="订单编号"
            allow-clear
            style="width: 160px"
          />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch">
              <template #icon><SearchOutlined /></template>查询
            </a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
        <a-form-item class="ml-auto">
          <a-button @click="handleExport" :loading="exporting">
            <template #icon><DownloadOutlined /></template>导出
          </a-button>
        </a-form-item>
      </a-form>

      <!-- 订单表格 -->
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="orderId"
        :scroll="{ x: 1800 }" :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record }">
          <!-- 订单编号 -->
          <template v-if="column.key === 'orderId'">
            <div class="flex items-center gap-4">
              <span>{{ record.orderId || '—' }}</span>
              <CopyOutlined v-if="record.orderId" class="cursor-pointer color-#409eff"
                @click="copyText(record.orderId)" />
            </div>
          </template>
          <!-- License -->
          <template v-else-if="column.key === 'license'">
            {{ record.license || '—' }}
          </template>
          <!-- 分润批次 -->
          <template v-else-if="column.key === 'serialNumber'">
            {{ record.serialNumber || '—' }}
          </template>
          <!-- 套餐信息 -->
          <template v-else-if="column.key === 'package'">
            <div v-if="record.packageId">
              <div>{{ record.packageName || record.packageId }}</div>
              <div v-if="record.packageName" class="text-12px color-#999">{{ record.packageId }}</div>
            </div>
            <span v-else>—</span>
          </template>
          <!-- 服务分类 -->
          <template v-else-if="column.key === 'serviceCategoryName'">
            {{ record.serviceCategoryName || '—' }}
          </template>
          <!-- 币种 -->
          <template v-else-if="column.key === 'currency'">
            <a-tag v-if="record.currency" :color="record.currency === 'CNY' ? 'warning' : 'blue'">
              {{ record.currency }}
            </a-tag>
            <span v-else>—</span>
          </template>
          <!-- 订单金额 -->
          <template v-else-if="column.key === 'amount'">
            <span v-if="record.amount != null" class="font-600">
              <template v-if="record.currency === 'CNY'">¥ {{ (Number(record.amount) / 100).toFixed(2) }}</template>
              <template v-else-if="record.currency === 'USD'">$ {{ (Number(record.amount) / 100).toFixed(2) }}</template>
              <template v-else>{{ (Number(record.amount) / 100).toFixed(2) }}</template>
            </span>
            <span v-else>—</span>
          </template>
          <!-- 套餐底价 -->
          <template v-else-if="column.key === 'packageBaseFee'">
            <span v-if="record.packageBaseFeeCny != null || record.packageBaseFeeUsd != null">
              <template v-if="record.currency === 'CNY'">
                ¥ {{ (Number(record.packageBaseFeeCny) / 100).toFixed(2) }}
              </template>
              <template v-else-if="record.currency === 'USD'">
                $ {{ (Number(record.packageBaseFeeUsd) / 100).toFixed(2) }}
              </template>
            </span>
            <span v-else>—</span>
            <span v-if="record.packageBaseFeeRate != null && record.packageBaseFeeRate !== 0 && record.packageBaseFeeRate !== 100" class="color-#999 ml-4">
              * {{ record.packageBaseFeeRate }}%
            </span>
          </template>
          <!-- 支付通道 -->
          <template v-else-if="column.key === 'paymentChannel'">
            {{ channelKV[record.paymentChannel] || (record.paymentChannel ?? '—') }}
          </template>
          <!-- 支付费率 -->
          <template v-else-if="column.key === 'paymentFeeRate'">
            {{ formatBillFeeRateDisplay(record) }}
          </template>
          <!-- 支付手续费 -->
          <template v-else-if="column.key === 'paymentFee'">
            <span v-if="record.paymentFee != null">
              {{ record.currency === 'CNY' ? '¥' : '$' }} {{ (Number(record.paymentFee) / 100).toFixed(2) }}
            </span>
            <span v-else>—</span>
          </template>
          <!-- 分润比例 -->
          <template v-else-if="column.key === 'shareRate'">
            {{ record.shareRate != null ? `${record.shareRate}%` : '—' }}
          </template>
          <!-- 分润金额 -->
          <template v-else-if="column.key === 'shareAmount'">
            <span v-if="record.shareAmountCny != null || record.shareAmountUsd != null" class="font-600">
              <template v-if="record.currency === 'CNY'">¥ {{ (Number(record.shareAmountCny) / 100).toFixed(2) }}</template>
              <template v-else-if="record.currency === 'USD'">$ {{ (Number(record.shareAmountUsd) / 100).toFixed(2) }}</template>
            </span>
            <span v-else>—</span>
          </template>
          <!-- 支付时间 -->
          <template v-else-if="column.key === 'paymentTime'">
            {{ formatTime(record.paymentTime) }}
          </template>
          <!-- 支付单号 -->
          <template v-else-if="column.key === 'outTradeNo'">
            {{ record.outTradeNo || '—' }}
          </template>
          <!-- App信息 -->
          <template v-else-if="column.key === 'appInfo'">
            <div v-if="record.appGroupName">
              <div>{{ record.appGroupName }}</div>
              <div class="text-12px color-#999">{{ record.appId }}</div>
            </div>
            <span v-else>—</span>
          </template>
          <!-- 退款时间 -->
          <template v-else-if="column.key === 'refundTime'">
            {{ record.isRefund && record.refundTime ? formatRefundTime(record.refundTime) : '—' }}
          </template>
        </template>
      </a-table>
    </template>
  </a-drawer>
</template>

<style scoped>
</style>
