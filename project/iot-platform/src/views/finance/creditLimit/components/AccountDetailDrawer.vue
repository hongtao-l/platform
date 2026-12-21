<script setup>
import { ref, watch, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, DownloadOutlined, SwapOutlined } from '@antdv-next/icons'
import { getCreditLimitDetail } from '@/api/finance/index.js'
import { tradeRecordList, tradeTypeList, exportTradeRecord } from '@/api/fund/index'
import { fen2yuan } from '@/utils/index.js'
import { isLegacyTradeOriginalAmount } from '@/utils/tradeRecord.js'
import { saveAs } from '@/utils/download.js'
import ChargebackDrawer from './ChargebackDrawer.vue'
import dayjs from 'dayjs'

const visible = defineModel({ default: false })
const props = defineProps({ row: { type: Object, default: null } })
const emit = defineEmits(['success'])

const companyInfo = ref({})
const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const typeList = ref([])
const tradeTypeLabels = ref({})

const queryForm = ref({ serialNumber: '', tradeSummary: '', typeValueList: [], tradeTime: [] })
const orderBy = ref('created_at')
const orderType = ref('desc')
const chargebackVisible = ref(false)
const timezoneMode = ref('utc8')

const timezoneOptions = [
    { label: 'UTC时间', value: 'utc' },
    { label: 'UTC+8时间', value: 'utc8' },
]

function fmtYuan(fen) {
    if (fen == null) return '-'
    return (fen / 100).toFixed(2)
}

// 交易折扣展示：仅 0 < 折扣 < 1 显示百分比；0、1 及其他值统一显示 "-"
function formatTradeDiscount(value) {
    const rate = Number(value)
    if (rate > 0 && rate < 1) return `${(rate * 100).toFixed(2).replace(/\.00$/, '')}%`
    return '-'
}

function balanceColor(fen) {
    if (fen == null) return ''
    return fen < 0 ? '#f56c6c' : fen > 0 ? '#67c23a' : ''
}

async function loadCompanyInfo() {
    if (!props.row?.companyId) return
    try {
        const res = await getCreditLimitDetail({ companyId: props.row.companyId })
        if (res.code === 0) companyInfo.value = res.data || {}
    } catch {}
}

async function getTradeTypes() {
    const res = await tradeTypeList()
    if (res.code === 0) {
        typeList.value = res.data || []
        function buildLabels(list) {
            list.forEach(item => {
                tradeTypeLabels.value[item.value] = item.key
                if (item.subList?.length) buildLabels(item.subList)
            })
        }
        buildLabels(res.data || [])
    }
}

function buildParams() {
    const params = {}
    if (queryForm.value.serialNumber) params.serialNumber = queryForm.value.serialNumber
    if (queryForm.value.tradeSummary) params.tradeSummary = queryForm.value.tradeSummary
    const typeValues = queryForm.value.typeValueList
    if (typeValues?.length > 0) {
        const typeSet = new Set()
        const tradeTypeSet = new Set()
        const tradeSubTypeSet = new Set()
        typeValues.forEach((path) => {
            if (Array.isArray(path)) {
                if (path[0] != null) typeSet.add(path[0])
                if (path[1] != null) tradeTypeSet.add(path[1])
                if (path[2] != null) tradeSubTypeSet.add(path[2])
            } else if (path != null) {
                typeSet.add(path)
            }
        })
        if (typeSet.size > 0) params.type = Array.from(typeSet)
        if (tradeTypeSet.size > 0) params.tradeType = Array.from(tradeTypeSet)
        if (tradeSubTypeSet.size > 0) params.tradeSubType = Array.from(tradeSubTypeSet)
    }
    if (queryForm.value.tradeTime?.length === 2) {
        let startTime = queryForm.value.tradeTime[0].unix()
        let endTime = queryForm.value.tradeTime[1].unix()
        // UTC 模式：picker 返回本地(CST)零点 dayjs，+28800 转为 UTC 零点
        if (timezoneMode.value === 'utc') {
            startTime = startTime + 28800
            endTime = endTime + 28800
        }
        // UTC+8 模式：picker 返回的就是 CST 零点时间戳，直接用
        params.createdStartTime = startTime
        params.createdEndTime = endTime
    }
    return params
}

