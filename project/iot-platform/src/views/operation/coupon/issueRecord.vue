<template>
    <hmContainer>
        <!-- 说明提示：第二句是必要的，否则运营会疑问「制了 100 张为什么这里只有 20 条」 -->
        <a-alert type="info" show-icon :closable="false" class="mb-16">
            <template #title>
                <div>展示已发放的券码记录（按券码逐条）；仅平台运营可见，记录只读。</div>
                <div>发放为可选的定向预分配，未发放券码同样可被用户凭码核销，故未发放券码不属于发放记录。</div>
            </template>
        </a-alert>

        <!-- 筛选区（PRD FUNC-012；本页无「券类型」筛选） -->
        <a-card variant="borderless" class="mb-12">
            <a-form layout="inline" @submit.prevent>
                <a-form-item>
                    <a-input
                        v-model:value="form.code"
                        placeholder="请输入券码"
                        allow-clear
                        style="width: 200px"
                        @press-enter="handleSearch"
                    />
                </a-form-item>
                <a-form-item>
                    <a-input
                        v-model:value="form.couponName"
                        placeholder="请输入卡券名称"
                        allow-clear
                        style="width: 200px"
                        @press-enter="handleSearch"
                    />
                </a-form-item>
                <a-form-item>
                    <a-input
                        v-model:value="form.couponId"
                        placeholder="请输入卡券ID"
                        allow-clear
                        style="width: 200px"
                        @press-enter="handleSearch"
                    />
                </a-form-item>
                <a-form-item>
                    <a-input
                        v-model:value="form.target"
                        placeholder="请输入发放目标"
                        allow-clear
                        style="width: 200px"
                        @press-enter="handleSearch"
                    />
                </a-form-item>
                <a-form-item>
                    <a-select
                        v-model:value="form.targetType"
                        placeholder="发放目标类型"
                        allow-clear
                        :options="COUPON_TARGET_TYPE_OPTIONS"
                        style="width: 160px"
                    />
                </a-form-item>
                <a-form-item>
                    <!-- 状态选项已去掉「未发放」：本页只展示已发放券码 -->
                    <a-select
                        v-model:value="form.status"
                        placeholder="状态"
                        allow-clear
                        :options="COUPON_ISSUE_RECORD_STATUS_OPTIONS"
                        style="width: 120px"
                    />
                </a-form-item>
                <!-- 发放状态 / 发放源：2026-10-12 新增（发放改由 SaaS 出码，需能筛出「发放中」） -->
                <a-form-item>
                    <a-select
                        v-model:value="form.issueStatus"
                        placeholder="发放状态"
                        allow-clear
                        :options="COUPON_ISSUE_STATUS_OPTIONS"
                        style="width: 120px"
                    />
                </a-form-item>
                <a-form-item>
                    <a-select
                        v-model:value="form.issueSource"
                        placeholder="发放源"
                        allow-clear
                        :options="COUPON_ISSUE_SOURCE_OPTIONS"
                        style="width: 120px"
                    />
                </a-form-item>
                <a-form-item>
                    <!-- 需时分精度，故用 show-time + dayjs，提交 .unix() -->
                    <a-range-picker
                        v-model:value="form.issueTime"
                        show-time
                        format="YYYY-MM-DD HH:mm"
                        style="width: 300px"
                        :placeholder="['发放时间开始', '发放时间结束']"
                    />
                </a-form-item>
                <a-form-item>
                    <a-space :size="8">
                        <a-button type="primary" @click="handleSearch">
                            <template #icon><SearchOutlined /></template>查询
                        </a-button>
                        <a-button @click="handleReset">
                            <template #icon><ReloadOutlined /></template>重置
                        </a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>

        <!-- 列表区 -->
        <a-card variant="borderless">
            <div class="flex justify-between items-center mb-12">
                <span class="count-text">共 {{ total }} 条发放记录</span>
                <a-space :size="8">
                    <a-button :loading="exportLoading" :disabled="exportLoading" @click="handleExport">
                        <template #icon><DownloadOutlined /></template>导出
                    </a-button>
                    <a-button type="primary" @click="issueOpen = true">
                        <template #icon><SendOutlined /></template>发起发放
                    </a-button>
                </a-space>
            </div>

            <a-table
                :data-source="list"
                :columns="columns"
                :loading="loading"
                bordered
                row-key="id"
                :scroll="{ x: scrollX }"
                :pagination="tablePagination"
            >
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'code'">
                        <!-- 发放中/发放失败的行还没有券码（由 SaaS 出码后回传）→ 显示 '-' -->
                        <a-typography-text v-if="record.code" copyable>{{ record.code }}</a-typography-text>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'couponInfo'">
                        <div class="cell-title">{{ record.couponName || '-' }}</div>
                        <div class="cell-sub">{{ record.couponId }}</div>
                    </template>
                    <template v-else-if="column.key === 'couponType'">
                        <a-tag :color="COUPON_TYPE_COLOR[record.couponType] || 'default'">
                            {{ record.couponTypeName || COUPON_TYPE_MAP[record.couponType] || '-' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'target'">
                        {{ cellText(record.target) }}
                    </template>
                    <template v-else-if="column.key === 'targetUid'">
                        {{ cellText(record.targetUid) }}
                    </template>
                    <template v-else-if="column.key === 'issuedAt'">
                        <div>{{ formatTime(record.issuedAt) }}</div>
                        <!-- 主口径为 UTC，下方补充浏览器本地时区时刻（v2.39） -->
                        <div v-if="record.issuedAt" class="cell-sub">本地 {{ formatLocalTime(record.issuedAt) }}</div>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="COUPON_CODE_STATUS_COLOR[record.status] || 'default'">
                            {{ record.statusName || COUPON_CODE_STATUS_MAP[record.status] || '-' }}
                        </a-tag>
                    </template>
                    <!-- 适用节点：券码的域节点快照；存量券码为空 -> '-' -->
                    <template v-else-if="column.key === 'applyRegionName'">
                        {{ cellText(record.applyRegionName) }}
                    </template>
                    <!-- 发放状态：**与「核销状态」列是两个独立维度** —— 这里说的是「这次发放成没成」。
                         失败时用 tooltip 展示 SaaS 回传的原因，不额外占一列 -->
                    <template v-else-if="column.key === 'issueStatus'">
                        <a-tooltip :title="record.issueStatus === 3 ? (record.issueFailReason || '') : ''">
                            <a-tag :color="COUPON_ISSUE_STATUS_COLOR[record.issueStatus] || 'default'">
                                {{ record.issueStatusName || COUPON_ISSUE_STATUS_MAP[record.issueStatus] || '-' }}
                            </a-tag>
                        </a-tooltip>
                    </template>
                    <!-- 核销目标两列由订单侧回写（订单携带券码即已核销），未核销为空 -->
                    <template v-else-if="column.key === 'redeemTarget'">
                        {{ cellText(record.redeemTarget) }}
                    </template>
                    <template v-else-if="column.key === 'redeemUid'">
                        {{ cellText(record.redeemUid) }}
                    </template>
                </template>
                <template #emptyText><a-empty description="暂无数据" /></template>
            </a-table>
        </a-card>

        <!-- 发放记录入口：卡券在 Drawer 内选择 -->
        <IssueCouponDrawer v-model:open="issueOpen" :record="null" @issued="getList" />
    </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined, SendOutlined } from '@antdv-next/icons'
import { getCouponIssueRecordList, exportCouponIssueRecord } from '@/api/operation/coupon.js'
import {
    COUPON_TYPE_COLOR,
    COUPON_TYPE_MAP,
    COUPON_CODE_STATUS_COLOR,
    COUPON_CODE_STATUS_MAP,
    COUPON_TARGET_TYPE_OPTIONS,
    COUPON_ISSUE_RECORD_STATUS_OPTIONS,
    COUPON_ISSUE_STATUS_OPTIONS,
    COUPON_ISSUE_STATUS_MAP,
    COUPON_ISSUE_STATUS_COLOR,
    COUPON_ISSUE_SOURCE_OPTIONS,
    formatTime,
    formatLocalTime,
    pickerToUtcUnix,
    estimateExportSeconds,
    estimateExportTimeout,
} from './helper.js'
import IssueCouponDrawer from './components/IssueCouponDrawer.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const exportLoading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const issueOpen = ref(false)

const form = reactive({
    code: '',
    couponName: '',
    couponId: '',
    target: '',
    targetType: undefined,
    status: undefined,
    // 2026-10-12 新增：发放状态 / 发放源（与上方「状态」= 券码状态是两个独立维度）
    issueStatus: undefined,
    issueSource: undefined,
    // 需时分精度 → 绑 dayjs，提交 .unix()
    issueTime: undefined,
})

const UID_HINT = '发放目标(UID)：仅当发放目标类型为「用户 UID」时有值'

// ==================== 列定义（12 列）====================
// 表头口径（用户 2026-10-13 核对）：券码 / 所属卡券 / 券类型 / 适用节点 /
// 发放目标 / 发放目标(UID) / 发放源 / 发放时间 / 发放状态 /
// 核销目标 / 核销目标(UID) / 核销状态
//   · 去掉「序号」与「发放目标类型」两列
//   · 「核销状态」= 原「状态」列（券码状态：未使用/已核销/已作废/已过期）改名并移到核销组末尾；
//     v2.33 起「发放中/发放失败」占位行（无券码）由后端回传 status=0 / statusName="-" → 显示 `-`
const columns = [
    { title: '券码', dataIndex: 'code', key: 'code', width: 180 },
    { title: '所属卡券', key: 'couponInfo', width: 220 },
    { title: '券类型', key: 'couponType', width: 100 },
    // 适用节点：取自**券码**的域节点快照；存量券码为空 → '-'
    { title: '适用节点', dataIndex: 'applyRegionName', key: 'applyRegionName', width: 160 },
    { title: '发放目标', dataIndex: 'target', key: 'target', width: 200 },
    { title: '发放目标(UID)', dataIndex: 'targetUid', key: 'targetUid', width: 160, customHeaderCell: () => ({ title: UID_HINT }) },
    // 发放源 / 发放时间 / 发放状态：2026-10-12 新增（发放改由 SaaS 出码）。
    // 「发放状态」与「核销状态」是两个独立维度：一个是「这次发放成没成」，一个是券码状态。
    { title: '发放源', dataIndex: 'issueSourceName', key: 'issueSourceName', width: 110 },
    { title: '发放时间（UTC）', dataIndex: 'issuedAt', key: 'issuedAt', width: 175 },
    { title: '发放状态', key: 'issueStatus', width: 110, align: 'center' },
    // 核销三列：核销目标 / 核销目标(UID) 由订单侧回写；核销状态 = 券码状态
    { title: '核销目标', dataIndex: 'redeemTarget', key: 'redeemTarget', width: 180 },
    { title: '核销目标(UID)', dataIndex: 'redeemUid', key: 'redeemUid', width: 160 },
    { title: '核销状态', key: 'status', width: 110, align: 'center' },
]

const scrollX = computed(() => columns.reduce((sum, col) => sum + (col.width || 0), 0))

function cellText(v) {
    return v === null || v === undefined || v === '' ? '-' : v
}

// ==================== 列表 ====================
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条发放记录`,
    onChange: (cur, size) => {
        page.value = cur
        pageSize.value = size
        getList()
    },
}))

function buildQueryParams() {
    return {
        code: form.code?.trim() || undefined,
        couponName: form.couponName?.trim() || undefined,
        couponId: form.couponId?.trim() || undefined,
        target: form.target?.trim() || undefined,
        targetType: form.targetType || undefined,
        status: form.status || undefined,
        issueStatus: form.issueStatus || undefined,
        issueSource: form.issueSource || undefined,
        // dayjs → 秒级时间戳（墙钟按 UTC 解释，与列表/导出同口径，见 helper.js）
        startTime: pickerToUtcUnix(form.issueTime?.[0]),
        endTime: pickerToUtcUnix(form.issueTime?.[1]),
    }
}

async function getList() {
    loading.value = true
    try {
        const res = await getCouponIssueRecordList({
            ...buildQueryParams(),
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code !== 0 && res.code !== 200) return
        const data = res.data || {}
        list.value = data.list || []
        total.value = data.page?.totalCount || 0
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    form.code = ''
    form.couponName = ''
    form.couponId = ''
    form.target = ''
    form.targetType = undefined
    form.status = undefined
    form.issueStatus = undefined
    form.issueSource = undefined
    form.issueTime = undefined
    page.value = 1
    getList()
}

// ==================== 导出 ====================
function doExport() {
    exportLoading.value = true
    return exportCouponIssueRecord({ ...buildQueryParams() }, estimateExportTimeout(total.value))
        .then((result) => {
            if (result.code === 0 && result.data?.fileUrl) window.open(result.data.fileUrl)
        })
        .finally(() => { exportLoading.value = false })
}

function handleExport() {
    const estimatedSec = estimateExportSeconds(total.value)
    if (estimatedSec > 5) {
        modal.confirm({
            title: '提示',
            content: `当前导出约 ${total.value} 条数据，预计耗时 ${estimatedSec} 秒，导出时间可能较长，是否继续？`,
            okText: '继续导出',
            cancelText: '取消',
            onOk: doExport,
        })
        return
    }
    doExport()
}

onMounted(() => {
    getList()
})
</script>

<style scoped>
.cell-title {
    font-weight: 600;
    line-height: 1.4;
}
.cell-sub {
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}
.count-text {
    font-size: 13px;
    color: #303133;
}
</style>
