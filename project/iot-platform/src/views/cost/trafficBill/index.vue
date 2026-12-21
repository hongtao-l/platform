<script setup>
import { DownloadOutlined, EyeOutlined, ReloadOutlined, SearchOutlined, SyncOutlined } from '@antdv-next/icons'
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import { exportTrafficBillList, getTrafficBillList, rebillTrafficBill } from '@/api/finance/traffic.js'
import { fen2yuan } from '@/utils/index.js'
import { saveAs } from '@/utils/download.js'
// 汇率与账单明细表 / Descriptions / 下载 Excel 共用同一个 4 位小数口径（v26）
import { fmtRate4 } from '@/utils/rate.js'
import companyAllSelect from '@/components/select/companyAllSelect.vue'
import BillDetailDrawer from './components/BillDetailDrawer.vue'
import { buildRebillConfirmContent, buildRebillResultMessage, getSettleStatusMeta } from './settleStatus.js'

const { message, modal } = App.useApp()
const appStore = useAppStore()

// 平台 / 企业视角：企业视角不展示「付费企业」筛选与列（后端强制取上下文企业）
const isPlatform = computed(() => appStore.isPlatform)

const loading = ref(false)
const exporting = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 重新出账中的账单ID（按钮级 loading，避免整表 loading 造成闪烁）
const rebillingId = ref(undefined)

// 筛选条件（后端契约：companyId / serialNumber / startDate / endDate / settleStatus）
const query = ref({
    dateRange: [],
    companyId: undefined,
    serialNumber: '',
    settleStatus: undefined,
})

const settleStatusOptions = [
    { label: '待扣款', value: 0 },
    { label: '已扣款', value: 1 },
    { label: '扣款失败', value: 2 },
]

// 账单详情抽屉
const detailOpen = ref(false)
const detailBillId = ref(undefined)

const columns = computed(() => {
    const cols = [
        { title: '账单编号', dataIndex: 'serialNumber', key: 'serialNumber', width: 200 },
    ]
    if (isPlatform.value) {
        cols.push({ title: '付费企业', key: 'companyName', width: 200 })
    }
    cols.push(
        // v34：date 语义统一为「账单日」——该账单计费所属的业务日历日，
        // 同时也是后端 ClickHouse 的取数日（global.FlowDateOf 恒等映射）。
        // 不要改回「出账日」或「流量归属日」：「出账」只用于描述动作（出账流程 / 重新出账）。
        { title: '账单日', dataIndex: 'date', key: 'date', width: 120 },
        { title: '国内流量/金额', key: 'domestic', width: 180 },
        { title: '海外流量/金额', key: 'oversea', width: 200 },
        // 汇率列**不给 dataIndex**：dataIndex 会直出后端原始浮点（7.2），必须走 bodyCell 的
        // fmtRate4 固定 4 位小数（v26，与明细表 / Descriptions / 下载 Excel 位数对齐）
        { title: '汇率(USD→CNY)', key: 'exchangeRate', width: 150 },
        { title: '折算CNY应付', key: 'totalAmount', width: 150 },
        { title: '扣款状态', key: 'settleStatus', width: 120 },
        // 平台管理用户多一个「重新出账」操作，操作列留宽
        { title: '操作', key: 'action', width: isPlatform.value ? 220 : 120, fixed: 'right' },
    )
    return cols
})

// 分页只做纯配置，翻页事件绑到 a-table @change
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: t => `共 ${t} 条`,
    pageSizeOptions: ['20', '50', '100'],
}))

// 有 fixed 列必须配 scroll.x，取各列宽之和（企业视角少一列）
const scrollX = computed(() => columns.value.reduce((sum, col) => sum + (col.width || 0), 0))

function buildParams() {
    const [startDate, endDate] = query.value.dateRange || []
    const params = {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        serialNumber: query.value.serialNumber || undefined,
        settleStatus: query.value.settleStatus ?? undefined,
    }
    if (isPlatform.value) params.companyId = query.value.companyId || undefined
    return params
}

