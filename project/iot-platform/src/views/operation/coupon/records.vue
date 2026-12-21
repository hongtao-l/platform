<template>
    <hmContainer>
        <a-alert type="info" show-icon :closable="false" class="mb-16">
            <template #title>
                <div>C 端用户核销卡券后回流，仅平台运营可见，记录只读不可编辑。</div>
                <div>券最终在用户（UID）上生效：发放目标可为空，核销用户必有 UID。</div>
            </template>
        </a-alert>

        <!-- 筛选区（PRD FUNC-009） -->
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
                        style="width: 180px"
                        @press-enter="handleSearch"
                    />
                </a-form-item>
                <a-form-item>
                    <a-select
                        v-model:value="form.couponType"
                        placeholder="券类型"
                        allow-clear
                        :options="COUPON_TYPE_OPTIONS"
                        style="width: 120px"
                    />
                </a-form-item>
                <a-form-item>
                    <!-- 语义为「实际核销套餐」（字段名沿用 packageName，口径已变） -->
                    <a-input
                        v-model:value="form.packageName"
                        placeholder="核销套餐名称"
                        allow-clear
                        style="width: 200px"
                        @press-enter="handleSearch"
                    />
                </a-form-item>
                <a-form-item>
                    <a-input
                        v-model:value="form.packageId"
                        placeholder="核销套餐ID"
                        allow-clear
                        style="width: 180px"
                        @press-enter="handleSearch"
                    />
                </a-form-item>
                <a-form-item>
                    <!-- 需时分精度，故用 show-time + dayjs，提交 .unix() -->
                    <a-range-picker
                        v-model:value="form.redeemTime"
                        show-time
                        format="YYYY-MM-DD HH:mm"
                        style="width: 300px"
                        :placeholder="['核销时间开始', '核销时间结束']"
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

        <!-- 列表区（记录只读，无操作列） -->
        <a-card variant="borderless">
            <div class="flex justify-between items-center mb-12">
                <span class="count-text">共 {{ total }} 条核销记录</span>
                <a-button :loading="exportLoading" :disabled="exportLoading" @click="handleExport">
                    <template #icon><DownloadOutlined /></template>导出
                </a-button>
            </div>

            <a-table
                :data-source="list"
                :columns="columns"
                :loading="loading"
                bordered
                row-key="code"
                :scroll="{ x: scrollX }"
                :pagination="tablePagination"
            >
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'code'">
                        <a-typography-text copyable>{{ record.code }}</a-typography-text>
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
                    <!-- 适用节点：券码的域节点快照；存量券码为空 -> '-' -->
                    <template v-else-if="column.key === 'applyRegionName'">
                        {{ cellText(record.applyRegionName) }}
                    </template>
                    <!-- 实际核销套餐：套餐名 + 灰色小字套餐ID -->
                    <template v-else-if="column.key === 'redeemPackageInfo'">
                        <div class="cell-title">{{ cellText(record.redeemPackageName) }}</div>
                        <div v-if="record.redeemPackageId" class="cell-sub">{{ record.redeemPackageId }}</div>
                    </template>
                    <!-- 发放目标可为空（未发放券码被核销时） -->
                    <template v-else-if="column.key === 'target'">
                        {{ cellText(record.target) }}
                    </template>
                    <template v-else-if="column.key === 'targetUid'">
                        {{ cellText(record.targetUid) }}
                    </template>
                    <!-- 核销目标两列由订单侧回写（订单携带券码即已核销），未核销为空 -->
                    <template v-else-if="column.key === 'redeemTarget'">
                        {{ cellText(record.redeemTarget) }}
                    </template>
                    <template v-else-if="column.key === 'redeemUid'">
                        {{ cellText(record.redeemUid) }}
                    </template>
                    <!-- 未发放券码核销时 issuedAt 为 0 → '-'；主口径 UTC，下方补充浏览器本地时区 -->
                    <template v-else-if="column.key === 'issuedAt'">
                        <div>{{ formatTime(record.issuedAt) }}</div>
                        <div v-if="record.issuedAt" class="cell-sub">本地 {{ formatLocalTime(record.issuedAt) }}</div>
                    </template>
                    <template v-else-if="column.key === 'redeemTime'">
                        <div>{{ formatTime(record.redeemTime) }}</div>
                        <div v-if="record.redeemTime" class="cell-sub">本地 {{ formatLocalTime(record.redeemTime) }}</div>
                    </template>
                    <!-- 关联订单：本期仅做可复制，不做跳转 -->
                    <template v-else-if="column.key === 'redeemOrderId'">
                        <template v-if="record.redeemOrderId">
                            <a-typography-text copyable>{{ record.redeemOrderId }}</a-typography-text>
                        </template>
                        <template v-else>-</template>
                    </template>
                    <!-- 优惠金额：本地按 couponCurrency 拼符号（后端无 couponAmountText 字段） -->
                    <template v-else-if="column.key === 'couponAmount'">
                        <span class="c-orange">
                            {{ formatCouponAmount(record.couponAmount, record.couponCurrency) }}
                        </span>
                    </template>
                </template>
                <template #emptyText><a-empty description="暂无数据" /></template>
            </a-table>
        </a-card>
    </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from '@antdv-next/icons'
