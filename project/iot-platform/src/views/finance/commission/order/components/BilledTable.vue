<script setup>
import { ref, computed } from 'vue'
import { useClipboard } from '@vueuse/core'
import { App } from 'antdv-next'
import { CheckOutlined, CopyOutlined, EyeOutlined, ProfileOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { fmtUnix } from '@/utils/index.js'
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu'
import companySelect from '@/components/searchSelect/companySelect.vue'
import { getCommissionBillList } from '@/api/finance/index.js'
import BillDetailDrawer from './BillDetailDrawer.vue'
import ConfirmBillDialog from './ConfirmBillDialog.vue'
import BillLogsDrawer from './BillLogsDrawer.vue'

const { message } = App.useApp()

const emit = defineEmits(['total'])

const { copy: clipboardCopy } = useClipboard()
function copy(text) { if (text) { clipboardCopy(text); message.success('已复制') } }

function fmtCent(val) {
    if (val == null) return '0.00'
    return (Number(val) / 100).toFixed(2)
}

const queryForm = ref({ serialNumber: '', companyId: '', paymentMethod: undefined, status: undefined, date: '' })
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

function handleSearch() { page.value = 1; getList() }
function handleReset() {
    queryForm.value = { serialNumber: '', companyId: '', paymentMethod: undefined, status: undefined, date: '' }
    page.value = 1
    getList()
}

async function getList() {
    loading.value = true
    try {
        const params = {
            page: page.value,
            pageSize: pageSize.value,
            serialNumber: queryForm.value.serialNumber,
            companyId: queryForm.value.companyId,
            paymentMethod: queryForm.value.paymentMethod,
            status: queryForm.value.status,
            isBilled: 1,
        }
        if (queryForm.value.date) params.date = queryForm.value.date.format?.('YYYY-MM') || queryForm.value.date
        const res = await getCommissionBillList(params)
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
            emit('total', total.value)
        }
    } finally { loading.value = false }
}

// paymentMethod: 1=企业自收款, 2=平台代收款
const payDirLabel = { 1: '企业自收款', 2: '平台代收款' }
const payDirTag = { 1: 'warning', 2: 'error' }
const accountLabel = { 1: '消费账户', 2: '收益账户' }
const settleTypeLabel = { 1: '平台扣款', 2: '企业收入' }
const settleTypeTag = { 1: 'error', 2: 'success' }
// status: 2=待确认, 3=已确认
const statusLabel = { 2: '待确认', 3: '已确认' }
const statusClass = { 2: 'color-#e6a23c', 3: 'color-#67c23a' }

function formatApps(row) {
    return (row.appInfoList || []).flatMap(a =>
        (a.systemPlatform || []).map(p =>
            `${a.appName || '未知'} (${platformTypeKV[p.platformType] || '未知'}-${Ragionkv[p.region] || '未知'})`
        )
    )
}

// ── 详情抽屉 ──
const drawerVisible = ref(false)
const currentBillId = ref('')
function openDetail(row) {
    currentBillId.value = row.id
    drawerVisible.value = true
}

// ── 确认出账 ──
const confirmVisible = ref(false)
const confirmRow = ref({})
function openConfirm(row) {
    confirmRow.value = { ...row }
    confirmVisible.value = true
}

// ── 操作记录 ──
const logsVisible = ref(false)
const logsRow = ref({})
function openLogs(row) {
    logsRow.value = row
    logsVisible.value = true
}

getList()

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

const columns = [
    {
        title: '账单编号', key: 'serialNumber', width: 160,
    },
    {
        title: '企业信息', key: 'company', width: 180,
    },
    {
        title: '出账App', key: 'apps', width: 200,
    },
    {
        title: '收款方向', key: 'paymentMethod', width: 120,
    },
    {
        title: '抽佣扣手续费', key: 'isDeductPaymentFee', width: 120,
    },
    { title: '账单周期', dataIndex: 'date', key: 'date', width: 100 },
    { title: '订单笔数', dataIndex: 'orderCount', key: 'orderCount', width: 90 },
    {
        title: '订单总金额', key: 'orderAmount', width: 140,
    },
    {
        title: '抽佣总额', key: 'commissionAmount', width: 130,
    },
    {
        title: '企业资金账户', key: 'account', width: 110,
    },
    {
        title: '结算金额', key: 'settleAmount', width: 150,
    },
    {
        title: '状态', key: 'status', width: 80,
    },
    {
        title: '操作', key: 'action', width: 180, fixed: 'right',
    },
]
</script>

