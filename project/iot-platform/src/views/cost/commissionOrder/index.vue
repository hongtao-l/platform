<script setup>
import { ref, computed, watch, onMounted, h } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, DownloadOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'
import { getCommissionOrderList, exportCommissionOrderList, getCommissionOrderSummary } from '@/api/finance/profitBill.js'
import { useAppStore } from '@/stores/app.js'
import { fen2yuan, fmtUnix } from '@/utils/index.js'
import { saveAs } from '@/utils/download.js'
import platformCompanySelect from '@/components/searchSelect/platformCompanySelect.vue'
import appSelect from '@/components/searchSelect/appSelect.vue'
import BillDetailDrawer from '@/views/finance/commission/order/components/BillDetailDrawer.vue'

const { message } = App.useApp()
const appStore = useAppStore()
const { copy: clipboardCopy } = useClipboard()

const isPlatform = computed(() => appStore.isPlatform)
const scopeCompanyId = ref('')

const loading = ref(false)
const exporting = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const summaryData = ref({ estimated: {}, pending: {}, confirmed: {}, commissionEnabled: true, estimatedSource: '' })
const summaryLoading = ref(false)

const query = ref({
    status: undefined,
    orderId: '',
    appCode: '',
    currency: undefined,
})
const timeRange = ref([])

function copy(text) {
    if (!text) return
    clipboardCopy(text)
    message.success('已复制')
}

function formatAmount(value, currency) {
    const symbol = currency === 'USD' ? '$' : '¥'
    return `${symbol} ${fen2yuan(value || 0)}`
}

function formatRate(record) {
    return `${(Number(record.commissionRate || 0) * 100).toFixed(2)}%`
}

function statusInfo(record) {
    if (record.billStatus === 3) return { text: '已出账', color: 'success' }
    if (record.billStatus === 2) return { text: '未出账（确认中）', color: 'processing' }
    return { text: '未出账（预估）', color: 'warning' }
}

function buildParams(withPage = true) {
    const params = {
        orderId: query.value.orderId?.trim() || undefined,
        appCode: query.value.appCode || undefined,
        currency: query.value.currency || undefined,
    }
    if (query.value.status !== undefined && query.value.status !== null) {
        params.status = query.value.status
    }
    if (timeRange.value?.length === 2) {
        params.startTime = dayjs(timeRange.value[0]).startOf('day').unix()
        params.endTime = dayjs(timeRange.value[1]).endOf('day').unix()
    }
    if (withPage) {
        params.page = page.value
        params.pageSize = pageSize.value
    }
    if (isPlatform.value) {
        params.companyId = scopeCompanyId.value
    }
    return params
}

async function getList() {
    if (isPlatform.value && !scopeCompanyId.value) {
        tableData.value = []
        total.value = 0
        return
    }
    loading.value = true
    try {
        const res = await getCommissionOrderList(buildParams(true))
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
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
    query.value = { status: undefined, orderId: '', appCode: '', currency: undefined }
    timeRange.value = []
    page.value = 1
    getList()
}

watch(scopeCompanyId, () => {
    page.value = 1
    getList()
    getSummary()
})

onMounted(() => {
    if (!isPlatform.value) {
        getList()
        getSummary()
    }
})

// ── 汇总（全量，不随筛选变化）──
async function getSummary() {
    if (isPlatform.value && !scopeCompanyId.value) {
        summaryData.value = { estimated: {}, pending: {}, confirmed: {}, commissionEnabled: true, estimatedSource: '' }
        return
    }
    summaryLoading.value = true
    try {
        const params = isPlatform.value ? { companyId: scopeCompanyId.value } : {}
        const res = await getCommissionOrderSummary(params)
        if (res.code === 0 && res.data) summaryData.value = res.data
    } finally {
        summaryLoading.value = false
    }
}

const summaryCards = computed(() => [
    {
        key: 'estimated',
        label: '未出账（预估）',
        data: summaryData.value.estimated || {},
        valueClass: '',
    },
    {
        key: 'pending',
        label: '未出账（确认中）',
        data: summaryData.value.pending || {},
        valueClass: 'color-#409eff',
    },
    {
        key: 'confirmed',
        label: '已出账（已确认）',
        data: summaryData.value.confirmed || {},
        valueClass: 'color-#67c23a',
    },
])

const emptyDescription = computed(() => {
    if (isPlatform.value && !scopeCompanyId.value) return '请选择企业'
    if (summaryData.value.commissionEnabled === false) return '该企业未开启抽佣，暂无数据'
    return '暂无抽佣订单'
})

// ── 表格 ──
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}

