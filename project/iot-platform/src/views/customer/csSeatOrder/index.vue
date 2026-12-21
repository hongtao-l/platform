<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import {
  listCsAdminSeatOrders,
  getCsAdminSeatOrderDetail,
  refundCsSeatOrder,
} from '@/api/customer/csBillingAdmin.js'
import { getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'

const { message, modal } = App.useApp()
const loading = ref(false)
const list = ref([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 20 })
const companyId = ref(undefined)
const companyOptions = ref([])
const status = ref(undefined)
const deductStatus = ref(undefined)

async function fetchCompanyOptions() {
  const res = await getCsEnterpriseOptions({})
  if (res.code !== 0) return
  companyOptions.value = (res.data?.list || []).map((item) => ({
    value: item.companyId,
    label: item.name || item.companyId,
  }))
}

function money(v) {
  return `¥${(Number(v || 0) / 100).toFixed(2)}`
}
function deductText(s) {
  return { 0: '未扣款', 1: '扣款成功', 2: '扣款失败' }[s] ?? '-'
}
function deductColor(s) {
  return { 0: 'default', 1: 'green', 2: 'red' }[s] || 'default'
}
function statusText(s) {
  return { 0: '待支付', 1: '已支付', 2: '已解锁', 3: '已取消', 4: '已退款' }[s] ?? '-'
}
function statusColor(s) {
  return { 0: 'orange', 1: 'blue', 2: 'green', 3: 'default', 4: 'red' }[s] || 'default'
}

async function fetchList() {
  loading.value = true
  try {
    const res = await listCsAdminSeatOrders({
      page: query.page,
      pageSize: query.pageSize,
      companyId: companyId.value || undefined,
      status: status.value,
      deductStatus: deductStatus.value,
    })
    if (res.code !== 0) {
      message.error(res.message || '查询失败')
      return
    }
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

const detailOpen = ref(false)
const detailLoading = ref(false)
const detail = ref(null)

async function openDetail(row) {
  detailOpen.value = true
  detailLoading.value = true
  detail.value = null
  try {
    const res = await getCsAdminSeatOrderDetail({ orderNo: row.orderNo })
    if (res.code !== 0) {
      message.error(res.message || '加载失败')
      return
    }
    detail.value = res.data?.order || null
  } finally {
    detailLoading.value = false
  }
}

function handleRefund(row) {
  modal.confirm({
    title: '坐席订单退款',
    content: `确认退款 ${money(row.amount)}？退款后将写收入冲正流水。`,
    okText: '确认退款',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const res = await refundCsSeatOrder({ orderNo: row.orderNo })
      if (res.code !== 0) {
        message.error(res.message || '退款失败')
        return
      }
      message.success('退款成功')
      fetchList()
    },
  })
}

const columns = [
  { title: '订单号', dataIndex: 'orderNo', key: 'orderNo', width: 200 },
  { title: '企业ID', dataIndex: 'companyId', key: 'companyId', width: 180 },
  { title: '方式', key: 'billingMode', width: 90 },
  { title: '数量/时长', key: 'quantity', width: 120 },
  { title: '金额', key: 'amount', width: 110, align: 'right' },
  { title: '订单状态', key: 'status', width: 100 },
  { title: '扣款状态', key: 'deductStatus', width: 110 },
  { title: '生效/到期', key: 'effective', width: 190 },
  { title: '操作', key: 'action', width: 150, fixed: 'right' },
]

onMounted(() => {
  fetchList()
  fetchCompanyOptions()
})
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-8 mb-12 flex-wrap">
      <a-select
        v-model:value="companyId"
        placeholder="企业"
        allow-clear
        show-search
        option-filter-prop="label"
        :options="companyOptions"
        style="width: 200px"
        @change="query.page = 1; fetchList()"
      />
      <a-select
        v-model:value="status"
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
        @change="query.page = 1; fetchList()"
      />
      <a-select
        v-model:value="deductStatus"
        placeholder="扣款状态"
        allow-clear
        style="width: 140px"
        :options="[
          { value: 0, label: '未扣款' },
          { value: 1, label: '扣款成功' },
          { value: 2, label: '扣款失败' },
        ]"
        @change="query.page = 1; fetchList()"
      />
      <a-button type="primary" @click="query.page = 1; fetchList()">查询</a-button>
    </div>

    <a-card variant="borderless">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="orderNo"
        bordered
        size="middle"
        :scroll="{ x: 1400 }"
        :pagination="{
          current: query.page,
          pageSize: query.pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { query.page = p; query.pageSize = ps; fetchList() },
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'billingMode'">{{ record.billingMode === 2 ? '长期' : '月费' }}</template>
          <template v-else-if="column.key === 'quantity'">
            {{ record.quantity }} 个 / {{ record.billingMode === 2 ? '长期' : `${record.durationMonths} 个月` }}
          </template>
          <template v-else-if="column.key === 'amount'">{{ money(record.amount) }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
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
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="openDetail(record)">详情</a-button>
              <a-button v-if="record.status === 2" type="link" size="small" danger class="p-0" @click="handleRefund(record)">退款</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-drawer v-model:open="detailOpen" title="坐席订单详情" :width="640" destroy-on-hidden>
      <a-spin :spinning="detailLoading">
        <a-descriptions
          v-if="detail"
          :column="2"
          bordered
          size="small"
          :items="[
            { label: '订单号', content: detail.orderNo },
            { label: '企业ID', content: detail.companyId },
            { label: '购买方式', content: detail.billingMode === 2 ? '长期' : '月费' },
            { label: '数量', content: detail.quantity },
            { label: '金额', content: money(detail.amount) },
            { label: '订单状态', content: statusText(detail.status) },
            { label: '扣款状态', content: deductText(detail.deductStatus) },
            { label: '失败原因', content: detail.failReason || '—' },
            { label: '生效日', content: detail.effectiveFrom || '—' },
            { label: '到期日', content: detail.effectiveTo || '长期' },
            { label: '下单时间', content: detail.createdAt ? dayjs(detail.createdAt * 1000).format('YYYY-MM-DD HH:mm:ss') : '—' },
          ]"
        />
      </a-spin>
    </a-drawer>
  </hmContainer>
</template>
