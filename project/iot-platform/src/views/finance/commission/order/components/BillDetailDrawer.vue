<script setup>
import { ref, watch, computed, h } from 'vue'
import { App, Tag, Tooltip } from 'antdv-next'
import { DownloadOutlined, CopyOutlined, InfoCircleFilled, SearchOutlined } from '@antdv-next/icons'
import { fmtUnix, fmtUnixUTC, formatBillFeeRateDisplay } from '@/utils/index.js'
import { getCommissionBillDetail, getCommissionBillOrders, exportCommissionBillOrders } from '@/api/finance/index.js'
import { platformTypeKV, Ragionkv, channelKV } from '@/views/applicationService/merchant/enmu'
import { saveAs } from '@/utils/download.js'
import dayjs from 'dayjs'

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
    billId: { type: [String, Number], default: '' },
})

const payDirLabel = { 1: '企业自收款', 2: '平台代收款' }
const payDirTag = { 1: 'warning', 2: 'error' }
const statusLabel = { 1: '待出账', 2: '待确认', 3: '已确认' }
const statusType = { 1: 'default', 2: 'warning', 3: 'success' }
const accountLabel = { 1: '消费账户', 2: '收益账户' }
const accountType = { 1: 'blue', 2: 'success' }

const orderStatusMap = {
    1: { label: '已支付', type: 'success' },
    2: { label: '已全额退款', type: 'error' },
    3: { label: '已部分退款', type: 'warning' },
    4: { label: '已作废', type: 'default' },
}

const MAX_APP_DISPLAY = 2

function formatAppList(list) {
    return (list || []).map(a => {
        const platforms = (a.systemPlatform || []).map(p => `${platformTypeKV[p.platformType] || '未知'}-${Ragionkv[p.region] || '未知'}`)
        return `${a.appName} (${platforms.join('、')})`
    })
}

function fmtCent(val) {
    if (val == null) return '0.00'
    return (Number(val) / 100).toFixed(2)
}

// 支付费率展示（含固定手续费）：将 decimal 费率转为百分比后复用 formatBillFeeRateDisplay
function feeRateDisplay(row) {
    return formatBillFeeRateDisplay({
        ...row,
        paymentRate: row.paymentRate != null ? row.paymentRate * 100 : null,
        currency: row.currency,
    })
}

const detail = ref({})
const detailLoading = ref(false)

async function loadDetail() {
    if (!props.billId) return
    detailLoading.value = true
    try {
        const res = await getCommissionBillDetail(props.billId)
        if (res.code === 0) detail.value = res.data || {}
    } finally { detailLoading.value = false }
}

// 订单明细无行选择 / 展开 / 树形需求，不需要 row-key（订单号在退款双行场景会重复，不能作主键）
const orders = ref([])
const orderLoading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const orderTotal = ref(0)
const orderIdFilter = ref('')

async function loadOrders() {
    if (!props.billId) return
    orderLoading.value = true
    try {
        const params = { billId: props.billId, page: page.value, pageSize: pageSize.value }
        if (orderIdFilter.value) params.orderId = orderIdFilter.value
        const res = await getCommissionBillOrders(params)
        if (res.code === 0) {
            orders.value = res.data?.list || []
            orderTotal.value = res.data?.page?.totalCount || 0
        }
    } finally { orderLoading.value = false }
}

function handleOrderIdSearch() {
    page.value = 1
    loadOrders()
}

async function copyOrderId(orderId) {
    try {
        await navigator.clipboard.writeText(orderId)
        message.success('已复制')
    } catch {
        message.error('复制失败')
    }
}

