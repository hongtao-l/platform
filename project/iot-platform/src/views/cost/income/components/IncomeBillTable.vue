<script setup>
import { ref, h, computed } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import { getCommissionBillList } from '@/api/finance/profitBill.js'
import { useAppStore } from '@/stores/app.js'
import { formatDateTime } from '@/utils/index.js'
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'

const { message } = App.useApp()

const app = useAppStore()
const { copy: clipboardCopy } = useClipboard()
function copy(text) { if (text) { clipboardCopy(text); message.success('已复制') } }

function fmtCent(val) {
    if (val == null) return '0.00'
    return (Number(val) / 100).toFixed(2)
}

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const summary = ref({})

async function getList() {
    loading.value = true
    try {
        const res = await getCommissionBillList({
            page: page.value,
            pageSize: pageSize.value,
            companyId: app.companyId,
            paymentMethod: 2,
            status: 3,
            isBilled: 1,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
            summary.value = res.data?.summary || {}
        }
    } finally { loading.value = false }
}

function formatApps(row) {
    return (row.appInfoList || []).flatMap(a =>
        (a.systemPlatform || []).map(p =>
            `${a.appName || '未知'} (${platformTypeKV[p.platformType] || '未知'}-${Ragionkv[p.region] || '未知'})`
        )
    )
}

function sumField(field) {
    return (tableData.value.reduce((s, r) => s + (parseFloat(r[field]) || 0), 0) / 100).toFixed(2)
}

function sumFieldCny(field, rateField) {
    return (tableData.value.reduce((s, r) => s + ((parseFloat(r[field]) || 0) * (parseFloat(r[rateField]) || 0)), 0) / 100).toFixed(2)
}

function twoLines(subVal, totalVal, color) {
    return h('div', [
        h('div', { style: { color, fontWeight: 600 } }, `${subVal}`),
        h('div', { style: { color, fontWeight: 700, marginTop: '4px' } }, `${totalVal}`),
    ])
}

// a-table 汇总行：#summary slot 接收当前页数据（此处汇总逻辑与列一一对应，见模板 #summary）
function getSummary(pageData) {
    const s = summary.value
    return [
        h('div', [
            h('div', { style: { fontWeight: 600 } }, '本页小计'),
            h('div', { style: { fontWeight: 700, marginTop: '4px' } }, '总计'),
        ]),
        '', // 账单周期
        '', // 出账App
        '', // 订单笔数
        '', // 抽佣扣手续费
        '', // 订单总金额
        '', // 平台抽佣
        twoLines(`¥ ${sumField('settleAmountCny')}`, `¥ ${fmtCent(s.totalSettleCny)}`, '#67c23a'),
        h('div', [
            h('div', { style: { fontWeight: 600 } }, `$ ${sumField('settleAmountUsd')}`),
            h('div', { style: { fontSize: '12px', color: '#999', marginTop: '2px' } }, `≈ ¥ ${sumFieldCny('settleAmountUsd', 'exchangeRate')}`),
            h('div', { style: { fontWeight: 700, marginTop: '4px' } }, `$ ${fmtCent(s.totalSettleUsd)}`),
            s.totalSettleUsdCny != null
                ? h('div', { style: { fontSize: '12px', color: '#999', marginTop: '2px' } }, `≈ ¥ ${fmtCent(s.totalSettleUsdCny)}`)
                : null,
        ]),
        twoLines(`¥ ${sumField('profitAmount')}`, `¥ ${fmtCent(s.totalProfitAmount)}`, '#e6a23c'),
        '', // 确认出账时间
    ]
}

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}

const columns = [
    { title: '账单编号', dataIndex: 'serialNumber', key: 'serialNumber', width: 170 },
    { title: '账单周期', dataIndex: 'date', key: 'date', width: 110 },
    { title: '出账App', dataIndex: 'appInfoList', key: 'apps', width: 210 },
    { title: '订单笔数', dataIndex: 'orderCount', key: 'orderCount', width: 100 },
    { title: '抽佣扣手续费', dataIndex: 'isDeductPaymentFee', key: 'isDeductPaymentFee', width: 120 },
    { title: '订单总金额', dataIndex: 'orderAmountCny', key: 'orderAmount', width: 140 },
    { title: '平台抽佣', dataIndex: 'commissionAmountCny', key: 'commission', width: 140 },
    { title: '结算金额(CNY)', dataIndex: 'settleAmountCny', key: 'settleCny', width: 140 },
    { title: '结算金额(USD)', dataIndex: 'settleAmountUsd', key: 'settleUsd', width: 170 },
    { title: '收益总额(CNY)', dataIndex: 'profitAmount', key: 'profit', width: 140 },
    { title: '确认出账时间', dataIndex: 'ackBillTime', key: 'ackBillTime', width: 150 },
]