const columns = [
    { title: '支付时间', dataIndex: 'payTime', key: 'payTime', width: 160 },
    { title: '订单号', dataIndex: 'orderId', key: 'orderId', width: 190 },
    { title: 'App', dataIndex: 'appInfo', key: 'appInfo', width: 180 },
    { title: '套餐', dataIndex: 'packageName', key: 'packageName', width: 180 },
    { title: '币种', dataIndex: 'currency', key: 'currency', width: 80 },
    { title: '订单金额', dataIndex: 'amount', key: 'amount', width: 130 },
    { title: '套餐底价', dataIndex: 'packageBaseFee', key: 'packageBaseFee', width: 120 },
    { title: '支付手续费', dataIndex: 'paymentFee', key: 'paymentFee', width: 120 },
    { title: '抽佣比例', dataIndex: 'commissionRate', key: 'commissionRate', width: 110 },
    { title: '抽佣金额', dataIndex: 'commissionAmount', key: 'commissionAmount', width: 140 },
    { title: '结算金额', dataIndex: 'settleAmount', key: 'settleAmount', width: 140 },
    { title: '出账状态', dataIndex: 'billStatus', key: 'billStatus', width: 150 },
    { title: '账单编号', dataIndex: 'billSerialNumber', key: 'billSerialNumber', width: 180 },
    { title: '账单账期', dataIndex: 'billPeriod', key: 'billPeriod', width: 170 },
    { title: '确认出账时间', dataIndex: 'ackBillTime', key: 'ackBillTime', width: 160 },
]

// ── 账单详情 ──
const drawerVisible = ref(false)
const currentBillId = ref('')
function openBill(record) {
    if (!record.billId) return
    currentBillId.value = record.billId
    drawerVisible.value = true
}

async function handleExport() {
    if (isPlatform.value && !scopeCompanyId.value) {
        message.warning('请先选择企业')
        return
    }
    exporting.value = true
    try {
        const res = await exportCommissionOrderList(buildParams(false))
        saveAs(res, `订单抽佣_${dayjs().format('YYYYMMDDHHmmss')}.csv`)
    } finally {
        exporting.value = false
    }
}
</script>

