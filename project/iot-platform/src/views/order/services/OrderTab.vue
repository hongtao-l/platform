<script setup>
import SearchForm from './searchForm.vue'
import Detail from './detail.vue'
import Refund from './refund.vue'
import FilterTableColumn from '@/components/filterTableColumn/index.vue'
import { orderSourceTags, applicationDirectionTags, subscriptionTag, paymentMethodText } from './helper.js'
import { trialTag, trialDurationText } from '@/utils/orderTrial.js'
import { canRefundRow, canRefundTab, emptyText, buildQueryParams, ORDER_TAB_VAS, ORDER_TAB_SHARE_PLATFORM } from './tabMeta.js'
import { getTabApi } from './tabsApi.js'
import { fmtUnix, fmtUnixUTC } from '@/utils/index.js'
import { channelKV, platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu'
import { useAppStore } from '@/stores/app.js'
import { App } from 'antdv-next'
import { UploadOutlined, SettingOutlined, EyeOutlined, UndoOutlined } from '@antdv-next/icons'

const props = defineProps({
    /**
     * tab 标识：'vas' App订单（原「增值服务订单」；仅本企业自有订单） | 'share' 分成订单（仅分入本企业，只读）
     * 决定用哪一组接口、是否可退款、空态文案
     */
    mode: {
        type: String,
        default: ORDER_TAB_VAS,
    },
})

const { modal } = App.useApp()

// 当前 tab 的接口集合（两 tab 的查询/导出/统计/套餐/列配置完全成对，见 tabMeta.js / tabsApi.js）
const api = computed(() => getTabApi(props.mode))

// 平台「企业分成订单」：订单 × 批次展示、无详情/无列表配置/可导出
const isPlatformShare = computed(() => props.mode === ORDER_TAB_SHARE_PLATFORM)

// 导出耗时估算：46000 条 ≈ 20s，约 2300 条/秒
const EXPORT_ROWS_PER_SEC = 2300

// ==================== 列配置 ====================
const allColumns = ref([
    { label: '订单编号', value: 'orderId' },
    { label: '应用信息', value: 'appInfo' },
    { label: '支付时间', value: 'paymentTime' },
    { label: '同步时间(UTC)', value: 'syncTime' },
    { label: '退款时间', value: 'refundTime' },
    { label: '是否试用', value: 'isTrial' },
    { label: '试用时长', value: 'trialDuration' },
    { label: '最后退款', value: 'lastRefundTime' },
    { label: '退款总额', value: 'refundTotalAmount' },
    { label: '产品信息', value: 'productInfo' },
    { label: 'license', value: 'license' },
    { label: '用户ID', value: 'userId' },
    { label: 'App企业', value: 'appCompany' },
    { label: '设备企业', value: 'deviceCompany' },
    { label: '支付通道', value: 'paymentChannel' },
    { label: '收款方式', value: 'paymentMethod' },
    { label: '支付币种', value: 'currency' },
    { label: '订单状态', value: 'status' },
    { label: '优惠券码', value: 'couponCode' },
    { label: '优惠金额', value: 'discountAmount' },
    { label: '支付金额', value: 'amount' },
    { label: '套餐信息', value: 'packageInfo' },
    { label: '订单来源', value: 'orderType' },
    { label: '应用方向', value: 'applicationDirection' },
    { label: '是否订阅', value: 'isSubscription' },
    { label: '支付单号', value: 'outTradeNo' },
    { label: '套餐底价', value: 'packageBasePrice' },
])

// 默认已选列（与截图穿梭框右侧一致）
const selectedColumns = ref([
    'orderId', 'appInfo', 'payTime', 'productInfo', "license",
    'userId', 'appCompany', 'deviceCompany', 'paymentChannel', 'paymentMethod', 'currency', 'applicationDirection', 'orderType',
    'lastRefundTime', 'refundTotalAmount', 'amount', 'syncTime',
])

const showColumnConfig = ref(false)

const hasCol = (key) => isPlatformShare.value || selectedColumns.value.includes(key)

// ==================== 搜索表单 ====================
// 由 searchForm 子组件内部维护，search/reset 时同步过来
const searchForm = reactive({})

const handleReset = () => {
    page.value = 1
    getList()
}

// ==================== 列表数据 ====================
const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 金额汇总：支付/退款双行统计（总计来自后端，本页小计前端计算）
const summary = ref(null)
const summaryLoading = ref(false)
// 上一次有效数值，接口失败时保留（RULE-005）
const lastValidSummary = ref(null)
// 模板中统一取数：优先当前数据，回退到上次有效值
const statsData = computed(() => summary.value || lastValidSummary.value || {})

// 本页小计：遍历当前页订单列表，按币种聚合
// 订单总额 = 当前页所有订单 amount 相加（不区分状态）
// 订单退款 = 当前页状态为 2 或 3 的订单 amount 相加
const pageSubtotal = computed(() => {
    const r = { paymentCny: 0, paymentUsd: 0, refundCny: 0, refundUsd: 0 }
    for (const o of tableData.value) {
        const amt = o.amount || 0
        // 订单总额：当前页全部订单
        o.currency === 'USD' ? (r.paymentUsd += amt) : (r.paymentCny += amt)
        // 订单退款：状态为 2（全额退款）或 3（部分退款）
        if (o.status === 2 || o.status === 3) {
            o.currency === 'USD' ? (r.refundUsd += amt) : (r.refundCny += amt)
        }
    }
    return r
})

// 获取支付时间查询参数：根据 timezoneMode 决定如何解释 picker 返回的时间戳
// searchForm 同步过来的 payTime 是秒时间戳数组
// services.js 会对 paymentEndTime 做 getEndTimeStamp(+24h)
const getPayTimeParams = () => {
    const payTime = searchForm.payTime
    if (payTime?.length === 2) {
        let startTime = parseInt(payTime[0], 10)
        let endTime = parseInt(payTime[1], 10)
        // UTC 模式：picker 返回本地(CST)零点时间戳，+28800 转为 UTC 零点
        if (searchForm.timezoneMode === 'utc') {
            startTime = startTime + 28800
            endTime = endTime + 28800
        }
        return {
            paymentStartTime: startTime,
            paymentEndTime: endTime,
        }
    }
    return {}
}

// 获取同步时间查询参数：口径固定 UTC（无 UTC+8 切换），picker 返回本地零点时间戳，
// +28800 转为 UTC 零点；后端按 order.created_at 过滤。
const getSyncTimeParams = () => {
    const syncTime = searchForm.syncTime
    if (syncTime?.length === 2) {
        return {
            createdStartTime: parseInt(syncTime[0], 10) + 28800,
            createdEndTime: parseInt(syncTime[1], 10) + 28800,
        }
    }
    return {}
}

// 获取最后退款时间查询参数：与支付时间同一套时区解释规则
const getLastRefundParams = () => {
    const lastRefundTime = searchForm.lastRefundTime
    if (lastRefundTime?.length === 2) {
        let startTime = parseInt(lastRefundTime[0], 10)
        let endTime = parseInt(lastRefundTime[1], 10)
        // UTC 模式：picker 返回本地(CST)零点时间戳，+28800 转为 UTC 零点
        if (searchForm.timezoneMode === 'utc') {
            startTime = startTime + 28800
            endTime = endTime + 28800
        }
        return {
            lastRefundStartTime: startTime,
            lastRefundEndTime: endTime,
        }
    }
    return {}
}

const fmtPrice = (fen) => (fen != null ? (fen / 100).toFixed(2) : '0.00')

// 退款总额按订单币种汇总，展示时带币种符号消歧
const currencySymbolMap = { CNY: '¥', USD: '$' }
const currencySymbol = (val) => currencySymbolMap[val] || ''

// RULE-006: 笔数为 0 展示 "0"，金额为 0 展示 "—"
const displayStatCount = (val) => (val != null ? val : 0)
const displayStatAmount = (val) => (val != null ? (val / 100).toFixed(2) : '—')

// 搜索后必须回到第 1 页：否则会带着旧页码请求，筛选后结果不足该页时列表空白
const handleSearch = () => {
    page.value = 1
    getList()
}
const getList = async () => {
    loading.value = true
    summaryLoading.value = true
    try {
        // 第三个参数传 mode：分成订单 tab 会在参数里剔除 deviceCompanyId（该 tab 无此搜索项）
        const params = buildQueryParams(searchForm, { ...getPayTimeParams(), ...getSyncTimeParams() }, props.mode)
        // 统计接口与列表接口互不依赖（本页小计由前端从 tableData 计算），并行加载
        const [listRes, summaryRes] = await Promise.all([
            // 列表额外带上「最后退款」时间筛选；统计接口不带 —— 统计不受该筛选影响（产品口径）
            api.value.list({ ...params, ...getLastRefundParams(), page: page.value, pageSize: pageSize.value }),
            api.value.statistics(params),
        ])
        // data 可能为 null（如 DID 未查到设备），需兜底，避免解引用报错导致旧数据残留
        const listData = listRes.data || {}
        tableData.value = listData.list || []
        total.value = listData.page?.totalCount || 0
        // data 为 null 时置为零值统计（与后端空结果响应一致），展示 0 而不是旧数据或「暂无汇总数据」
        const summaryData = summaryRes.data || {
            paymentCount: 0,
            paymentTotalAmountCny: 0,
            paymentTotalAmountUsd: 0,
            refundCount: 0,
            refundTotalAmountCny: 0,
            refundTotalAmountUsd: 0,
        }
        summary.value = summaryData
        lastValidSummary.value = summaryData
    } catch {
        // 接口异常时保留上次有效统计（RULE-005）
        summary.value = null
    } finally {
        loading.value = false
        summaryLoading.value = false
    }
}

// ==================== 详情 ====================
const showDetail = ref(false)
const detailData = ref({})

const openDetail = (row) => {
    detailData.value = row
    showDetail.value = true
}

// ==================== 退款 ====================
const showRefund = ref(false)
const refundRow = ref({})

const openRefund = (row) => {
    refundRow.value = row
    showRefund.value = true
}

const handleRefundConfirm = () => {
    getList()
}

const statusMap = {
    1: { label: '已支付', color: 'success' },
    2: { label: '已全额退款', color: 'error' },
    3: { label: '已部分退款', color: 'warning' },
    4: { label: '已作废', color: 'default' },
}

// ==================== 导出 ====================
const exportLoading = ref(false)

// 根据 totalCount 动态计算超时时间（含 50% 余量）
const getExportTimeout = () => {
    const estimatedSec = total.value / EXPORT_ROWS_PER_SEC
    return Math.max(30000, Math.ceil(estimatedSec * 1.5 * 1000))
}

const doExport = async () => {
    exportLoading.value = true
    try {
        // 导出必须与列表口径完全一致，故同样经 buildQueryParams 组装
        // （原实现直接展开 searchForm，会漏掉分成 tab 的 deviceCompanyId 剔除）
        const result = await api.value.export({
            ...buildQueryParams(searchForm, { ...getPayTimeParams(), ...getSyncTimeParams(), ...getLastRefundParams() }, props.mode),
        }, getExportTimeout());
        if (result.code === 0) {
            window.open(result.data.fileUrl)
        }
    } finally {
        exportLoading.value = false
    }
}

const handleExport = () => {
    const totalCount = total.value
    const estimatedSec = Math.ceil(totalCount / EXPORT_ROWS_PER_SEC)

    // 预估超过 5 秒则提示用户
    if (estimatedSec > 5) {
        modal.confirm({
            title: '提示',
            content: `当前导出约 ${totalCount} 条数据，预计耗时 ${estimatedSec} 秒，导出时间可能较长，是否继续？`,
            okText: '继续导出',
            cancelText: '取消',
            onOk: doExport,
        })
        return
    }
    doExport()
}
const currencyMap = { CNY: '人民币', USD: '美元' }
const getCurrency = (val) => currencyMap[val] || val || '-'



function getPayChannel(key) {
    return channelKV[key] || '-'
}
// ==================== 列配置持久化 ====================
let viewConfigLoaded = false

const loadViewConfig = async () => {
    // 平台「企业分成订单」按 PRD 不做列配置持久化，默认展示全量列
    if (isPlatformShare.value) {
        viewConfigLoaded = true
        return
    }
    try {
        const res = await api.value.getViewConfig()
        const raw = res.data?.viewConfig
        if (raw) {
            const cols = JSON.parse(raw)
            if (Array.isArray(cols) && cols.length) {
                selectedColumns.value = cols
            }
        }
        // 空字符串或无配置 = 首次进入，用本地默认值初始化远端
        if (!raw) {
            await api.value.setViewConfig(JSON.stringify(selectedColumns.value))
        }
    } catch { } finally {
        viewConfigLoaded = true
    }
}

watch(selectedColumns, async (val) => {
    if (!viewConfigLoaded || isPlatformShare.value) return
    await api.value.setViewConfig(JSON.stringify(val))
}, { deep: true })

onMounted(() => {
    loadViewConfig()
    getList()
})

const appStore = useAppStore()

// 退款弹窗仅「App订单」tab 挂载（平台与企业账号都要挂；分成订单 tab 恒不挂载，见 tabMeta.canRefundTab）
const refundTabVisible = computed(() => canRefundTab(props.mode))

// 当前登录账号上下文：退款入口的行级判据需要（平台账号不受企业与收款方式限制）
const isPlatform = computed(() => appStore.isPlatform)
const currentCompanyId = computed(() => appStore.companyId)

// 行级退款入口（判据与后端 refundVasOrderLogic 授权对齐，详见 tabMeta.canRefundRow）
const showRefundBtn = (row) => canRefundRow({
    mode: props.mode,
    row,
    isPlatform: isPlatform.value,
    currentCompanyId: currentCompanyId.value,
})

// ==================== 表格列 ====================
const columns = computed(() => {
    const list = [{ title: '序号', key: 'index', width: 60, align: 'center' }]
    if (hasCol('orderId')) list.push({ title: '订单编号', dataIndex: 'orderId', key: 'orderId', width: 260, ellipsis: true })
    // 平台「企业分成订单」：一行 = 订单 × 批次，需展示分成关系
    if (isPlatformShare.value) {
        list.push({ title: '分成上级', key: 'fromCompany', width: 180 })
        list.push({ title: '分成下级', key: 'toCompany', width: 180 })
        list.push({ title: '分成比例', key: 'shareRate', width: 100, align: 'center' })
    }
    if (hasCol('status')) list.push({ title: '订单状态', key: 'status', width: 100 })
    if (hasCol('appInfo')) list.push({ title: '应用信息', key: 'appInfo', width: 220 })
    if (hasCol('license')) list.push({ title: 'License', dataIndex: 'license', key: 'license', width: 180, align: 'center' })
    if (hasCol('paymentTime')) list.push({ title: '支付时间', key: 'paymentTime', width: 220 })
    if (hasCol('syncTime')) list.push({ title: '同步时间(UTC)', key: 'syncTime', width: 180 })
    if (hasCol('refundTime')) list.push({ title: '退款时间', key: 'refundTime', width: 200 })
    // 是否试用 / 试用时长（trial_duration 拼接 trial_unit）：紧跟在「退款时间」右侧。
    // 平台「企业分成订单」为订单×批次 pair 查询、无试用字段取数，故该 tab 不渲染这两列。
    if (!isPlatformShare.value && hasCol('isTrial')) list.push({ title: '是否试用', key: 'isTrial', width: 90, align: 'center' })
    if (!isPlatformShare.value && hasCol('trialDuration')) list.push({ title: '试用时长', key: 'trialDuration', width: 100, align: 'center' })
    if (hasCol('lastRefundTime')) list.push({ title: '最后退款', key: 'lastRefundTime', width: 200 })
    if (hasCol('refundTotalAmount')) list.push({ title: '退款总额', key: 'refundTotalAmount', width: 120 })
    if (hasCol('packageInfo')) list.push({ title: '套餐信息', key: 'packageInfo', width: 240 })
    if (hasCol('orderType')) list.push({ title: '订单来源', key: 'orderType', width: 120, align: 'center' })
    if (hasCol('applicationDirection')) list.push({ title: '应用方向', key: 'applicationDirection', width: 100, align: 'center' })
    if (hasCol('productInfo')) list.push({ title: '产品信息', key: 'productInfo', width: 180 })
    if (hasCol('paymentChannel')) list.push({ title: '支付通道', key: 'paymentChannel', width: 100 })
    if (hasCol('paymentMethod')) list.push({ title: '收款方式', key: 'paymentMethod', width: 110 })
    if (hasCol('currency')) list.push({ title: '支付币种', key: 'currency', width: 90 })
    // 纯数据列必须写 dataIndex，否则单元格静默空白
    if (hasCol('couponCode')) list.push({ title: '优惠券码', dataIndex: 'couponCode', key: 'couponCode', width: 160, ellipsis: true })
    if (hasCol('discountAmount')) list.push({ title: '优惠金额', key: 'discountAmount', width: 110 })
    if (hasCol('amount')) list.push({ title: '支付金额', key: 'amount', width: 100 })
    if (hasCol('deviceCompany')) list.push({ title: '设备企业', key: 'deviceCompany', width: 160 })
    if (hasCol('appCompany')) list.push({ title: 'App企业', key: 'appCompany', width: 160 })
    if (hasCol('userId')) list.push({ title: '用户ID', dataIndex: 'userId', key: 'userId', width: 120, ellipsis: true })
    if (hasCol('isSubscription')) list.push({ title: '是否订阅', key: 'isSubscription', width: 90, align: 'center' })
    if (hasCol('outTradeNo')) list.push({ title: '支付单号', dataIndex: 'outTradeNo', key: 'outTradeNo', width: 200, ellipsis: true })
    if (hasCol('packageBasePrice')) list.push({ title: '套餐底价', key: 'packageBasePrice', width: 120 })
    // 平台「企业分成订单」为纯只读列表，不提供操作列（无详情/无退款）
    if (!isPlatformShare.value) {
        list.push({ title: '操作', key: 'action', width: refundTabVisible.value ? 180 : 100, align: 'center', fixed: 'right' })
    }
    return list
})

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 平台「企业分成订单」：同一订单可命中多条批次，行键必须带 batchId
const tableRowKey = (row) => (isPlatformShare.value ? `${row.orderId}-${row.batchId}` : row.orderId)

const handleTableChange = (pager) => {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}
</script>

<template>
    <div>
        <!-- 搜索区域 -->
        <a-card variant="borderless" class="mb-12">
            <SearchForm v-model="searchForm" :mode="mode" @search="handleSearch" @reset="handleReset" />
        </a-card>

        <!-- 汇总 + 操作区 -->
        <a-card variant="borderless" class="mb-12">
            <div class="flex items-start justify-between">
                <!-- 支付/退款统计（四列：label + 笔数 + 本页小计 + 总计，标签内联在值左侧） -->
                <a-spin :spinning="summaryLoading">
                    <div class="summary-grid">
                        <template v-if="summary || lastValidSummary">
                            <!-- 支付行 -->
                            <span class="g-label">订单总额</span>
                            <span class="g-val">笔数：<em class="c-primary">{{ displayStatCount(statsData.paymentCount)
                            }}</em></span>
                            <span class="g-val">本页小计：<span class="g-coin cny"><em class="c-orange">¥ {{
                                displayStatAmount(pageSubtotal.paymentCny) }}</em></span> <span
                                    class="g-coin usd"><em class="c-orange">$ {{
                                        displayStatAmount(pageSubtotal.paymentUsd)
                                    }}</em></span></span>
                            <span class="g-val">总计：<span class="g-coin cny"><em class="c-green">¥ {{
                                displayStatAmount(statsData.paymentTotalAmountCny) }}</em></span> <span
                                    class="g-coin usd"><em class="c-green">$ {{
                                        displayStatAmount(statsData.paymentTotalAmountUsd) }}</em></span></span>
                            <!-- 退款行 -->
                            <span class="g-label">订单退款</span>
                            <span class="g-val">笔数：<em class="c-primary">{{ displayStatCount(statsData.refundCount)
                            }}</em></span>
                            <span class="g-val">本页小计：<span class="g-coin cny"><em class="c-orange">¥ {{
                                displayStatAmount(pageSubtotal.refundCny) }}</em></span> <span
                                    class="g-coin usd"><em class="c-orange">$ {{
                                        displayStatAmount(pageSubtotal.refundUsd)
                                    }}</em></span></span>
                            <span class="g-val">总计：<span class="g-coin cny"><em class="c-green">¥ {{
                                displayStatAmount(statsData.refundTotalAmountCny) }}</em></span> <span
                                    class="g-coin usd"><em class="c-green">$ {{
                                        displayStatAmount(statsData.refundTotalAmountUsd) }}</em></span></span>
                        </template>
                        <div v-else class="c-secondary" style="grid-column: 1 / -1;">暂无汇总数据</div>
                    </div>
                </a-spin>
                <!-- 功能按钮 -->
                <div class="flex gap-8">
                    <a-button :loading="exportLoading" :disabled="exportLoading" @click="handleExport">
                        <template #icon>
                            <UploadOutlined />
                        </template>导出数据
                    </a-button>
                    <a-button v-if="!isPlatformShare" @click="showColumnConfig = true">
                        <template #icon>
                            <SettingOutlined />
                        </template>列表配置
                    </a-button>
                </div>
            </div>
        </a-card>

        <!-- 表格 -->
        <a-card variant="borderless">
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered :row-key="tableRowKey"
                :scroll="{ x: 1400 }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ (page - 1) * pageSize + index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'fromCompany'">
                        <div>{{ record.fromCompanyName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.fromCompanyId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'toCompany'">
                        <div>{{ record.toCompanyName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.toCompanyId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'shareRate'">
                        <!-- profit_share_batch.share_rate 已存百分数（30 = 30%），与分润详情口径一致，不得再 ×100 -->
                        <a-tag color="orange">{{ Number(record.shareRate || 0).toFixed(2) }}%</a-tag>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="(statusMap[record.status] || {}).color">
                            {{ (statusMap[record.status] || {}).label || '-' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'appInfo'">
                        <div>{{ record.appName || '-' }}</div>
                        <div class="c-secondary text-12">
                            {{ platformTypeKV[record.appPlatformType] || '' }}{{ record.appPlatformType &&
                                record.appPlatformRegion ? ' · ' : '' }}{{ Ragionkv[record.appPlatformRegion] || '' }}
                        </div>
                        <div class="c-secondary text-12">ID: {{ record.appId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'paymentTime'">
                        <div>{{ fmtUnixUTC(record.paymentTime) }} (UTC)</div>
                        <div class="c-secondary text-12">{{ fmtUnix(record.paymentTime) }} (Local)</div>
                    </template>
                    <template v-else-if="column.key === 'syncTime'">
                        <!-- 同步时间 = order.created_at（订单入库/同步时间），口径固定 UTC -->
                        {{ fmtUnixUTC(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'refundTime'">
                        <template v-if="record.refundTime">
                            <div>{{ fmtUnixUTC(record.refundTime) }} (UTC)</div>
                            <div class="c-secondary text-12">{{ fmtUnix(record.refundTime) }} (Local)</div>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'isTrial'">
                        <a-tag :color="trialTag(record.isTrial).color">{{ trialTag(record.isTrial).label }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'trialDuration'">
                        {{ trialDurationText(record.trialDuration, record.trialUnit) }}
                    </template>
                    <template v-else-if="column.key === 'lastRefundTime'">
                        <!-- 无退款记录时后端返回 0，展示 "-" -->
                        <template v-if="record.lastRefundTime">
                            <div>{{ fmtUnixUTC(record.lastRefundTime) }} (UTC)</div>
                            <div class="c-secondary text-12">{{ fmtUnix(record.lastRefundTime) }} (Local)</div>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'refundTotalAmount'">
                        <!-- 退款总额按订单币种汇总，展示带币种符号 -->
                        {{ currencySymbol(record.currency) }}{{ fmtPrice(record.refundTotalAmount) }}
                    </template>
                    <template v-else-if="column.key === 'packageInfo'">
                        <div>{{ record.packageName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.packageId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'applicationDirection'">
                        <div v-if="applicationDirectionTags(record).length" class="tag-stack">
                            <a-tag v-for="(t, i) in applicationDirectionTags(record)" :key="i" :color="t.color">{{
                                t.label }}</a-tag>
                        </div>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'orderType'">
                        <div v-if="orderSourceTags(record).length" class="tag-stack">
                            <a-tag v-for="(t, i) in orderSourceTags(record)" :key="i" :color="t.color">{{ t.label
                                }}</a-tag>
                        </div>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'productInfo'">
                        <div>{{ record.productName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.productId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'paymentChannel'">
                        {{ record.paymentChannel ? getPayChannel(record.paymentChannel) : '-' }}
                    </template>
                    <template v-else-if="column.key === 'paymentMethod'">
                        {{ paymentMethodText(record.paymentMethod) }}
                    </template>
                    <template v-else-if="column.key === 'currency'">
                        {{ getCurrency(record.currency) }}
                    </template>
                    <template v-else-if="column.key === 'couponCode'">
                        <!-- ⚠️「是否用券」以券码是否为空判定，不得用优惠金额 === 0 判定
                             ——折扣率 1.0000 的折扣券优惠金额恰好为 0（技术方案决策 D5） -->
                        <span v-if="record.couponCode">{{ record.couponCode }}</span>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'discountAmount'">
                        <span v-if="record.couponCode" class="c-orange">{{ currencySymbol(record.currency) }}{{
                            fmtPrice(record.discountAmount) }}</span>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'amount'">
                        {{ fmtPrice(record.amount) }}
                    </template>
                    <template v-else-if="column.key === 'deviceCompany'">
                        <div>{{ record.deviceCompanyName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.deviceCompanyId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'appCompany'">
                        <div>{{ record.appCompanyName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.appCompanyId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'isSubscription'">
                        <a-tag :color="subscriptionTag(record.isSubscription).color">{{ subscriptionTag(record.isSubscription).label }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'packageBasePrice'">
                        <div>CNY: {{ fmtPrice(record.packageBaseFeeCny) }}</div>
                        <div>USD: {{ fmtPrice(record.packageBaseFeeUsd) }}</div>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <!-- 平台「企业分成订单」按 PRD 不提供订单详情入口 -->
                        <a-button v-if="!isPlatformShare" type="link" size="small" class="p-0" @click="openDetail(record)">
                            <template #icon>
                                <EyeOutlined />
                            </template>详情
                        </a-button>
                        <!--
                            退款入口：判据见 tabMeta.canRefundRow —— 仅 App订单 tab，且
                            ①平台账号可退全部；②企业账号需「本行 appCompanyId = 登录企业 且 企业自收款(paymentMethod=1)」。
                            与后端 refundVasOrderLogic 的授权判断严格对齐；已退款订单仍渲染按钮、仅置 disabled（与平台端现状一致）。
                            单次解锁订单（orderType=4）不支持退款：保留按钮但置灰。
                        -->
                        <a-button v-if="showRefundBtn(record)" type="link" size="small" class="p-0 ml-8" danger
                            :disabled="record.isRefund >= 1 || Number(record.orderType) === 4" @click="openRefund(record)">
                            <template #icon>
                                <UndoOutlined />
                            </template>退款
                        </a-button>
                    </template>
                </template>
                <template #emptyText>{{ emptyText(mode) }}</template>
            </a-table>
        </a-card>

        <!-- 订单详情 -->
        <Detail v-model="showDetail" :order-id="detailData.orderId" />

        <!-- 退款弹窗（仅 App订单 tab 挂载；企业自收款订单平台与企业账号均可发起） -->
        <Refund v-if="refundTabVisible" v-model="showRefund" :order-info="refundRow" @confirm="handleRefundConfirm" />

        <!-- 列配置穿梭框（平台「企业分成订单」不做列配置） -->
        <FilterTableColumn v-if="!isPlatformShare" v-model:show="showColumnConfig" v-model:options="allColumns"
            v-model:selected="selectedColumns" />
    </div>
</template>

<style scoped>
.summary-grid {
    display: grid;
    grid-template-columns: 72px repeat(3, auto);
    column-gap: 24px;
    row-gap: 10px;
    align-items: center;
    font-size: 14px;
}

.g-label {
    font-weight: 600;
    color: #303133;
}

.g-val {
    color: #606266;
    white-space: nowrap;
}

/* 币种数值内联对齐：同一列内 CNY/USD 固定最小宽度，左对齐 */
.g-coin {
    display: inline-block;
}

.g-coin.cny {
    min-width: 100px;
}

.g-coin.usd {
    min-width: 90px;
}

.c-orange {
    color: #e6a23c;
    font-style: normal;
    font-weight: 600;
}

.c-green {
    color: #67c23a;
    font-style: normal;
    font-weight: 600;
}

.c-primary {
    color: #409eff;
}

.c-secondary {
    color: #909399;
}

/* 多 tag 垂直堆叠（订单来源 / 应用方向） */
.tag-stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
}

.tag-stack :deep(.ant-tag) {
    margin: 0;
}
</style>
