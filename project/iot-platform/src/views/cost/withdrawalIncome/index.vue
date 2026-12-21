<template>
  <hmContainer hide-title>
    <div class="mb-24">
      <editHeader title="收益提现" />
    </div>
    <a-card variant="borderless">
      <a-form layout="inline" class="mb-16">
        <a-form-item>
          <a-input v-model:value="query.serialNumber" placeholder="提现编号" allow-clear style="width: 140px" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="query.status" placeholder="状态" style="width: 120px"
            :options="[
              { label: '全部', value: -1 },
              { label: '待审核', value: 0 },
              { label: '审核未通过', value: 1 },
              { label: '待打款', value: 2 },
              { label: '已打款', value: 3 },
            ]" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="query.applyDateRange" :placeholder="['申请开始时间', '申请结束时间']"
            style="width: 280px" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="query.payDateRange" :placeholder="['结算开始时间', '结算结束时间']"
            style="width: 280px" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button @click="handleReset" class="ml-8">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </a-form-item>
      </a-form>

      <a-button type="primary" class="mb-16" @click="applyVisible = true">
        <template #icon><PlusOutlined /></template>申请提现
      </a-button>

      <a-table :data-source="tableData" :loading="loading" bordered :columns="columns"
        row-key="id" :scroll="{ x: 1250 }" :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'billList'">
            <a-button type="link" size="small" class="p-0" @click="openBills(record)">
              <template #icon><FileTextOutlined /></template>{{ record.billList?.length ?? 0 }}笔
            </a-button>
          </template>
          <template v-else-if="column.key === 'settleAmount'">
            <span class="font-600">¥ {{ fmtCent(record.settleAmount) }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusTag[record.status]">{{ statusLabel[record.status] || '-' }}</a-tag>
            <a-tooltip v-if="record.status === 1 && record.auditReason">
              <template #title>{{ record.auditReason }}</template>
              <WarningFilled class="ml-4 color-#f56c6c cursor-pointer" style="font-size: 14px" />
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'withdrawAccount'">
            <a-button type="link" size="small" class="p-0" @click="openAccount(record)"><template #icon><EyeOutlined /></template>查看</a-button>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ record.createdAt ? dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-' }}
          </template>
          <template v-else-if="column.key === 'payTime'">
            {{ record.payTime ? dayjs.unix(record.payTime).format('YYYY-MM-DD HH:mm:ss') : '' }}
          </template>
          <template v-else-if="column.key === 'remittanceVoucher'">
            <a-button v-if="record.remittanceVoucher" type="link" size="small" class="p-0"
              @click="previewImages(record.remittanceVoucher)"><template #icon><EyeOutlined /></template>查看</a-button>
          </template>
          <template v-else-if="column.key === 'fapiaoFile'">
            <a-button v-if="record.fapiaoFile" type="link" size="small" class="p-0"
              @click="previewImages(record.fapiaoFile)"><template #icon><EyeOutlined /></template>查看</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 对应账单弹窗 -->
    <a-modal v-model:open="billsVisible" title="对应账单" :width="600" :mask="{ closable: false }" destroy-on-hidden>
      <a-table :data-source="currentBills" bordered :columns="billColumns"
        row-key="id" :pagination="false" :scroll="{ x: 560 }">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'amount'">
            <span class="color-#e6a23c font-600">¥ {{ fmtCent(record.amount) }}</span>
          </template>
        </template>
      </a-table>
      <template #footer>
        <a-button @click="billsVisible = false">
          <template #icon><CloseOutlined /></template>关闭
        </a-button>
      </template>
    </a-modal>

    <!-- 收款账户弹窗 -->
    <a-modal v-model:open="accountVisible" title="收款账户" :width="500" :mask="{ closable: false }" destroy-on-hidden>
      <a-descriptions :column="1" bordered size="small" :items="accountItems" />
      <template #footer>
        <a-button @click="accountVisible = false">
          <template #icon><CloseOutlined /></template>关闭
        </a-button>
      </template>
    </a-modal>

    <!-- 图片预览 -->
    <div v-if="previewVisible" class="image-preview-mask">
      <a-button class="image-preview-close" @click="previewVisible = false">
        <template #icon><CloseOutlined /></template>
      </a-button>
      <div class="image-preview-list">
        <div v-for="(url, i) in previewList" :key="i" class="image-preview-item">
          <a-image :src="url" :width="400" :height="300" />
        </div>
      </div>
    </div>

    <!-- 申请提现 -->
    <ApplyWithdrawDrawer v-model="applyVisible" @success="getList" />
  </hmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, WarningFilled, FileTextOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import editHeader from '@/components/editHeader/index.vue'
import { withdrawApplyList } from '@/api/fund/withdraw.js'
import ApplyWithdrawDrawer from './components/ApplyWithdrawDrawer.vue'
import dayjs from 'dayjs'

const { message } = App.useApp()

function fmtCent(val) {
  if (val == null) return '0.00'
  return (Number(val) / 100).toFixed(2)
}

const router = useRouter()
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const query = ref({ serialNumber: '', status: -1, applyDateRange: [], payDateRange: [] })
const applyVisible = ref(false)

const statusLabel = { 0: "待审核", 1: "审核未通过", 2: "待打款", 3: "已打款" }
const statusTag = { 0: 'warning', 1: 'error', 2: 'processing', 3: 'success' }

function handleSearch() { page.value = 1; getList() }
function handleReset() {
  query.value = { serialNumber: '', status: -1, applyDateRange: [], payDateRange: [] }
  page.value = 1
  getList()
}

async function getList() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value,
      serialNumber: query.value.serialNumber || undefined,
      status: query.value.status,
    }
    // 申请时间 / 结算时间：a-range-picker 绑 dayjs 数组，.unix() 得秒时间戳；
    // 结束时间补 24h 由 withdrawApplyList 内部统一处理，这里不要再补
    if (Array.isArray(query.value.applyDateRange) && query.value.applyDateRange.length === 2) {
      params.createdStartTime = query.value.applyDateRange[0].unix()
      params.createdEndTime = query.value.applyDateRange[1].unix()
    }
    if (Array.isArray(query.value.payDateRange) && query.value.payDateRange.length === 2) {
      params.payStartTime = query.value.payDateRange[0].unix()
      params.payEndTime = query.value.payDateRange[1].unix()
    }
    const res = await withdrawApplyList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally { loading.value = false }
}

