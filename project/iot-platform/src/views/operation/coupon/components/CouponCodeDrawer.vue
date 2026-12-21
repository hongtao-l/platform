<template>
    <a-drawer
        :open="open"
        :title="`券码明细 - ${record?.name || ''}`"
        :size="960"
        destroy-on-hidden
        @update:open="(v) => emit('update:open', v)"
    >
        <!-- 券基础信息（打开时重新拉一次，保证计数是最新的；列表行数据可能已过期） -->
        <a-descriptions :column="4" size="small" bordered :items="infoItems" class="mb-16" />

        <!-- 工具条 -->
        <div class="flex justify-between items-center mb-12">
            <span class="hint-text">已选 {{ selectedKeys.length }} 张</span>
            <a-space :size="8">
                <a-tooltip title="导出该卡券下全部券码（含未发放）">
                    <a-button :loading="exportLoading" :disabled="exportLoading" @click="handleExport">
                        <template #icon><DownloadOutlined /></template>导出
                    </a-button>
                </a-tooltip>
                <a-button
                    danger
                    :disabled="selectedKeys.length === 0"
                    @click="handleBatchVoid"
                >
                    <template #icon><DeleteOutlined /></template>批量作废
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
            :row-selection="rowSelection"
        >
            <template #bodyCell="{ column, record }">
                <!-- 券码：原样渲染 + 一键复制（不做大小写转换） -->
                <template v-if="column.key === 'code'">
                    <a-typography-text copyable>{{ record.code }}</a-typography-text>
                </template>
                <!-- 适用节点：取券码自身的域节点快照（制券/发放时写入，存量数据为空） -->
                <template v-else-if="column.key === 'regionName'">
                    {{ cellText(record.regionName) }}
                </template>
                <!-- 发放目标（未发放为空） -->
                <template v-else-if="column.key === 'target'">
                    {{ cellText(record.target) }}
                </template>
                <!-- 发放目标(UID)：仅目标类型为「用户 UID」时有值，其余恒为空属预期 -->
                <template v-else-if="column.key === 'targetUid'">
                    {{ cellText(record.targetUid) }}
                </template>
                <template v-else-if="column.key === 'targetTypeName'">
                    {{ cellText(record.targetTypeName) }}
                </template>
                <!-- 发放时间：秒级时间戳，未发放为 0 → '-'；UTC 为主口径，下方补充当前时区时刻 -->
                <template v-else-if="column.key === 'issuedAt'">
                    <div>{{ formatTime(record.issuedAt) }}</div>
                    <div v-if="record.issuedAt" class="hint-text">本地 {{ formatLocalTime(record.issuedAt) }}</div>
                </template>
                <!-- 核销目标两列由订单侧回写（订单携带券码即已核销），未核销为空 -->
                <template v-else-if="column.key === 'redeemTarget'">
                    {{ cellText(record.redeemTarget) }}
                </template>
                <template v-else-if="column.key === 'redeemUid'">
                    {{ cellText(record.redeemUid) }}
                </template>
                <!-- 核销时间：UTC 为主口径，下方补充当前时区时刻（未核销为 0 → '-'） -->
                <template v-else-if="column.key === 'redeemTime'">
                    <div>{{ formatTime(record.redeemTime) }}</div>
                    <div v-if="record.redeemTime" class="hint-text">本地 {{ formatLocalTime(record.redeemTime) }}</div>
                </template>
                <!-- 状态：5 态，配色见 helper.js -->
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="COUPON_CODE_STATUS_COLOR[record.status] || 'default'">
                        {{ record.statusName || COUPON_CODE_STATUS_MAP[record.status] || '-' }}
                    </a-tag>
                </template>
                <!-- 操作：可作废口径一律用后端回传的 canVoid，不按展示状态自行判断 -->
                <template v-else-if="column.key === 'action'">
                    <a-popconfirm
                        title="确认作废该券码？"
                        ok-text="确认作废"
                        cancel-text="取消"
                        @confirm="doVoid([record.id])"
                    >
                        <a-button
                            type="link"
                            size="small"
                            danger
                            class="p-0"
                            :disabled="!record.canVoid"
                        >
                            <template #icon><DeleteOutlined /></template>作废
                        </a-button>
                    </a-popconfirm>
                </template>
            </template>
            <template #emptyText><a-empty description="暂无数据" /></template>
        </a-table>
    </a-drawer>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined, DeleteOutlined } from '@antdv-next/icons'
import { getCouponDetail, getCouponCodeList, voidCouponCode, exportCouponCode } from '@/api/operation/coupon.js'
import {
    COUPON_CODE_STATUS_COLOR,
    COUPON_CODE_STATUS_MAP,
    formatCouponSpec,
    formatTime,
    formatLocalTime,
    perUserLimitText,
    packageDisplay,
    estimateExportSeconds,
    estimateExportTimeout,
} from '../helper.js'

const props = defineProps({
    open: { type: Boolean, default: false },
    // record：couponId / name
    record: { type: Object, default: null },
})
const emit = defineEmits(['update:open', 'voided'])

const { message, modal } = App.useApp()

const loading = ref(false)
const exportLoading = ref(false)
const submitting = ref(false)
const list = ref([])
const detail = ref({})
const selectedKeys = ref([])

const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const UID_HINT = '发放目标(UID)：仅当发放目标类型为「用户 UID」时有值'

