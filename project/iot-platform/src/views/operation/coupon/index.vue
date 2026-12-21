<template>
    <hmContainer>
        <!-- 说明提示：常驻不可关闭；「未发放券码也可被核销」是 v2 核心口径 -->
        <a-alert type="info" show-icon :closable="false" class="mb-16">
            <template #title>
                <div>卡券为平台运营专属功能（制作卡券 → 制券生成券码 →（可选）发放 / 用户凭码核销）。</div>
                <div>券码即凭证，未发放券码也可被核销；券优惠由平台承担，不影响企业底价、抽佣与分润。</div>
            </template>
        </a-alert>

        <!-- 筛选区 -->
        <a-card variant="borderless" class="mb-12">
            <a-form layout="inline" @submit.prevent>
                <a-form-item>
                    <a-input
                        v-model:value="form.name"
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
                        v-model:value="form.code"
                        placeholder="输入券码反查所属卡券（纯大写字母+数字）"
                        allow-clear
                        style="width: 300px"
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
                    <a-select
                        v-model:value="form.status"
                        placeholder="状态"
                        allow-clear
                        :options="COUPON_STATUS_OPTIONS"
                        style="width: 120px"
                    />
                </a-form-item>
                <a-form-item>
                    <!-- 纯查询表单：可用 value-format="X" 直接拿秒时间戳（编辑回显不可用） -->
                    <a-range-picker
                        v-model:value="form.validity"
                        value-format="X"
                        style="width: 280px"
                        :placeholder="['有效期开始', '有效期结束']"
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

        <!-- 列表区：计数 + 工具栏 + 表格 -->
        <a-card variant="borderless">
            <div class="flex justify-between items-center mb-12">
                <span class="count-text">{{ countText }}</span>
                <a-space :size="8">
                    <a-button v-hasPermi="'operation:coupon:export'" :loading="exportLoading" :disabled="exportLoading" @click="handleExport">
                        <template #icon><DownloadOutlined /></template>导出
                    </a-button>
                    <a-button v-hasPermi="'operation:coupon:add'" type="primary" @click="openForm(null)">
                        <template #icon><PlusOutlined /></template>新建卡券
                    </a-button>
                </a-space>
            </div>

            <a-table
                :data-source="list"
                :columns="allColumns"
                :loading="loading"
                bordered
                row-key="couponId"
                :scroll="{ x: scrollX }"
                :pagination="tablePagination"
            >
                <template #bodyCell="{ column, record, index }">
                    <!-- 序号列不写 dataIndex -->
                    <template v-if="column.key === 'index'">
                        {{ (tablePagination.current - 1) * tablePagination.pageSize + index + 1 }}
                    </template>
                    <!-- 卡券名称 + 灰色小字卡券ID -->
                    <template v-else-if="column.key === 'name'">
                        <div class="cell-title" :title="record.name">{{ record.name || '-' }}</div>
                        <div class="cell-sub" :title="record.couponId">{{ record.couponId }}</div>
                        <!-- 名称多语言（v2.29）：随时可改，故不挂在「编辑」按钮上 -->
                        <a-button type="link" size="small" class="p-0" @click="openLanguage(record)">
                            <template #icon><GlobalOutlined /></template>
                            多语言 ({{ languageCount(record) }}/{{ COUPON_LANGUAGE_TOTAL }})
                        </a-button>
                    </template>
                    <template v-else-if="column.key === 'couponType'">
                        <a-tag :color="COUPON_TYPE_COLOR[record.couponType] || 'default'">
                            {{ record.couponTypeName || COUPON_TYPE_MAP[record.couponType] || '-' }}
                        </a-tag>
                    </template>
                    <!-- 绑定套餐：空则「所有套餐」 -->
                    <template v-else-if="column.key === 'packageInfo'">
                        <template v-if="packageDisplay(record).isEmpty">
                            <span class="hint-text">所有套餐</span>
                        </template>
                        <template v-else>
                            <div class="cell-title">{{ packageDisplay(record).name }}</div>
                            <div v-if="packageDisplay(record).id" class="cell-sub">
                                {{ packageDisplay(record).id }}
                            </div>
                        </template>
                    </template>
                    <!-- 有效期两行 -->
                    <template v-else-if="column.key === 'validity'">
                        <div>{{ formatTime(record.startTime) }}</div>
                        <div>{{ formatTime(record.endTime) }}</div>
                    </template>
                    <!-- 每人限领（v2.32）：null = 不限，不显示空串 -->
                    <template v-else-if="column.key === 'perUserLimit'">
                        {{ perUserLimitText(record.perUserLimit) }}
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="COUPON_STATUS_COLOR[record.status] || 'default'">
                            {{ record.statusName || COUPON_STATUS_MAP[record.status] || '-' }}
                        </a-tag>
                    </template>
                    <!-- 操作：两行五按钮，禁用态与 tooltip 全部由后端 canXxx 决定 -->
                    <template v-else-if="column.key === 'action'">
                        <div class="op-stack">
                            <a-space :size="8">
                                <a-tooltip :title="record.canMint ? '' : record.disableMintReason">
                                    <a-button
                                        type="link"
                                        size="small"
                                        class="p-0"
                                        :disabled="!record.canMint"
                                        @click="openMint(record)"
                                    >
                                        <template #icon><PlusCircleOutlined /></template>制券
                                    </a-button>
                                </a-tooltip>
                                <a-tooltip :title="record.canIssue ? '' : record.disableIssueReason">
                                    <a-button
                                        type="link"
                                        size="small"
                                        class="p-0"
                                        :disabled="!record.canIssue"
                                        @click="openIssue(record)"
                                    >
                                        <template #icon><SendOutlined /></template>发放
                                    </a-button>
                                </a-tooltip>
                                <!-- 「券码」永不置灰：已作废/已过期卡券仍需查看历史券码 -->
                                <a-button type="link" size="small" class="p-0" @click="openCode(record)">
                                    <template #icon><EyeOutlined /></template>券码
                                </a-button>
                            </a-space>
                            <a-space :size="8">
                                <a-tooltip :title="record.canEdit ? '' : record.disableEditReason">
                                    <a-button v-hasPermi="'operation:coupon:edit'"
                                        type="link"
                                        size="small"
                                        class="p-0"
                                        :disabled="!record.canEdit"
                                        @click="openForm(record)"
                                    >
                                        <template #icon><EditOutlined /></template>编辑
                                    </a-button>
                                </a-tooltip>
                                <!-- 危险色写静态 danger：作废在任何状态下都是危险操作；
                                     写 :danger="!record.canVoid" 会把灰态按钮反而染红，语义倒置 -->
                                <a-button v-hasPermi="'operation:coupon:void'"
                                    type="link"
                                    size="small"
                                    class="p-0"
                                    danger
                                    :disabled="!record.canVoid"
                                    @click="handleVoid(record)"
                                >
                                    <template #icon><DeleteOutlined /></template>作废
                                </a-button>
                            </a-space>
                        </div>
                    </template>
                </template>
                <template #emptyText><a-empty description="暂无数据" /></template>
            </a-table>
        </a-card>

        <CouponFormDrawer v-model:open="formOpen" :record="formRecord" @saved="getList" />
        <MintCouponModal v-model:open="mintOpen" :record="mintRow" @minted="getList" />
        <IssueCouponDrawer v-model:open="issueOpen" :record="issueRow" @issued="getList" />
        <CouponCodeDrawer v-model:open="codeOpen" :record="codeRow" @voided="getList" />

        <!-- 名称多语言弹窗（列表行内触发；与表单里的多语言组件同源） -->
        <MultilingualDialog
            v-model="languageOpen"
            v-model:data="languageForm"
            :maxlength="128"
            show-word-limit
            dialog-title="卡券名称—多语言翻译"
            @change="saveLanguage"
        />
    </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import {
    SearchOutlined,
    ReloadOutlined,
    PlusOutlined,
    DownloadOutlined,
    PlusCircleOutlined,
    SendOutlined,
    EyeOutlined,
    EditOutlined,
    DeleteOutlined,
    GlobalOutlined,
} from '@antdv-next/icons'
import {
    getCouponList,
    voidCoupon,
    exportCouponList,
    updateCouponLanguage,
} from '@/api/operation/coupon.js'
import {
    COUPON_TYPE_OPTIONS,
    COUPON_TYPE_COLOR,
    COUPON_TYPE_MAP,
    COUPON_STATUS_OPTIONS,
    COUPON_STATUS_COLOR,
    COUPON_STATUS_MAP,
    COUPON_LANGUAGE_TOTAL,
    formatTime,
    perUserLimitText,
    pickerToUtcUnix,
    packageDisplay,
    normalizeCouponCode,
    parseCouponLanguageName,
    countConfiguredLanguages,
    estimateExportSeconds,
    estimateExportTimeout,
} from './helper.js'
import CouponFormDrawer from './components/CouponFormDrawer.vue'
import MintCouponModal from './components/MintCouponModal.vue'
import IssueCouponDrawer from './components/IssueCouponDrawer.vue'
import CouponCodeDrawer from './components/CouponCodeDrawer.vue'
import MultilingualDialog from '@/components/multilingual/multilingualDialog.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const exportLoading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 本次查询实际提交的券码（不是输入框的实时值——用户改了输入框但没点查询时文案不该跟着变）
const queriedCode = ref('')