<template>
    <hmContainer>
        <a-card class="mb-16" variant="borderless">
            <a-space direction="vertical" size="middle" class="w-full">
                <!-- 平台账号：企业作用域 -->
                <div v-if="isPlatform" class="flex items-center gap-12">
                    <span class="text-14 color-#606266 shrink-0">抽佣企业</span>
                    <platformCompanySelect v-model="scopeCompanyId" />
                </div>

                <a-alert type="info" show-icon
                    message="未出账（预估）与「抽佣账单 · 系统未出账」同源，按当前商务配置实时计算；未出账（确认中）为账单快照；已出账为人工确认账单快照。实际以出账账单为准。" />

                <!-- 汇总卡片（全量，不随筛选变化） -->
                <div class="flex items-center justify-between">
                    <span class="summary-note">以下为全量汇总，不随下方筛选变化</span>
                    <span v-if="!summaryLoading && summaryData.commissionEnabled === false"
                        class="summary-note">该企业未开启抽佣</span>
                </div>
                <div class="summary-grid">
                    <div v-for="card in summaryCards" :key="card.key" class="summary-card">
                        <div class="summary-label">{{ card.label }}</div>
                        <div class="summary-table">
                            <div class="summary-row summary-row--head">
                                <span></span>
                                <span>CNY</span>
                                <span>USD</span>
                            </div>
                            <div class="summary-row">
                                <span class="summary-row-label">抽佣金额</span>
                                <span class="summary-cell" :class="card.valueClass">¥ {{ fen2yuan(card.data.commissionAmountCny) }}</span>
                                <span class="summary-cell" :class="card.valueClass">$ {{ fen2yuan(card.data.commissionAmountUsd) }}</span>
                            </div>
                            <div class="summary-row">
                                <span class="summary-row-label">订单总额</span>
                                <span class="summary-cell">¥ {{ fen2yuan(card.data.orderAmountCny) }}</span>
                                <span class="summary-cell">$ {{ fen2yuan(card.data.orderAmountUsd) }}</span>
                            </div>
                            <div class="summary-row">
                                <span class="summary-row-label">订单笔数</span>
                                <span class="summary-cell summary-cell--span">{{ card.data.orderCount || 0 }}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 筛选 -->
                <a-form :model="query" layout="inline" @submit.prevent>
                    <a-form-item>
                        <a-select v-model:value="query.status" allow-clear placeholder="出账状态" style="width: 180px"
                            :options="[
                                { label: '未出账（预估）', value: 1 },
                                { label: '未出账（确认中）', value: 2 },
                                { label: '已出账', value: 3 },
                            ]" />
                    </a-form-item>
                    <a-form-item>
                        <a-input v-model:value="query.orderId" placeholder="请输入订单号" allow-clear style="width: 200px" />
                    </a-form-item>
                    <a-form-item>
                        <appSelect v-model="query.appCode" :search-width="220"
                            :company-id="isPlatform ? scopeCompanyId : undefined"
                            :disabled="isPlatform && !scopeCompanyId" />
                    </a-form-item>
                    <a-form-item>
                        <a-select v-model:value="query.currency" placeholder="币种" allow-clear style="width: 110px"
                            :options="[{ label: 'CNY', value: 'CNY' }, { label: 'USD', value: 'USD' }]" />
                    </a-form-item>
                    <a-form-item>
                        <a-range-picker v-model:value="timeRange" :placeholder="['支付开始日期', '支付结束日期']" />
                    </a-form-item>
                    <a-form-item>
                        <a-space size="small">
                            <a-button type="primary" @click="handleSearch">
                                <template #icon><SearchOutlined /></template>查询
                            </a-button>
                            <a-button @click="handleReset">
                                <template #icon><ReloadOutlined /></template>重置
                            </a-button>
                            <a-button :loading="exporting" @click="handleExport">
                                <template #icon><DownloadOutlined /></template>导出
                            </a-button>
                        </a-space>
                    </a-form-item>
                </a-form>
            </a-space>
        </a-card>

        <a-card variant="borderless">
            <a-table :data-source="tableData" :loading="loading" bordered :columns="columns" row-key="rowKey"
                :scroll="{ x: 2250 }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'payTime'">
                        {{ record.payTime ? fmtUnix(record.payTime) : '—' }}
                    </template>
                    <template v-else-if="column.key === 'orderId'">
                        <span>{{ record.orderId }}</span>
                        <a-tag v-if="record.status === 2" color="red" class="ml-4">全额退款</a-tag>
                        <a-tag v-else-if="record.status === 3" color="orange" class="ml-4">部分退款</a-tag>
                        <a-button v-if="record.orderId" type="link" size="small" class="p-0 ml-4" @click="copy(record.orderId)">
                            <template #icon><CopyOutlined /></template>
                        </a-button>
                    </template>
                    <template v-else-if="column.key === 'appInfo'">
                        <div>{{ record.appInfo || '—' }}</div>
                        <div v-if="record.appId" class="text-12 color-#909399 mt-2 break-all">{{ record.appId }}</div>
                    </template>
                    <template v-else-if="column.key === 'packageName'">
                        <div>{{ record.packageName || '—' }}</div>
                        <div v-if="record.packageId" class="text-12 color-#909399 mt-2 break-all">{{ record.packageId }}</div>
                    </template>
                    <template v-else-if="column.key === 'amount'">
                        {{ formatAmount(record.amount, record.currency) }}
                    </template>
                    <template v-else-if="column.key === 'packageBaseFee'">
                        {{ formatAmount(record.packageBaseFee, record.currency) }}
                    </template>
                    <template v-else-if="column.key === 'paymentFee'">
                        {{ formatAmount(record.paymentFee, record.currency) }}
                    </template>
                    <template v-else-if="column.key === 'commissionRate'">
                        <a-tooltip v-if="record.isCommission !== 1" title="出账时未开启抽佣">
                            <span class="color-#c0c4cc">—</span>
                        </a-tooltip>
                        <span v-else>{{ formatRate(record) }}</span>
                    </template>
                    <template v-else-if="column.key === 'commissionAmount'">
                        <span :class="{ 'color-#f56c6c': record.commissionAmount < 0 }">
                            {{ formatAmount(record.commissionAmount, record.currency) }}
                        </span>
                    </template>
                    <template v-else-if="column.key === 'settleAmount'">
                        <span :class="{ 'color-#f56c6c': record.settleAmount < 0 }">
                            {{ formatAmount(record.settleAmount, record.currency) }}
                        </span>
                    </template>
                    <template v-else-if="column.key === 'billStatus'">
                        <a-tag :color="statusInfo(record).color">{{ statusInfo(record).text }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'billSerialNumber'">
                        <a-button v-if="record.billId" type="link" size="small" class="p-0" @click="openBill(record)">
                            {{ record.billSerialNumber || '查看账单' }}
                        </a-button>
                        <span v-else>—</span>
                    </template>
                    <template v-else-if="column.key === 'billPeriod'">
                        {{ record.billPeriod || '—' }}
                    </template>
                    <template v-else-if="column.key === 'ackBillTime'">
                        {{ record.ackBillTime ? fmtUnix(record.ackBillTime) : '—' }}
                    </template>
                </template>
                <template #emptyText>
                    <a-empty :description="emptyDescription" />
                </template>
            </a-table>
        </a-card>

        <BillDetailDrawer v-model="drawerVisible" :bill-id="currentBillId" />
    </hmContainer>
</template>

<style scoped>
.summary-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
}

.summary-card {
    border: 1px solid #ebeef5;
    border-radius: 8px;
    padding: 16px;
    background: #fafafa;
}

.summary-label {
    color: #909399;
    font-size: 13px;
}

.summary-note {
    color: #909399;
    font-size: 12px;
}

.summary-table {
    margin-top: 8px;
}

.summary-row {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) minmax(0, 1fr);
    align-items: baseline;
    gap: 8px;
    padding: 2px 0;
}

.summary-row--head {
    color: #b0b3bb;
    font-size: 12px;
}

.summary-row-label {
    color: #909399;
    font-size: 12px;
}

.summary-cell {
    color: #303133;
    font-size: 18px;
    font-weight: 700;
    word-break: break-all;
}

.summary-cell--span {
    grid-column: span 2;
}

@media (max-width: 1200px) {
    .summary-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}
</style>