async function handleExport() {
    if (!props.billId) return
    try {
        const params = { billId: props.billId }
        if (orderIdFilter.value) params.orderId = orderIdFilter.value
        const res = await exportCommissionBillOrders(params)
        saveAs(res, `账单订单明细_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
    } catch (e) { console.error('导出失败:', e) }
}

watch(() => visible.value, (val) => {
    if (val && props.billId) {
        detail.value = {}
        orders.value = []
        page.value = 1
        orderIdFilter.value = ''
        loadDetail()
        loadOrders()
    }
})

const formattedApps = computed(() => formatAppList(detail.value.appInfoList))

// 出账App 渲染（含 tooltip 省略）
function appsRender() {
    if (!formattedApps.value.length) return h('span', null, '—')
    if (formattedApps.value.length <= MAX_APP_DISPLAY) {
        return h('span', null, formattedApps.value.map((app, i) => [
            app,
            i < formattedApps.value.length - 1 ? h('span', { class: 'mx-8' }, '') : null,
        ]))
    }
    return h(Tooltip, { placement: 'top', title: () => h('div', null, formattedApps.value.map((app) => h('div', null, app))) }, {
        default: () => h('span', null, [
            ...formattedApps.value.slice(0, MAX_APP_DISPLAY).map((app, i) => [
                app,
                i < MAX_APP_DISPLAY - 1 ? h('span', { class: 'mx-8' }, '') : null,
            ]),
            h('span', { class: 'color-#999' }, `... 等 ${formattedApps.value.length} 个端`),
        ]),
    })
}

const baseItems = computed(() => [
    { key: 'serialNumber', label: '账单编号', content: detail.value.serialNumber },
    { key: 'date', label: '账单周期', content: detail.value.date },
    {
        key: 'status', label: '状态',
        content: () => h('span', { class: detail.value.status === 3 ? 'color-#67c23a' : 'color-#999' },
            `● ${statusLabel[detail.value.status] || '-'}`),
    },
    { key: 'companyName', label: '企业名称', content: detail.value.companyName },
    { key: 'apps', label: '出账App', span: 2, content: appsRender },
    {
        key: 'paymentMethod', label: '收款方向',
        content: () => h(Tag, { color: payDirTag[detail.value.paymentMethod] || 'default' },
            () => payDirLabel[detail.value.paymentMethod] || '-'),
    },
    {
        key: 'isDeductBasePrice', label: '扣除套餐底价',
        content: () => h('div', null, [
            h('div', { class: 'mb-4' }, [
                h('span', { class: 'mr-4' }, '国内：'),
                (detail.value.domesticIsDeductBasePrice ?? detail.value.isDeductBasePrice) === 1
                    ? h('span', { class: 'color-#67c23a' }, '● 是')
                    : h('span', { class: 'color-#999' }, '● 否'),
            ]),
            h('div', null, [
                h('span', { class: 'mr-4' }, '海外：'),
                (detail.value.overseasIsDeductBasePrice ?? detail.value.isDeductBasePrice) === 1
                    ? h('span', { class: 'color-#67c23a' }, '● 是')
                    : h('span', { class: 'color-#999' }, '● 否'),
            ]),
            detail.value.paymentMethod == 1
                ? h('div', { class: 'text-12 color-#999 mt-4' }, '订单产生时已在企业消费账户中扣除')
                : null,
            detail.value.paymentMethod == 2
                ? h('div', { class: 'text-12 color-#999 mt-4' }, '参与本账期抽佣计算')
                : null,
        ]),
    },
    ...(detail.value.isCommission === 1 ? [{
        key: 'isDeductPaymentFee', label: '扣除支付手续费',
        content: () => h('div', null, [
            detail.value.isDeductPaymentFee === 1
                ? h('span', { class: 'color-#67c23a' }, '● 是')
                : h('span', { class: 'color-#999' }, '● 否'),
            detail.value.isDeductPaymentFee === 1
                ? h('div', { class: 'text-12 color-#999 mt-4' }, '参与本账期抽佣基数计算，不单独扣款')
                : h('div', { class: 'text-12 color-#999 mt-4' }, '手续费不参与抽佣基数计算'),
        ]),
    }] : []),
    {
        key: 'settleAccount', label: '结算账户',
        content: () => h(Tag, { color: accountType[detail.value.paymentMethod] || 'blue' },
            () => accountLabel[detail.value.paymentMethod] || '-'),
    },
    ...(detail.value.status == 3 ? [{ key: 'ackBillTime', label: '确认出账时间', content: fmtUnix(detail.value.ackBillTime) }] : []),
    { key: 'billTime', label: '系统出账时间', content: detail.value.billTime ? fmtUnix(detail.value.billTime) : '—' },
])

const orderColumns = computed(() => {
    const columns = [
        {
            title: '订单编号', key: 'orderId', width: 180,
        },
        { title: '支付单号', dataIndex: 'outTradeNo', key: 'outTradeNo', width: 240 },
        {
            title: '订单状态', key: 'status', width: 120,
        },
        {
            title: '套餐信息', key: 'package', width: 220,
        },
        { title: '应用信息', dataIndex: 'appInfo', key: 'appInfo', width: 160 },
        { title: '支付通道', key: 'paymentChannel', width: 120 },
        {
            title: '币种', key: 'currency', width: 80,
        },
        { title: '订单金额', key: 'amount', width: 120 },
        {
            title: '套餐底价', key: 'packageBaseFee', width: 150,
        },
    ]
    if (detail.value.isDeductPaymentFee === 1) {
        columns.push(
            { title: '支付费率', key: 'paymentRate', width: 140 },
            { title: '支付手续费', key: 'paymentFee', width: 120 },
        )
    }
    columns.push(
        {
            title: '是否抽佣', key: 'isCommission', width: 120,
        },
        {
            title: '抽佣比例', key: 'commissionRate', width: 120,
        },
        {
            title: '抽佣金额', key: 'commissionAmount', width: 120,
        },
        { title: '企业结算金额', key: 'settleAmount', width: 170 },
        { title: '支付时间（UTC）', key: 'payTime', width: 180 },
        { title: '退款时间（UTC）', key: 'refundTime', width: 180 },
    )
    return columns
})

const orderScrollX = computed(() => orderColumns.value.reduce((sum, col) => sum + (Number(col.width) || 0), 0))

const orderPagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: orderTotal.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
}))

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    loadOrders()
}

function buildSummaryCards(settleLabel) {
    const cards = [
        { label: '订单笔数', value: `${detail.value.orderCount ?? 0} 笔` },
        { label: '订单总金额', cny: fmtCent(detail.value.orderAmountCny), usd: fmtCent(detail.value.orderAmountUsd) },
        { label: '底价总额', cny: fmtCent(detail.value.packageBaseFeeCny), usd: fmtCent(detail.value.packageBaseFeeUsd) },
    ]
    if (detail.value.isDeductPaymentFee === 1) {
        cards.push({ label: '手续费总额', cny: fmtCent(detail.value.paymentFeeCny), usd: fmtCent(detail.value.paymentFeeUsd) })
    }
    cards.push(
        { label: '抽佣总额', cny: fmtCent(detail.value.commissionAmountCny), usd: fmtCent(detail.value.commissionAmountUsd), warn: true },
        { label: settleLabel, cny: fmtCent(detail.value.settleAmountCny), usd: fmtCent(detail.value.settleAmountUsd), danger: true },
    )
    return cards
}

// 汇总卡片（平台代收款）
const summaryCardsCollect = computed(() => buildSummaryCards('企业结算金额'))

// 汇总卡片（企业自收款）
const summaryCardsSelf = computed(() => buildSummaryCards('平台扣款金额'))
</script>

<template>
    <a-drawer v-model:open="visible" title="账单详情" :size="'75%'" destroy-on-hidden>
        <a-spin :spinning="detailLoading">
            <a-descriptions :column="3" bordered class="mb-20" :items="baseItems" />

            <!-- 平台代收款 -->
            <div v-if="detail.paymentMethod === 2" class="flex gap-16 mb-20">
                <div v-for="card in summaryCardsCollect" :key="card.label" class="summary-card"
                    :class="{ 'summary-card--warn': card.warn, 'summary-card--danger': card.danger }">
                    <div class="summary-label">{{ card.label }}</div>
                    <div class="summary-value">
                        <div v-if="card.value">{{ card.value }}</div>
                        <template v-else>
                            <div>¥ {{ card.cny }}</div>
                            <div>$ {{ card.usd }}</div>
                        </template>
                    </div>
                </div>
            </div>

            <!-- 企业自收款 -->
            <div v-else-if="detail.paymentMethod === 1" class="flex gap-16 mb-20">
                <div v-for="card in summaryCardsSelf" :key="card.label" class="summary-card"
                    :class="{ 'summary-card--warn': card.warn, 'summary-card--danger': card.danger }">
                    <div class="summary-label">{{ card.label }}</div>
                    <div class="summary-value">
                        <div v-if="card.value">{{ card.value }}</div>
                        <template v-else>
                            <div>¥ {{ card.cny }}</div>
                            <div>$ {{ card.usd }}</div>
                        </template>
                    </div>
                </div>
            </div>

            <div class="flex flex-items-center flex-justify-between mb-12">
                <h4 class="font-600">
                    <InfoCircleFilled class="mr-4" />订单明细
                </h4>
                <div class="flex flex-items-center gap-12">
                    <a-input v-model:value="orderIdFilter" placeholder="订单号" allow-clear size="small"
                        style="width: 220px" @press-enter="handleOrderIdSearch" @clear="handleOrderIdSearch" />
                    <a-button size="small" @click="handleOrderIdSearch"><template #icon>
                            <SearchOutlined />
                        </template>查询</a-button>
                    <a-button size="small" @click="handleExport"><template #icon>
                            <DownloadOutlined />
                        </template>导出</a-button>
                </div>
            </div>
            <a-table :data-source="orders" border :loading="orderLoading" :columns="orderColumns"
                :pagination="orderPagination" :scroll="{ x: orderScrollX }" table-layout="fixed" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'orderId'">
                        {{ record.orderId }}
                        <a-button type="link" size="small" class="ml-4" :icon="h(CopyOutlined)"
                            @click="copyOrderId(record.orderId)" />
                    </template>
                    <template v-else-if="column.key === 'outTradeNo'">
                        <div class="trade-no" :title="record.outTradeNo || '—'">{{ record.outTradeNo || '—' }}</div>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag v-if="orderStatusMap[record.status]" :color="orderStatusMap[record.status].type">{{
                            orderStatusMap[record.status].label }}</a-tag>
                        <span v-else>—</span>
                    </template>
                    <template v-else-if="column.key === 'package'">
                        <div>{{ record.packageName || '—' }}</div>
                        <div class="text-12 color-#999">{{ record.packageId || '—' }}</div>
                    </template>
                    <template v-else-if="column.key === 'paymentChannel'">{{ channelKV[record.paymentChannel] ||
                        record.paymentChannel }}</template>
                    <template v-else-if="column.key === 'currency'">
                        <a-tag :color="record.currency === 'CNY' ? 'warning' : 'blue'">{{ record.currency }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'amount'">{{ record.currency === 'CNY' ? '¥' : '$' }} {{
                        (record.amount / 100).toFixed(2) }}</template>
                    <template v-else-if="column.key === 'packageBaseFee'">
                        <span v-if="record.packageDiscountRate && record.packageDiscountRate !== 1">
                            {{ record.currency === 'CNY' ? '¥' : '$' }} {{ fmtCent(record.packageBaseFee) }} * {{
                                (record.packageDiscountRate * 100).toFixed(2) }}%
                        </span>
                        <span v-else>{{ record.currency === 'CNY' ? '¥' : '$' }} {{ fmtCent(record.packageBaseFee)
                            }}</span>
                    </template>
                    <template v-else-if="column.key === 'paymentRate'">{{ feeRateDisplay(record) }}</template>
                    <template v-else-if="column.key === 'paymentFee'">{{ record.currency === 'CNY' ? '¥' : '$' }} {{
                        fmtCent(record.paymentFee) }}</template>
                    <template v-else-if="column.key === 'isCommission'">
                        <a-tag :color="record.isCommission === 1 ? 'success' : 'default'">{{ record.isCommission === 1 ?
                            '是' : '否' }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'commissionRate'">
                        <span v-if="record.isCommission === 1" class="color-#409eff font-600">{{ (record.commissionRate
                            * 100).toFixed(2) }}%</span>
                        <span v-else class="color-#999">—</span>
                    </template>
                    <template v-else-if="column.key === 'commissionAmount'">
                        <span v-if="record.isCommission === 1">{{ record.currency === 'CNY' ? '¥' : '$' }} {{
                            fmtCent(record.commissionAmount) }}</span>
                        <span v-else class="color-#999">—</span>
                    </template>
                    <template v-else-if="column.key === 'settleAmount'">{{ record.currency === 'CNY' ? '¥' : '$' }} {{
                        fmtCent(record.settleAmount) }}</template>
                    <template v-else-if="column.key === 'payTime'">{{ record.payTime ? fmtUnixUTC(record.payTime) : '—'
                        }}</template>
                    <template v-else-if="column.key === 'refundTime'">{{ record.refundTime ?
                        fmtUnixUTC(record.refundTime) : '—' }}</template>
                </template>
            </a-table>
        </a-spin>
    </a-drawer>
</template>

<style scoped>
.trade-no {
    white-space: normal;
    word-break: break-all;
    line-height: 1.4;
}

.summary-card {
    flex: 1;
    padding: 16px;
    border-radius: 6px;
    background: #f5f7fa;
    text-align: center;
}

.summary-card--warn {
    background: #fdf6ec;
}

.summary-card--danger {
    background: #fef0f0;
}

.summary-label {
    font-size: 13px;
    color: #909399;
    margin-bottom: 8px;
}

.summary-value {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
}

.summary-card--warn .summary-value {
    color: #e6a23c;
}

.summary-card--danger .summary-value {
    color: #f56c6c;
}
</style>