async function getList() {
    if (!props.row?.companyId) return
    loading.value = true
    try {
        const res = await tradeRecordList({
            companyId: props.row.companyId,
            ...buildParams(),
            page: page.value,
            pageSize: pageSize.value,
            orderBy: orderBy.value,
            orderType: orderType.value,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

function handleSearch() { page.value = 1; getList() }

// 时区切换时清空已选时间
function onTimezoneChange() {
    queryForm.value.tradeTime = []
}

function handleReset() {
    queryForm.value = { serialNumber: '', tradeSummary: '', typeValueList: [], tradeTime: [] }
    orderBy.value = 'created_at'; orderType.value = 'desc'
    page.value = 1; getList()
}

function handleTableChange(pagination, filters, sorter) {
    if (pagination) {
        page.value = pagination.current || page.value
        pageSize.value = pagination.pageSize || pageSize.value
    }
    if (sorter && sorter.field) {
        if (sorter.field === 'createdAt') orderBy.value = 'created_at'
        orderType.value = sorter.order === 'ascend' ? 'asc' : 'desc'
    }
    getList()
}

async function handleExport() {
    try {
        const res = await exportTradeRecord({
            companyId: props.row.companyId,
            ...buildParams(),
            orderBy: orderBy.value,
            orderType: orderType.value,
        })
        saveAs(res, `收支明细_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
    } catch (e) { console.error('导出失败:', e) }
}

function getTradeLabel(row) {
    const typeName = row.type === 1 ? '收入' : '支出'
    const tradeTypeName = tradeTypeLabels.value[row.tradeType] || ''
    const subTypeName = tradeTypeLabels.value[row.tradeSubType] || ''
    if (subTypeName && tradeTypeName) return `${typeName}-${tradeTypeName}-${subTypeName}`
    if (subTypeName) return `${typeName}-${subTypeName}`
    if (tradeTypeName) return `${typeName}-${tradeTypeName}`
    return typeName
}

// 格式化 UTC 时间
function fmtUTC(ts) {
    return ts ? dayjs.unix(ts).utc().format('YYYY-MM-DD HH:mm:ss') + ' (UTC)' : '--'
}

// 格式化 UTC+8 时间
function fmtUTC8(ts) {
    return ts ? dayjs.unix(ts).utcOffset(8).format('YYYY-MM-DD HH:mm:ss') + ' (UTC+8)' : '--'
}

function openChargeback() { chargebackVisible.value = true }
function onChargebackSuccess() { loadCompanyInfo(); getList(); emit('success') }

// 关闭冲账管理抽屉时，刷新账户余额
watch(chargebackVisible, (val) => {
    if (!val) loadCompanyInfo()
})

watch(visible, (val) => {
    if (val && props.row?.companyId) {
        queryForm.value = { serialNumber: '', tradeSummary: '', typeValueList: [], tradeTime: [] }
        page.value = 1
        loadCompanyInfo()
        getList()
        if (!typeList.value.length) getTradeTypes()
    }
})

const summaryItems = computed(() => [
    { key: 'name', label: '企业名称', content: companyInfo.value.companyId ? props.row?.companyName : '-' },
    { key: 'id', label: '企业ID', content: companyInfo.value.companyId || props.row?.companyId || '-' },
    { key: 'balance', label: '账户余额' },
    { key: 'limit', label: '信用配额', content: '¥' + fmtYuan(companyInfo.value.limit) },
])

const columns = [
    // 收支类型不换行：最宽标签「支出-私有云费用-COS对象存储」实测 184.8px（a-tag 12px 字号），
    // 单元格 padding-inline 各 16px ⇒ 单行放下需 216.8px，故列宽取 230（可用 198，余量 13）。
    // ellipsis 仅作兜底：将来若出现更长类型，单元格裁剪而不是越界压到「交易摘要」（页面设计 §八 v3）
    { key: 'type', title: '收支类型', width: 230, ellipsis: true },
    // v64：同收支明细，长摘要省略 + hover 看全文
    // showTitle:false 关掉 antd 写在 td 上的原生 title（浏览器控制延迟约 1s 才弹出），
    // 改用 #bodyCell 里的 a-tooltip（antdv 默认 mouseEnterDelay 0.1s，见页面设计 §九）
    { key: 'tradeSummary', title: '交易摘要', dataIndex: 'tradeSummary', width: 300, ellipsis: { showTitle: false } },
    { key: 'tradeCurrency', title: '交易币种', dataIndex: 'tradeCurrency', width: 110 },
    { key: 'tradeOriginalAmount', title: '交易原价', width: 130 },
    { key: 'tradeDiscount', title: '交易折扣', width: 100 },
    { key: 'tradeAmount', title: '交易折后价', width: 130 },
    { key: 'exchangeRate', title: '结算汇率', dataIndex: 'exchangeRate', width: 110 },
    { key: 'amount', title: '结算CNY', width: 130 },
    { key: 'accountBalance', title: '账户余额CNY', width: 150 },
    { key: 'createdAt', title: '收支时间', dataIndex: 'createdAt', width: 220, sorter: true },
    { key: 'serialNumber', title: '业务单号', dataIndex: 'serialNumber', width: 180 },
]

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))
</script>

<template>
    <a-drawer v-model:open="visible" :title="`账户明细 - ${row?.companyName || ''}`" :size="1200" destroy-on-hidden>
        <a-descriptions :items="summaryItems" :column="2" bordered class="mb-16" size="small">
            <template #contentRender="{ item }">
                <template v-if="item.key === 'balance'">
                    <span :style="{ color: balanceColor(companyInfo.balance), fontSize: '18px', fontWeight: 600 }">
                        ¥{{ fmtYuan(companyInfo.balance) }}
                    </span>
                </template>
            </template>
        </a-descriptions>

        <a-card variant="borderless">
            <template #title><span class="font-600">收支明细</span></template>

            <a-form :model="queryForm" layout="inline" class="mb-8">
                <a-form-item>
                    <a-input v-model:value="queryForm.serialNumber" placeholder="输入业务单号" allow-clear style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="queryForm.tradeSummary" placeholder="输入交易摘要" allow-clear style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-cascader v-model:value="queryForm.typeValueList" :options="typeList" style="width: 240px"
                        allow-clear placeholder="请选择收支类型（可多选）" multiple
                        :field-names="{ label: 'key', value: 'value', children: 'subList' }" change-on-select />
                </a-form-item>
                <a-form-item>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <a-select v-model:value="timezoneMode" :options="timezoneOptions" @change="onTimezoneChange"
                            style="width: 120px" />
                        <a-range-picker v-model:value="queryForm.tradeTime" separator="→" format="YYYY-MM-DD"
                            :placeholder="['开始日期', '结束日期']" style="width: 260px" />
                    </div>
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

            <div class="flex justify-end mb-8 gap-8">
                <a-button @click="handleExport">
                    <template #icon><DownloadOutlined /></template>导出
                </a-button>
                <a-button color="gold" variant="solid" @click="openChargeback"><template #icon><SwapOutlined /></template>冲账</a-button>
            </div>

            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered :pagination="tablePagination"
                :scroll="{ x: 1800 }" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'type'">
                        <!-- 不换行，靠加宽列（230px）单行放下最长类型；a-tag 内只放一个文本节点（Tag 只取第一个子节点） -->
                        <a-tag :color="record.type === 1 ? 'green' : 'red'">{{ getTradeLabel(record) }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'tradeSummary'">
                        <!-- 原生 title 的悬浮延迟由浏览器控制（实测约 1s 才出现），改用 a-tooltip（默认 0.1s） -->
                        <a-tooltip :title="record.tradeSummary" placement="topLeft" :mouse-enter-delay="0.1">
                            <span class="trade-summary-ellipsis">{{ record.tradeSummary }}</span>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'amount'">
                        <span :style="{ color: record.type === 1 ? '#67c23a' : '#f56c6c', fontWeight: 600 }">
                            {{ record.type === 1 ? '+' : '-' }}¥{{ fen2yuan(record.amount) }}
                        </span>
                    </template>
                    <template v-else-if="column.key === 'tradeOriginalAmount'">
                        <span v-if="isLegacyTradeOriginalAmount(record)">-</span>
                        <span v-else :style="{ color: record.type === 1 ? '#67c23a' : '#f56c6c' }">
                            {{ record.type === 1 ? '+' : '-' }}{{ fen2yuan(record.tradeOriginalAmount) }}
                        </span>
                    </template>
                    <template v-else-if="column.key === 'tradeDiscount'">
                        <span>{{ formatTradeDiscount(record.tradeDiscount) }}</span>
                    </template>
                    <template v-else-if="column.key === 'tradeAmount'">
                        <span :style="{ color: record.type === 1 ? '#67c23a' : '#f56c6c' }">
                            {{ record.type === 1 ? '+' : '-' }}{{ fen2yuan(record.tradeAmount) }}
                        </span>
                    </template>
                    <template v-else-if="column.key === 'accountBalance'">
                        <span class="font-600">¥{{ fen2yuan(record.accountBalance) }}</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        <div>{{ fmtUTC(record.createdAt) }}</div>
                        <div class="text-12" style="color: #909399;">{{ fmtUTC8(record.createdAt) }}</div>
                    </template>
                </template>
                <template #emptyText>暂无收支记录</template>
            </a-table>
        </a-card>

        <ChargebackDrawer v-model="chargebackVisible" :company-id="row?.companyId" :company-name="row?.companyName"
            :current-balance="row?.balance" @success="onChargebackSuccess" />
    </a-drawer>
</template>

<style scoped>
/* 交易摘要：单元格内单行省略。
   列上已用 `ellipsis: { showTitle: false }` 关掉 antd 写在 td 上的原生 title（浏览器控制延迟约 1s），
   悬浮提示改由 #bodyCell 里的 a-tooltip 提供（antdv 默认 mouseEnterDelay 0.1s），此处只负责省略号。 */
.trade-summary-ellipsis {
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
</style>