const form = reactive({
    name: '',
    couponId: '',
    code: '',
    // 初始值 undefined：0 是合法的空态区别（a-select 的 placeholder 依赖它）
    couponType: undefined,
    status: undefined,
    validity: undefined,
})

// ==================== 弹层 ====================
const formOpen = ref(false)
const formRecord = ref(null)
const mintOpen = ref(false)
const mintRow = ref(null)
const issueOpen = ref(false)
const issueRow = ref(null)
const codeOpen = ref(false)
const codeRow = ref(null)

// 名称多语言（v2.29）：列表行内直接改，不经过「编辑卡券」（后者被制券/状态锁住）
const languageOpen = ref(false)
const languageRow = ref(null)
const languageForm = ref({})
const languageSaving = ref(false)

/** 已配置语言数（中文默认名必填 → 最小 1） */
function languageCount(record) {
    return countConfiguredLanguages(parseCouponLanguageName(record?.languageName, record?.name))
}

function openLanguage(record) {
    languageRow.value = record
    languageForm.value = parseCouponLanguageName(record?.languageName, record?.name)
    languageOpen.value = true
}

async function saveLanguage(data) {
    if (!languageRow.value || languageSaving.value) return
    languageSaving.value = true
    try {
        const payload = JSON.stringify(data || {})
        const res = await updateCouponLanguage({ couponId: languageRow.value.couponId, languageName: payload })
        if (res.code !== 0 && res.code !== 200) return
        // 就地回写，避免整页刷新：按钮计数立即变化，下次打开弹窗仍是新值
        languageRow.value.languageName = payload
        message.success('多语言配置已保存')
    } finally {
        languageSaving.value = false
    }
}