async function getList() {
    loading.value = true
    try {
        const res = await getTrafficBillList({
            ...buildParams(),
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    query.value = {
        dateRange: [],
        companyId: undefined,
        serialNumber: '',
        settleStatus: undefined,
    }
    handleSearch()
}

function openDetail(record) {
    detailBillId.value = record.id
    detailOpen.value = true
}

/**
 * 重新出账（仅平台管理用户）。
 *
 * 二次确认是必需的：该操作会按最新流量重算金额，**已扣款**账单还会真实调账
 * （多退少补，在收支明细里新增一条冲账流水），不可撤销 —— 误点代价是企业账目变化。
 *
 * ⚠️ v29 口径：**未扣款（待扣款 / 扣款失败）的账单不会扣款、不写收支明细**，
 * 只更新账单金额与明细，欠款按原样保留（v34 起无补扣，待扣款为终态）。确认文案由纯函数
 * buildRebillConfirmContent 生成并按 settleStatus 分叉，避免这里写死措辞。
 */
function handleRebill(record) {
    modal.confirm({
        title: '确认重新出账？',
        content: buildRebillConfirmContent(record),
        okText: '确认重新出账',
        cancelText: '取消',
        onOk: async () => {
            rebillingId.value = record.id
            try {
                const res = await rebillTrafficBill({ billId: record.id })
                if (res.code === 0) {
                    const tip = buildRebillResultMessage(res.data)
                    if (tip.type === 'success') message.success(tip.text)
                    else message.warning(tip.text)
                    await getList()
                }
            } finally {
                rebillingId.value = undefined
            }
        },
    })
}

async function handleExport() {
    exporting.value = true
    try {
        const result = await exportTrafficBillList(buildParams())
        if (result instanceof Blob) {
            saveAs(result, `设备流量账单_${dayjs().format('YYYYMMDDHHmmss')}.csv`)
            message.success('导出成功')
        }
    } finally {
        exporting.value = false
    }
}

function fmtTraffic(value) {
    return `${(Number(value) || 0).toFixed(3)} GB`
}

onMounted(getList)
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <a-form layout="inline" class="mb-16">
                <!-- v34：与列名、详情抽屉统一为「账单日」（date 的语义，见技术方案 §3.10） -->
                <a-form-item>
                    <a-range-picker v-model:value="query.dateRange" value-format="YYYY-MM-DD" format="YYYY-MM-DD"
                        :placeholder="['账单开始日期', '账单结束日期']" />
                </a-form-item>
                <template v-if="isPlatform">
                    <a-form-item>
                        <company-all-select v-model="query.companyId" placeholder="可输入企业名称或企业ID查询"
                            style="width: 240px" />
                    </a-form-item>
                </template>
                <a-form-item>
                    <a-input v-model:value="query.serialNumber" placeholder="请输入账单编号" allow-clear style="width: 200px"
                        @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="query.settleStatus" :options="settleStatusOptions" allow-clear
                        placeholder="请选择扣款状态" style="width: 140px" />
                </a-form-item>
                <a-form-item>
                    <a-button type="primary" @click="handleSearch">
                        <template #icon>
                            <SearchOutlined />
                        </template>查询
                    </a-button>
                    <a-button class="ml-8" @click="handleReset">
                        <template #icon>
                            <ReloadOutlined />
                        </template>重置
                    </a-button>
                    <a-button v-hasPermi="'cost:trafficBill:export'" class="ml-8" :loading="exporting" @click="handleExport">
                        <template #icon>
                            <DownloadOutlined />
                        </template>导出
                    </a-button>
                </a-form-item>
            </a-form>

            <!-- v25：页面已不展示任何合计（见页面设计 §4.6） -->

            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
                :scroll="{ x: scrollX }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <!-- 付费企业（v28）：名称 + 企业ID 两行。ID 为 19 位数字串，同行展示会挤占宽度，
                         故「企业信息」列采用名称 + 企业ID 竖向排列；仅平台视角有本列 -->
                    <template v-if="column.key === 'companyName'">
                        <div>{{ record.companyName || '-' }}</div>
                        <div v-if="record.companyId" class="company-id">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'domestic'">
                        <div>{{ fmtTraffic(record.domesticTraffic) }}</div>
                        <div class="amount">¥{{ fen2yuan(record.amountCny) }}</div>
                    </template>
                    <template v-else-if="column.key === 'oversea'">
                        <div>{{ fmtTraffic(record.overseaTraffic) }}</div>
                        <div class="amount">${{ fen2yuan(record.amountUsd) }}</div>
                    </template>
                    <!-- 汇率固定 4 位小数（v26）；值不可用（脏数据 ≤0）用「-」占位，不显示 0.0000 -->
                    <template v-else-if="column.key === 'exchangeRate'">
                        {{ fmtRate4(record.exchangeRate) || '-' }}
                    </template>
                    <template v-else-if="column.key === 'totalAmount'">
                        <span class="amount amount--strong">¥{{ fen2yuan(record.totalAmount) }}</span>
                    </template>
                    <template v-else-if="column.key === 'settleStatus'">
                        <a-tooltip v-if="getSettleStatusMeta(record).reason"
                            :title="getSettleStatusMeta(record).reason">
                            <a-tag :color="getSettleStatusMeta(record).color">{{ getSettleStatusMeta(record).text
                                }}</a-tag>
                        </a-tooltip>
                        <a-tag v-else :color="getSettleStatusMeta(record).color">{{ getSettleStatusMeta(record).text
                            }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="openDetail(record)">
                            <template #icon>
                                <EyeOutlined />
                            </template>查看账单
                        </a-button>
                        <!-- 重新出账：仅平台管理用户可见（后端同样校验平台管理员权限） -->
                        <a-button v-if="isPlatform" type="link" size="small" class="p-0 ml-8"
                            :loading="rebillingId === record.id" @click="handleRebill(record)">
                            <template #icon>
                                <SyncOutlined />
                            </template>重新出账
                        </a-button>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无账单数据" />
                </template>
            </a-table>
        </a-card>

        <!-- 账单明细 -->
        <BillDetailDrawer v-model:open="detailOpen" :bill-id="detailBillId" />
    </hmContainer>
</template>

<style scoped>
.amount {
    color: #303133;
}

.amount--strong {
    font-weight: 600;
}

/* 付费企业列第二行：企业ID（v28），小号灰字，视觉从属于上一行的企业名称 */
.company-id {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}
</style>