import { getCouponRecordList, exportCouponRecord } from '@/api/operation/coupon.js'
import {
    COUPON_TYPE_OPTIONS,
    COUPON_TYPE_COLOR,
    COUPON_TYPE_MAP,
    formatTime,
    formatLocalTime,
    pickerToUtcUnix,
    formatCouponAmount,
    estimateExportSeconds,
    estimateExportTimeout,
} from './helper.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const exportLoading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const form = reactive({
    code: '',
    couponName: '',
    couponId: '',
    couponType: undefined,
    packageName: '',
    packageId: '',
    // 需时分精度 → 绑 dayjs，提交 .unix()
    redeemTime: undefined,
})

const UID_HINT = '发放目标(UID)：仅当发放目标类型为「用户 UID」时有值'

// ==================== 列定义（13 列）====================
// 表头口径（用户 2026-10-13 核对）：券码 / 所属卡券 / 券类型 / 适用节点 / 实际核销套餐 /
// 发放目标 / 发放目标(UID) / 核销目标 / 核销目标(UID) / 发放时间 / 核销时间 / 关联订单 / 优惠金额
//   · 去掉「序号」列；新增「适用节点」（券码的域节点快照）
// ⚠️ 后端没有 couponAmountText 字段，不要按它建列（会静默空白）
const columns = [
    { title: '券码', dataIndex: 'code', key: 'code', width: 180 },
    { title: '所属卡券', key: 'couponInfo', width: 200 },
    { title: '券类型', key: 'couponType', width: 90 },
    // 适用节点：券码的域节点快照；存量券码为空 → '-'
    { title: '适用节点', dataIndex: 'applyRegionName', key: 'applyRegionName', width: 160 },
    { title: '实际核销套餐', key: 'redeemPackageInfo', width: 200 },
    { title: '发放目标', dataIndex: 'target', key: 'target', width: 180 },
    { title: '发放目标(UID)', dataIndex: 'targetUid', key: 'targetUid', width: 160, customHeaderCell: () => ({ title: UID_HINT }) },
    { title: '核销目标', dataIndex: 'redeemTarget', key: 'redeemTarget', width: 180 },
    { title: '核销目标(UID)', dataIndex: 'redeemUid', key: 'redeemUid', width: 160 },
    { title: '发放时间（UTC）', dataIndex: 'issuedAt', key: 'issuedAt', width: 175 },
    { title: '核销时间（UTC）', dataIndex: 'redeemTime', key: 'redeemTime', width: 175 },
    { title: '关联订单', key: 'redeemOrderId', width: 200 },
    { title: '优惠金额', key: 'couponAmount', width: 120 },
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
    showTotal: (t) => `共 ${t} 条核销记录`,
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
        couponType: form.couponType || undefined,
        packageName: form.packageName?.trim() || undefined,
        packageId: form.packageId?.trim() || undefined,
        // dayjs → 秒级时间戳（墙钟按 UTC 解释，与列表/导出同口径，见 helper.js）
        startTime: pickerToUtcUnix(form.redeemTime?.[0]),
        endTime: pickerToUtcUnix(form.redeemTime?.[1]),
    }
}

async function getList() {
    loading.value = true
    try {
        const res = await getCouponRecordList({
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
    form.couponType = undefined
    form.packageName = ''
    form.packageId = ''
    form.redeemTime = undefined
    page.value = 1
    getList()
}

// ==================== 导出 ====================
// 核销记录来自订单侧回写（订单携带券码即已核销），导出按当前筛选条件全量出 CSV，正常返回下载地址
function doExport() {
    exportLoading.value = true
    return exportCouponRecord({ ...buildQueryParams() }, estimateExportTimeout(total.value))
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
/* ⚠️ .c-orange 是 /order/services 的 scoped 局部类，不是全局类，本页需自行复刻 */
.c-orange {
    color: #e6a23c;
    font-style: normal;
    font-weight: 600;
}
</style>