function openForm(record) {
    formRecord.value = record
    formOpen.value = true
}
function openMint(record) {
    mintRow.value = record
    mintOpen.value = true
}
function openIssue(record) {
    issueRow.value = record
    issueOpen.value = true
}
function openCode(record) {
    codeRow.value = record
    codeOpen.value = true
}

// ==================== 列定义（10 列）====================
// 凡无 #bodyCell 自定义渲染的纯数据列，dataIndex + key 都要写（只写 key → 静默空白）
// 列配置已移除：本页不再支持自定义显隐，表格固定展示全部 10 列
const allColumns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '卡券名称', dataIndex: 'name', key: 'name', width: 200 },
    { title: '券类型', key: 'couponType', width: 100 },
    { title: '绑定套餐', key: 'packageInfo', width: 220 },
    { title: '已制券', dataIndex: 'mintedCount', key: 'mintedCount', width: 90 },
    { title: '已发放', dataIndex: 'issuedCount', key: 'issuedCount', width: 90 },
    { title: '已核销', dataIndex: 'redeemedCount', key: 'redeemedCount', width: 90 },
    { title: '每人限领', dataIndex: 'perUserLimit', key: 'perUserLimit', width: 110 },
    { title: '有效期', key: 'validity', width: 200 },
    { title: '状态', key: 'status', width: 100, align: 'center' },
    { title: '操作', key: 'action', width: 240, fixed: 'right', align: 'center' },
]