// ==================== 券基础信息 ====================
const infoItems = computed(() => {
    const d = detail.value || {}
    const pkg = packageDisplay(d)
    return [
        { key: 'couponId', label: '卡券ID', content: d.couponId || props.record?.couponId || '-' },
        { key: 'couponType', label: '券类型', content: d.couponTypeName || '-' },
        { key: 'package', label: '绑定套餐', content: pkg.isEmpty ? '所有套餐' : (pkg.id ? `${pkg.name}（${pkg.id}）` : pkg.name) },
        { key: 'spec', label: '券规格', content: formatCouponSpec(d) },
        { key: 'validity', label: '有效期', content: `${formatTime(d.startTime)} ~ ${formatTime(d.endTime)}` },
        { key: 'minted', label: '已制券', content: `${d.mintedCount ?? 0} 张` },
        { key: 'used', label: '已发放 / 已核销', content: `${d.issuedCount ?? 0} / ${d.redeemedCount ?? 0}` },
        // 每人限领（v2.32）：null = 不限
        { key: 'perUserLimit', label: '每人限领', content: perUserLimitText(d.perUserLimit) },
        { key: 'status', label: '状态', content: d.statusName || '-' },
    ]
})

// ==================== 列定义（11 列）====================
const columns = [
    { title: '券码', dataIndex: 'code', key: 'code', width: 170 },
    { title: '适用节点', dataIndex: 'regionName', key: 'regionName', width: 140 },
    { title: '发放目标', dataIndex: 'target', key: 'target', width: 180 },
    { title: '发放目标(UID)', dataIndex: 'targetUid', key: 'targetUid', width: 160, customHeaderCell: () => ({ title: UID_HINT }) },
    { title: '发放目标类型', dataIndex: 'targetTypeName', key: 'targetTypeName', width: 120 },
    { title: '发放时间（UTC）', dataIndex: 'issuedAt', key: 'issuedAt', width: 175 },
    { title: '核销目标', dataIndex: 'redeemTarget', key: 'redeemTarget', width: 180 },
    { title: '核销目标(UID)', dataIndex: 'redeemUid', key: 'redeemUid', width: 160, customHeaderCell: () => ({ title: UID_HINT }) },
    { title: '核销时间（UTC）', dataIndex: 'redeemTime', key: 'redeemTime', width: 175 },
    { title: '状态', key: 'status', width: 100, align: 'center' },
    { title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center' },
]

// 有 fixed 列必须配 :scroll.x；列宽可变，用 computed 动态算
const scrollX = computed(() => columns.reduce((sum, col) => sum + (col.width || 0), 0))

// ==================== 行选择 ====================
// 必须整体用 computed 包裹，否则模板对象字面量内的 ref 不解包，预选/清空不回显
const rowSelection = computed(() => ({
    type: 'checkbox',
    selectedRowKeys: selectedKeys.value,
    // canVoid 由后端按「库内未发放 / 未使用」判定（已过期在库内仍是 1 或 2，故仍可作废）
    getCheckboxProps: (record) => ({ disabled: !record.canVoid }),
    onChange: (keys) => { selectedKeys.value = keys },
}))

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
    showTotal: (t) => `共 ${t} 张券码`,
    onChange: (cur, size) => {
        page.value = cur
        pageSize.value = size
        // 翻页必须清空勾选，否则「已选 N 张」与实际不符
        selectedKeys.value = []
        getList()
    },
}))

async function getList() {
    loading.value = true
    try {
        const res = await getCouponCodeList({
            couponId: props.record?.couponId,
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code !== 0 && res.code !== 200) return
        const data = res.data || {}
        list.value = data.list || []
        total.value = data.page?.totalCount || 0
    } finally {
        loading.value = false
        selectedKeys.value = []
    }
}

async function loadDetail() {
    const res = await getCouponDetail({ couponId: props.record?.couponId })
    if (res.code !== 0 && res.code !== 200) return
    detail.value = res.data || {}
}

// ==================== 作废 ====================
async function doVoid(ids) {
    if (submitting.value) return
    submitting.value = true
    try {
        // ⚠️ couponId 必传：后端模型层用它收口防越权，漏传会作废不到
        const res = await voidCouponCode({ couponId: props.record?.couponId, ids })
        if (res.code !== 0 && res.code !== 200) {
            message.error(res.msg || '作废失败')
            return
        }
        // ⚠️ 出参是 voidedCount / skippedCount，不是 affected
        const voidedCount = res.data?.voidedCount ?? 0
        const skippedCount = res.data?.skippedCount ?? 0
        if (voidedCount === 0 && skippedCount > 0) {
            message.warning(`未作废任何券码：${skippedCount} 张已核销或已作废（已跳过）`)
        } else if (skippedCount > 0) {
            message.success(`成功作废 ${voidedCount} 张券码，跳过 ${skippedCount} 张（非未发放/未使用状态）`)
        } else {
            message.success(`成功作废 ${voidedCount} 张券码`)
        }
        selectedKeys.value = []
        emit('voided')
        await getList()
        await loadDetail()
    } finally {
        submitting.value = false
    }
}

function handleBatchVoid() {
    const n = selectedKeys.value.length
    if (!n) return
    modal.confirm({
        title: '确认批量作废？',
        content: `已选 ${n} 张券码，作废后不可恢复且不可再核销。`,
        okText: '确认作废',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: () => doVoid([...selectedKeys.value]),
    })
}

// ==================== 导出 ====================
function doExport() {
    exportLoading.value = true
    // 导出范围为该卡券下的全部券码（含未发放），不随分页变化
    return exportCouponCode({ couponId: props.record?.couponId }, estimateExportTimeout(total.value))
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

// ==================== 打开初始化 ====================
async function onOpen() {
    page.value = 1
    list.value = []
    total.value = 0
    selectedKeys.value = []
    detail.value = {}
    await nextTick()
    await loadDetail()
    await getList()
}

watch(() => props.open, (v) => { if (v) onOpen() })
</script>

<style scoped>
.hint-text {
    font-size: 12px;
    color: #909399;
}
</style>