// 对应账单
const billsVisible = ref(false)
const currentBills = ref([])
function openBills(row) {
  currentBills.value = row.billList || []
  billsVisible.value = true
}

// 收款账户
const accountVisible = ref(false)
const currentAccount = ref({})
const accountItems = computed(() => [
  { key: 'title', label: '账户名', content: currentAccount.value.accountTitle || '-' },
  { key: 'bank', label: '开户银行', content: currentAccount.value.bankTitle || '-' },
  { key: 'code', label: '开户行号', content: currentAccount.value.bankCode || '-' },
  { key: 'account', label: '银行账号', content: currentAccount.value.bankAccount || '-' },
])
function openAccount(row) {
  currentAccount.value = row.withdrawAccount || {}
  accountVisible.value = true
}

// 图片预览
const previewVisible = ref(false)
const previewList = ref([])
function previewImages(urlOrList) {
  if (typeof urlOrList === 'string') {
    try {
      const parsed = JSON.parse(urlOrList)
      if (Array.isArray(parsed)) { previewList.value = parsed; previewVisible.value = true; return }
    } catch {}
    previewList.value = [urlOrList]
  } else {
    previewList.value = Array.isArray(urlOrList) ? urlOrList : [urlOrList]
  }
  previewVisible.value = true
}

getList()

// 内置分页（后端分页）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))
function handleTableChange(pagination) {
  page.value = pagination?.current || page.value
  pageSize.value = pagination?.pageSize || pageSize.value
  getList()
}

const columns = [
  { title: '提现编号', dataIndex: 'serialNumber', key: 'serialNumber', width: 170 },
  { title: '对应账单', key: 'billList', width: 90, align: 'center' },
  { title: '提现金额(CNY)', key: 'settleAmount', width: 140, align: 'center' },
  { title: '状态', key: 'status', width: 130, align: 'center' },
  { title: '收款账户', key: 'withdrawAccount', width: 90, align: 'center' },
  { title: '申请时间', key: 'createdAt', width: 170 },
  { title: '结算时间', key: 'payTime', width: 170 },
  { title: '结算凭证', key: 'remittanceVoucher', width: 90, align: 'center' },
  { title: '开票附件', key: 'fapiaoFile', width: 90, align: 'center' },
]

const billColumns = [
  { title: '账单号', dataIndex: 'serialNumber', key: 'serialNumber', width: 200 },
  { title: '对应账期', dataIndex: 'date', key: 'date', width: 140 },
  { title: '账单金额(CNY)', key: 'amount', width: 160, align: 'right' },
]
</script>

<style scoped>
.image-preview-mask {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
}
.image-preview-close {
  position: absolute;
  top: 16px;
  right: 16px;
}
.image-preview-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  max-width: 90vw;
  justify-content: center;
}
</style>