<template>
    <div>
        <a-form :model="queryForm" layout="inline" class="mb-16 flex-wrap" @submit.prevent>
            <a-form-item>
                <a-input v-model:value="queryForm.serialNumber" placeholder="账单编号" allow-clear style="width: 160px" />
            </a-form-item>
            <a-form-item>
                <companySelect v-model="queryForm.companyId" />
            </a-form-item>
            <a-form-item>
                <a-select v-model:value="queryForm.paymentMethod" placeholder="收款方向" allow-clear style="width: 120px"
                    :options="[{ label: '企业自收款', value: 1 }, { label: '平台代收款', value: 2 }]" />
            </a-form-item>
            <a-form-item>
                <a-select v-model:value="queryForm.status" placeholder="账单状态" allow-clear style="width: 120px"
                    :options="[{ label: '待确认', value: 2 }, { label: '已确认', value: 3 }]" />
            </a-form-item>
            <a-form-item>
                <a-date-picker v-model:value="queryForm.date" picker="month" placeholder="账单周期" style="width: 140px" />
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

        <a-table :data-source="tableData" bordered :loading="loading" :columns="columns" row-key="id"
            :pagination="tablePagination" :scroll="{ x: 1520 }" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'serialNumber'">
                    {{ record.serialNumber }}
                    <CopyOutlined v-if="record.serialNumber" class="ml-4 cursor-pointer" @click="copy(record.serialNumber)" />
                </template>
                <template v-else-if="column.key === 'company'">
                    <div>{{ record.companyName }}</div>
                    <div class="text-12 color-#999">ID: {{ record.companyId }}</div>
                </template>
                <template v-else-if="column.key === 'apps'">
                    <template v-if="!formatApps(record).length">—</template>
                    <template v-else-if="formatApps(record).length <= 2">
                        <div v-for="app in formatApps(record)" :key="app">{{ app }}</div>
                    </template>
                    <a-tooltip v-else placement="top" :title="formatApps(record).join('\n')">
                        <div>
                            <div v-for="app in formatApps(record).slice(0, 2)" :key="app">{{ app }}</div>
                            <div class="text-12 color-#999">等 {{ formatApps(record).length }} 个端...</div>
                        </div>
                    </a-tooltip>
                </template>
                <template v-else-if="column.key === 'paymentMethod'">
                    <a-tag :color="payDirTag[record.paymentMethod]">{{ payDirLabel[record.paymentMethod] || '-' }}</a-tag>
                </template>
                <template v-else-if="column.key === 'isDeductPaymentFee'">
                    <span :class="record.isDeductPaymentFee === 1 ? 'color-#67c23a' : 'color-#999'">
                        ● {{ record.isDeductPaymentFee === 1 ? '扣除' : '不扣' }}
                    </span>
                </template>
                <template v-else-if="column.key === 'orderCount'">{{ record.orderCount ?? 0 }} 笔</template>
                <template v-else-if="column.key === 'orderAmount'">
                    <div>¥ {{ fmtCent(record.orderAmountCny) }}</div>
                    <div class="text-12 color-#999">$ {{ fmtCent(record.orderAmountUsd) }}</div>
                </template>
                <template v-else-if="column.key === 'commissionAmount'">
                    <div class="color-#e6a23c font-600">¥ {{ fmtCent(record.commissionAmountCny) }}</div>
                    <div class="text-12 color-#e6a23c">$ {{ fmtCent(record.commissionAmountUsd) }}</div>
                </template>
                <template v-else-if="column.key === 'account'">
                    <a-tag color="blue">{{ accountLabel[record.paymentMethod] || '-' }}</a-tag>
                </template>
                <template v-else-if="column.key === 'settleAmount'">
                    <a-tag :color="settleTypeTag[record.paymentMethod]" class="mb-4">{{ settleTypeLabel[record.paymentMethod] || '-' }}</a-tag>
                    <div class="font-600">¥ {{ fmtCent(record.settleAmountCny) }}</div>
                    <div class="text-12 color-#999">$ {{ fmtCent(record.settleAmountUsd) }}</div>
                </template>
                <template v-else-if="column.key === 'status'">
                    <span :class="statusClass[record.status]">● {{ statusLabel[record.status] || '-' }}</span>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button v-if="record.status === 2" type="link" size="small" @click="openConfirm(record)"><template #icon><CheckOutlined /></template>立即确认</a-button>
                        <a-button v-if="record.status === 3" type="link" size="small" @click="openLogs(record)"><template #icon><ProfileOutlined /></template>操作记录</a-button>
                        <a-button type="link" size="small" @click="openDetail(record)"><template #icon><EyeOutlined /></template>详情</a-button>
                    </a-space>
                </template>
            </template>
        </a-table>

        <BillDetailDrawer v-model="drawerVisible" :bill-id="currentBillId" />
        <ConfirmBillDialog v-model="confirmVisible" :row="confirmRow" @success="getList" />
        <BillLogsDrawer v-model="logsVisible" :row="logsRow" />
    </div>
</template>