getList()
</script>

<template>
    <a-table :data-source="tableData" :loading="loading" bordered :columns="columns"
        row-key="serialNumber" :scroll="{ x: 1590 }" :pagination="tablePagination"
        @change="handleTableChange">
        <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'serialNumber'">
                {{ record.serialNumber }}
                <a-button v-if="record.serialNumber" type="link" size="small" class="p-0 ml-4" @click="copy(record.serialNumber)">
                    <template #icon><CopyOutlined /></template>
                </a-button>
            </template>
            <template v-else-if="column.key === 'apps'">
                <template v-if="formatApps(record).length">
                    <a-popover v-if="formatApps(record).length > 2" trigger="hover" placement="top" :styles="{ content: { width: '300px' } }">
                        <template #content>
                            <div v-for="(a, i) in formatApps(record)" :key="i" style="line-height: 1.8">{{ a }}</div>
                        </template>
                        <div>
                            <div v-for="(a, i) in formatApps(record).slice(0, 2)" :key="i">{{ a }}</div>
                            <div class="text-12 color-#409eff cursor-pointer">
                                等 {{ formatApps(record).length }} 个端...
                            </div>
                        </div>
                    </a-popover>
                    <template v-else>
                        <div v-for="(a, i) in formatApps(record)" :key="i">{{ a }}</div>
                    </template>
                </template>
                <span v-else>—</span>
            </template>
            <template v-else-if="column.key === 'orderCount'">{{ record.orderCount ?? 0 }} 笔</template>
            <template v-else-if="column.key === 'isDeductPaymentFee'">
                <span :class="record.isDeductPaymentFee === 1 ? 'color-#67c23a' : 'color-#999'">
                    ● {{ record.isDeductPaymentFee === 1 ? '扣除' : '不扣' }}
                </span>
            </template>
            <template v-else-if="column.key === 'orderAmount'">
                <div>¥ {{ fmtCent(record.orderAmountCny) }}</div>
                <div class="text-12 color-#999">$ {{ fmtCent(record.orderAmountUsd) }}</div>
            </template>
            <template v-else-if="column.key === 'commission'">
                <div class="color-#e6a23c font-600">¥ {{ fmtCent(record.commissionAmountCny) }}</div>
                <div class="text-12 color-#e6a23c">$ {{ fmtCent(record.commissionAmountUsd) }}</div>
            </template>
            <template v-else-if="column.key === 'settleCny'">
                <div class="color-#67c23a font-600">¥ {{ fmtCent(record.settleAmountCny) }}</div>
            </template>
            <template v-else-if="column.key === 'settleUsd'">
                <div>$ {{ fmtCent(record.settleAmountUsd) }}</div>
                <div v-if="record.exchangeRate" class="text-12 color-#999">× {{ record.exchangeRate }}</div>
                <div v-if="record.exchangeRate && record.settleAmountUsd" class="text-12 color-#999">= ¥ {{ (record.settleAmountUsd * record.exchangeRate / 100).toFixed(2) }}</div>
            </template>
            <template v-else-if="column.key === 'profit'">
                <div class="color-#e6a23c font-600">¥ {{ fmtCent(record.profitAmount) }}</div>
            </template>
            <template v-else-if="column.key === 'ackBillTime'">{{ formatDateTime(record.ackBillTime) || '-' }}</template>
        </template>

        <template #summary="pageData">
            <a-table-summary>
                <a-table-summary-row>
                    <template v-for="(cell, i) in getSummary(pageData)" :key="i">
                        <a-table-summary-cell :index="i">
                            <span v-if="cell === ''">—</span>
                            <component v-else :is="cell" />
                        </a-table-summary-cell>
                    </template>
                </a-table-summary-row>
            </a-table-summary>
        </template>
    </a-table>
</template>

<style scoped>
</style>
