<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  getCsSeatOverview,
  purchaseCsSeat,
  retryCsSeatOrder,
  listCsSeatOrders,
  listCsTokenBills,
  getCsTokenBillDetail,
} from '@/api/customer/csBilling.js'
import { getAllAppWithPlatforms } from '@/api/app'
import { platformTypeKV } from '@/views/applicationService/merchant/enmu.js'

const { message } = App.useApp()
const activeTab = ref('bills')

const overview = reactive({ free: 0, monthly: 0, permanent: 0, frozen: 0, legacy: 0, used: 0, available: 0, nearestExpire: '' })

// AppID → 「应用名 - 平台」标签，避免账单列表只显示原始 AppID
const appLabels = ref({})

async function loadAppLabels() {
  try {
    const res = await getAllAppWithPlatforms()
    if (res.code !== 0 || !Array.isArray(res.data)) return
    const map = {}
    for (const app of res.data) {
      for (const p of app.platforms || []) {
        const id = p.appId ?? p.id
        if (!id) continue
        const platform = platformTypeKV[p.platformType]
        map[id] = platform ? `${app.appName} - ${platform}` : app.appName
      }
    }
    appLabels.value = map
  } catch {
    /* 应用列表加载失败时回退显示 AppID */
  }
}

function appLabel(id) {
  if (!id) return '—'
  return appLabels.value[id] || id
}

function money(v) {
  return `¥${(Number(v || 0) / 100).toFixed(2)}`
}
function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}
function deductText(s) {
  return { 0: '未扣款', 1: '扣款成功', 2: '扣款失败' }[s] ?? '-'
}
function deductColor(s) {
  return { 0: 'default', 1: 'green', 2: 'red' }[s] || 'default'
}
function orderStatusText(s) {
  return { 0: '待支付', 1: '已支付', 2: '已解锁', 3: '已取消', 4: '已退款' }[s] ?? '-'
}
function orderStatusColor(s) {
  return { 0: 'orange', 1: 'blue', 2: 'green', 3: 'default', 4: 'red' }[s] || 'default'
}

async function fetchOverview() {
  const res = await getCsSeatOverview({})
  if (res.code === 0 && res.data) Object.assign(overview, res.data)
}

// ---------------- Token 日账单 ----------------
const billLoading = ref(false)
const billList = ref([])
const billTotal = ref(0)
const billRange = ref([])
const billAppId = ref('')
const billDeduct = ref(undefined)
const billQuery = reactive({ page: 1, pageSize: 20 })