// 有 fixed 列必须配 :scroll.x
const scrollX = allColumns.reduce((sum, col) => sum + (col.width || 0), 0)

// ==================== 计数文案 ====================
const countText = computed(() => {
    if (!queriedCode.value) return `共 ${total.value} 张卡券`
    if (total.value > 0) {
        return `券码「${queriedCode.value}」命中 ${total.value} 张卡券（可点「券码」查看明细）`
    }
    return `券码「${queriedCode.value}」未命中任何卡券`
})

// ==================== 列表 ====================
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 张卡券`,
    onChange: (cur, size) => {
        page.value = cur
        pageSize.value = size
        getList()
    },
}))

// 查询条件组装：导出复用同一份（去掉分页）
function buildQueryParams() {
    // 时间口径为 UTC：选择器里的墙钟即 UTC 墙钟，结束日补到 23:59:59
    const startTime = pickerToUtcUnix(form.validity?.[0])
    const endTime = pickerToUtcUnix(form.validity?.[1])
    return {
        name: form.name?.trim() || undefined,
        couponId: form.couponId?.trim() || undefined,
        // 券码一律纯大写（字符集排除 I L O 0 1）；本次转换只是体验层，后端仍会归一化
        code: normalizeCouponCode(form.code) || undefined,
        couponType: form.couponType || undefined,
        status: form.status || undefined,
        startTime,
        endTime: endTime === undefined ? undefined : endTime + 86399,
    }
}

async function getList() {
    loading.value = true
    try {
        const res = await getCouponList({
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
    // 筛选条件变化必须重置页码（本项目已发生过的缺陷类型）
    page.value = 1
    queriedCode.value = normalizeCouponCode(form.code)
    getList()
}

function handleReset() {
    form.name = ''
    form.couponId = ''
    form.code = ''
    form.couponType = undefined
    form.status = undefined
    form.validity = undefined
    page.value = 1
    queriedCode.value = ''
    getList()
}

// ==================== 作废卡券 ====================
function handleVoid(record) {
    modal.confirm({
        title: `确认作废卡券「${record.name}」？`,
        content: '作废后该卡券及其下所有未发放、未核销券码将不可再核销，且不可恢复。',
        okText: '确认作废',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: async () => {
            const res = await voidCoupon({ couponId: record.couponId })
            if (res.code !== 0 && res.code !== 200) {
                message.error(res.msg || '作废失败')
                return
            }
            const n = res.data?.voidedCodeCount ?? 0
            message.success(n > 0 ? `卡券已作废，级联作废 ${n} 张券码` : '卡券已作废')
            getList()
        },
    })
}

// ==================== 导出（与列表口径一致，去掉分页）====================
function doExport() {
    exportLoading.value = true
    return exportCouponList({ ...buildQueryParams() }, estimateExportTimeout(total.value))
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
.hint-text {
    font-size: 12px;
    color: #909399;
}
.count-text {
    font-size: 13px;
    color: #303133;
}
.op-stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
}
</style>