const billColumns = [
  { title: '账单日', dataIndex: 'billDate', key: 'billDate', width: 120 },
  { title: '应用', dataIndex: 'appId', key: 'appId', ellipsis: true },
  { title: '输入 Token', dataIndex: 'inputTokens', key: 'inputTokens', align: 'right' },
  { title: '输出 Token', dataIndex: 'outputTokens', key: 'outputTokens', align: 'right' },
  { title: '金额', dataIndex: 'totalAmount', key: 'totalAmount', align: 'right', width: 120 },
  { title: '扣款状态', key: 'deductStatus', width: 120 },
  { title: '扣款时间', key: 'deductTime', width: 170 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' },
]

async function fetchBills() {
  billLoading.value = true
  try {
    const data = {
      page: billQuery.page,
      pageSize: billQuery.pageSize,
      appId: billAppId.value || undefined,
      deductStatus: billDeduct.value,
    }
    if (billRange.value && billRange.value.length === 2) {
      data.startDate = billRange.value[0].format('YYYY-MM-DD')
      data.endDate = billRange.value[1].format('YYYY-MM-DD')
    }
    const res = await listCsTokenBills(data)
    if (res.code !== 0) {
      message.error(res.message || '查询失败')
      return
    }
    billList.value = res.data?.list || []
    billTotal.value = res.data?.total || 0
  } finally {
    billLoading.value = false
  }
}

const billDetailOpen = ref(false)
const billDetail = ref(null)
const billDetailLoading = ref(false)

async function openBillDetail(row) {
  billDetailOpen.value = true
  billDetailLoading.value = true
  billDetail.value = null
  try {
    const res = await getCsTokenBillDetail({ billId: row.id })
    if (res.code !== 0) {
      message.error(res.message || '加载失败')
      return
    }
    billDetail.value = res.data
  } finally {
    billDetailLoading.value = false
  }
}

const billDetailItems = computed(() => {
  const b = billDetail.value?.bill || {}
  return [
    { label: '账单号', content: b.serialNumber || '-' },
    { label: '账单日', content: b.billDate || '-' },
    { label: '应用', content: appLabel(b.appId) },
    { label: '金额', content: money(b.totalAmount) },
    { label: '扣款状态', content: deductText(b.deductStatus) },
    { label: '扣款时间', content: formatTs(b.deductTime) },
    { label: '失败原因', content: b.failReason || '-' },
  ]
})

// ---------------- 坐席订单 ----------------
const orderLoading = ref(false)
const orderList = ref([])
const orderTotal = ref(0)
const orderQuery = reactive({ page: 1, pageSize: 20, status: undefined, deductStatus: undefined })

const orderColumns = [
  { title: '订单号', dataIndex: 'orderNo', key: 'orderNo', width: 200 },
  { title: '方式', key: 'billingMode', width: 90 },
  { title: '数量/时长', key: 'quantity', width: 120 },
  { title: '金额', key: 'amount', width: 110, align: 'right' },
  { title: '订单状态', key: 'status', width: 100 },
  { title: '扣款状态', key: 'deductStatus', width: 110 },
  { title: '生效/到期', key: 'effective', width: 190 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' },
]

async function fetchOrders() {
  orderLoading.value = true
  try {
    const res = await listCsSeatOrders({
      page: orderQuery.page,
      pageSize: orderQuery.pageSize,
      status: orderQuery.status,
      deductStatus: orderQuery.deductStatus,
    })
    if (res.code !== 0) {
      message.error(res.message || '查询失败')
      return
    }
    orderList.value = res.data?.list || []
    orderTotal.value = res.data?.total || 0
  } finally {
    orderLoading.value = false
  }
}

async function handleRetry(row) {
  const res = await retryCsSeatOrder({ orderNo: row.orderNo })
  if (res.code !== 0) {
    message.error(res.message || '重新支付失败')
  } else if (res.data?.deductStatus === 2) {
    message.error(res.data?.failReason || '扣款失败，订单仍保留')
  } else {
    message.success('支付成功，坐席已解锁')
  }
  fetchOrders()
  fetchOverview()
}

// ---------------- 购买坐席 ----------------
const purchaseOpen = ref(false)
const purchaseLoading = ref(false)
const purchaseForm = reactive({ billingMode: 1, quantity: 1, durationMonths: 1, payMode: 1, remark: '' })

function openPurchase() {
  purchaseForm.billingMode = 1
  purchaseForm.quantity = 1
  purchaseForm.durationMonths = 1
  purchaseForm.payMode = 1
  purchaseForm.remark = ''
  purchaseOpen.value = true
}

async function submitPurchase() {
  purchaseLoading.value = true
  try {
    const res = await purchaseCsSeat({
      billingMode: purchaseForm.billingMode,
      quantity: purchaseForm.quantity,
      durationMonths: purchaseForm.billingMode === 1 ? purchaseForm.durationMonths : undefined,
      payMode: 1,
      remark: purchaseForm.remark,
    })
    if (res.code !== 0) {
      message.error(res.message || '购买失败')
      return
    }
    if (res.data?.deductStatus === 2) {
      message.error(res.data?.failReason || '扣款失败，订单已保留，可重新支付')
    } else {
      message.success('购买成功，坐席已解锁')
      purchaseOpen.value = false
    }
    fetchOrders()
    fetchOverview()
  } finally {
    purchaseLoading.value = false
  }
}

onMounted(() => {
  fetchOverview()
  fetchBills()
  fetchOrders()
  loadAppLabels()
})
</script>

<template>
  <hmContainer>
    <a-row :gutter="12" class="mb-12">
      <a-col :xs="12" :md="4"><a-card variant="borderless"><a-statistic title="免费坐席" :value="overview.free" /></a-card></a-col>
      <a-col :xs="12" :md="4"><a-card variant="borderless"><a-statistic title="月费坐席" :value="overview.monthly" /></a-card></a-col>
      <a-col :xs="12" :md="4"><a-card variant="borderless"><a-statistic title="长期坐席" :value="overview.permanent" /></a-card></a-col>
      <a-col :xs="12" :md="4"><a-card variant="borderless"><a-statistic title="已用/可用" :value="`${overview.used}/${overview.available}`" /></a-card></a-col>
      <a-col :xs="12" :md="4"><a-card variant="borderless"><a-statistic title="冻结" :value="overview.frozen" /></a-card></a-col>
      <a-col :xs="12" :md="4">
        <a-card variant="borderless">
          <a-statistic title="最近到期" :value="overview.nearestExpire || '—'" />
        </a-card>
      </a-col>
    </a-row>

    <div class="flex items-center mb-12">
      <div class="flex-1"></div>
      <a-space>
        <a-button @click="fetchOverview(); fetchBills(); fetchOrders()">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
        <a-button type="primary" @click="openPurchase">
          <template #icon><PlusOutlined /></template>
          购买/解锁坐席
        </a-button>
      </a-space>
    </div>

    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab">
        <a-tab-pane key="bills" tab="Token 日账单">
          <div class="flex items-center gap-8 mb-12 flex-wrap">
            <a-range-picker v-model:value="billRange" @change="billQuery.page = 1; fetchBills()" />
            <a-input v-model:value="billAppId" placeholder="AppID（可选）" allow-clear style="width: 200px" @press-enter="billQuery.page = 1; fetchBills()" />
            <a-select
              v-model:value="billDeduct"
              placeholder="扣款状态"
              allow-clear
              style="width: 140px"
              :options="[
                { value: 0, label: '未扣款' },
                { value: 1, label: '扣款成功' },
                { value: 2, label: '扣款失败' },
              ]"
              @change="billQuery.page = 1; fetchBills()"
            />
            <a-button type="primary" @click="billQuery.page = 1; fetchBills()">查询</a-button>
          </div>
          <a-table
            :data-source="billList"
            :columns="billColumns"
            :loading="billLoading"
            row-key="id"
            bordered
            size="middle"
            :scroll="{ x: 1000 }"
            :pagination="{
              current: billQuery.page,
              pageSize: billQuery.pageSize,
              total: billTotal,
              showSizeChanger: true,
              showTotal: (t) => `共 ${t} 条`,
              onChange: (p, ps) => { billQuery.page = p; billQuery.pageSize = ps; fetchBills() },
            }"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'totalAmount'">{{ money(record.totalAmount) }}</template>
              <template v-else-if="column.key === 'deductStatus'">
                <a-tag :color="deductColor(record.deductStatus)">{{ deductText(record.deductStatus) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'deductTime'">{{ formatTs(record.deductTime) }}</template>
              <template v-else-if="column.key === 'appId'">
                <a-tooltip v-if="record.appId" :title="record.appId">
                  <span>{{ appLabel(record.appId) }}</span>
                </a-tooltip>
                <span v-else>—</span>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" class="p-0" @click="openBillDetail(record)">查看详情</a-button>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="orders" tab="坐席购买订单">
          <div class="flex items-center gap-8 mb-12">
            <a-select
              v-model:value="orderQuery.status"
              placeholder="订单状态"
              allow-clear
              style="width: 140px"
              :options="[
                { value: 0, label: '待支付' },
                { value: 1, label: '已支付' },
                { value: 2, label: '已解锁' },
                { value: 3, label: '已取消' },
                { value: 4, label: '已退款' },
              ]"
              @change="orderQuery.page = 1; fetchOrders()"
            />
            <a-select
              v-model:value="orderQuery.deductStatus"
              placeholder="扣款状态"
              allow-clear
              style="width: 140px"
              :options="[
                { value: 0, label: '未扣款' },
                { value: 1, label: '扣款成功' },
                { value: 2, label: '扣款失败' },
              ]"
              @change="orderQuery.page = 1; fetchOrders()"
            />
            <a-button type="primary" @click="orderQuery.page = 1; fetchOrders()">查询</a-button>
          </div>
          <a-table
            :data-source="orderList"
            :columns="orderColumns"
            :loading="orderLoading"
            row-key="orderNo"
            bordered
            size="middle"
            :scroll="{ x: 1200 }"
            :pagination="{
              current: orderQuery.page,
              pageSize: orderQuery.pageSize,
              total: orderTotal,
              showSizeChanger: true,
              showTotal: (t) => `共 ${t} 条`,
              onChange: (p, ps) => { orderQuery.page = p; orderQuery.pageSize = ps; fetchOrders() },
            }"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'billingMode'">{{ record.billingMode === 2 ? '长期' : '月费' }}</template>
              <template v-else-if="column.key === 'quantity'">
                {{ record.quantity }} 个 / {{ record.billingMode === 2 ? '长期' : `${record.durationMonths} 个月` }}
              </template>
              <template v-else-if="column.key === 'amount'">{{ money(record.amount) }}</template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="orderStatusColor(record.status)">{{ orderStatusText(record.status) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'deductStatus'">
                <a-tooltip :title="record.failReason || ''">
                  <a-tag :color="deductColor(record.deductStatus)">{{ deductText(record.deductStatus) }}</a-tag>
                </a-tooltip>
              </template>
              <template v-else-if="column.key === 'effective'">
                {{ record.effectiveFrom || '—' }} ~ {{ record.effectiveTo || '长期' }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-button
                  v-if="record.status === 0 && (record.deductStatus === 0 || record.deductStatus === 2)"
                  type="link"
                  size="small"
                  class="p-0"
                  @click="handleRetry(record)"
                >
                  重新支付
                </a-button>
                <span v-else>—</span>
              </template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <a-drawer v-model:open="billDetailOpen" title="Token 日账单详情" :width="800" destroy-on-hidden>
      <a-spin :spinning="billDetailLoading">
        <a-descriptions :items="billDetailItems" :column="2" bordered size="small" class="mb-12" />
        <a-table
          :data-source="billDetail?.details || []"
          :columns="[
            { title: '智能体ID', dataIndex: 'agentId', key: 'agentId', width: 100 },
            { title: '供应商', dataIndex: 'provider', key: 'provider' },
            { title: '模型', dataIndex: 'model', key: 'model' },
            { title: '输入', dataIndex: 'inputTokens', key: 'inputTokens', align: 'right' },
            { title: '输出', dataIndex: 'outputTokens', key: 'outputTokens', align: 'right' },
            { title: '金额', key: 'amount', align: 'right' },
          ]"
          row-key="id"
          bordered
          size="small"
          :pagination="false"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'amount'">{{ money(record.amount) }}</template>
          </template>
        </a-table>
      </a-spin>
    </a-drawer>

    <a-modal v-model:open="purchaseOpen" title="购买/解锁坐席" :width="520" :mask="{ closable: false }" destroy-on-hidden>
      <a-form layout="vertical">
        <a-form-item label="购买方式">
          <a-radio-group v-model:value="purchaseForm.billingMode">
            <a-radio :value="1">月费</a-radio>
            <a-radio :value="2">长期</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="购买数量">
          <a-input-number v-model:value="purchaseForm.quantity" :min="1" style="width: 100%" />
        </a-form-item>
        <a-form-item v-if="purchaseForm.billingMode === 1" label="购买时长（月）">
          <a-input-number v-model:value="purchaseForm.durationMonths" :min="1" style="width: 100%" />
        </a-form-item>
        <a-form-item label="备注">
          <a-input v-model:value="purchaseForm.remark" placeholder="可选" />
        </a-form-item>
        <a-alert type="info" show-icon message="扣款成功立即解锁；扣款失败订单会保留，可在坐席订单中重新支付。" />
      </a-form>
      <template #footer>
        <a-button @click="purchaseOpen = false">取消</a-button>
        <a-button type="primary" :loading="purchaseLoading" @click="submitPurchase">确认购买</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>
