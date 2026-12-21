<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, EditOutlined, EyeOutlined, HistoryOutlined } from '@antdv-next/icons'
import { getCreditLimitList } from '@/api/finance/index.js'
import EditCreditDialog from './components/EditCreditDialog.vue'
import CreditLogDrawer from './components/CreditLogDrawer.vue'
import AccountDetailDrawer from './components/AccountDetailDrawer.vue'
import companySelect from '@/components/searchSelect/companySelect.vue'

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const searchCompanyId = ref('')

// 排序
const sortField = ref('balance')
const sortOrder = ref('desc')

// 统计
const totalCount = ref(0)
const creditUsageCount = ref(0)
const stoppedCount = ref(0)

// 服务状态筛选（口径：company.service_status，stopped=2）
const serviceStatus = ref('')
const serviceStatusOptions = [
    { label: '服务中', value: 'serving' },
    { label: '已停止', value: 'stopped' },
]

// 信用额度筛选（口径：账户余额 < 0 视为已消耗）
const creditStatus = ref('')
const creditStatusOptions = [
    { label: '已消耗', value: 'consumed' },
    { label: '未消耗', value: 'unconsumed' },
]

const columns = [
    { key: 'index', title: '#', width: 60, align: 'center' },
    { key: 'company', title: '企业信息', width: 200 },
    { key: 'limit', title: '信用配额', width: 160 },
    { key: 'currency', title: '币种', width: 80, align: 'center' },
    { key: 'remark', title: '备注信息', width: 180, ellipsis: true },
    { key: 'status', title: '状态', width: 150, align: 'center' },
    { key: 'balance', title: '账户余额', dataIndex: 'balance', width: 120, sorter: true, defaultSortOrder: 'descend' },
    { key: 'availableBalance', title: '可用余额', dataIndex: 'availableBalance', width: 120, sorter: true },
    { key: 'action', title: '操作', width: 100, align: 'center' },
]

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

async function getList() {
    loading.value = true
    try {
        const params = { page: page.value, pageSize: pageSize.value }
        if (searchCompanyId.value) params.companyId = searchCompanyId.value
        if (serviceStatus.value) params.serviceStatus = serviceStatus.value
        if (creditStatus.value) params.creditStatus = creditStatus.value
        if (sortField.value) params.orderBy = sortField.value
        if (sortOrder.value) params.orderType = sortOrder.value
        const res = await getCreditLimitList(params)
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
            totalCount.value = res.data?.totalCount
            creditUsageCount.value = res.data?.creditUsageCount
            stoppedCount.value = res.data?.stoppedCount
        }
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    searchCompanyId.value = ''
    serviceStatus.value = ''
    creditStatus.value = ''
    handleSearch()
}

function handleTableChange(pagination, filters, sorter, extra) {
    if (pagination) {
        page.value = pagination.current || page.value
        pageSize.value = pagination.pageSize || pageSize.value
    }
    // a-table 的 change 事件始终携带「当前排序态」（翻页时 sorter 也有值），
    // 必须用第 4 个参数 action 区分动作：只有点表头排序才更新排序并回第 1 页，
    // 否则每次翻页都会被误判成排序、被重置回第 1 页（历史 bug，2026-08-28 迁移引入）。
    if (extra && extra.action === 'sort') {
        const order = sorter && sorter.order
        sortField.value = order ? sorter.field : ''
        sortOrder.value = order ? (order === 'ascend' ? 'asc' : 'desc') : ''
        page.value = 1
    }
    getList()
}

// 修改配额
const editDialogVisible = ref(false)
const editRow = ref(null)
function openEdit(row) {
    editRow.value = row
    editDialogVisible.value = true
}

// 变更记录
const logDrawerVisible = ref(false)
const logRow = ref(null)
function openLog(row) {
    logRow.value = row
    logDrawerVisible.value = true
}

// 账户明细
const detailDrawerVisible = ref(false)
const detailRow = ref(null)
function openDetail(row) {
    detailRow.value = row
    detailDrawerVisible.value = true
}

function fmtYuan(fen) {
    if (fen == null) return '-'
    return (fen / 100).toFixed(2)
}

function balanceColor(fen) {
    if (fen == null) return ''
    return fen < 0 ? '#f56c6c' : fen > 0 ? '#67c23a' : ''
}

getList()
</script>

<template>
    <hmContainer>
        <a-card>
            <div class="text-18 font-600 mb-16">企业信用额度管理</div>

            <!-- 搜索 -->
            <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
                <a-form-item>
                    <companySelect v-model="searchCompanyId" placeholder="请选择企业" style="width: 280px;" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="serviceStatus" :options="serviceStatusOptions" placeholder="服务状态"
                        allow-clear style="width: 200px;" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="creditStatus" :options="creditStatusOptions" placeholder="信用额度"
                        allow-clear style="width: 200px;" />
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

            <!-- 统计提示 -->
            <a-alert type="warning" class="mb-16">
                <template #title>
                    <div>
                        <span>共 <span style="color: #409eff; font-weight: 600;">{{ totalCount }}</span> 家企业，</span>
                        <span>消耗信用额度 <span style="color: #f56c6c; font-weight: 600;">{{ creditUsageCount }}</span> 家，</span>
                        <span>已停止服务 <span style="color: #f56c6c; font-weight: 600;">{{ stoppedCount }}</span> 家。</span>
                    </div>
                </template>
                <template #description>
                    <div class="text-12" style="color: #e6a23c;">
                        ⚠ 已停止服务状态下的企业，会关停其云平台资源（包括但不限于鹤梦云平台服务、APP服务等）。
                    </div>
                </template>
            </a-alert>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="companyId"
                :pagination="tablePagination" :scroll="{ x: 1200 }" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + index + 1 }}</template>
                    <template v-else-if="column.key === 'company'">
                        <div>{{ record.companyName || '-' }}</div>
                        <div class="text-12" style="color: #909399;">ID: {{ record.companyId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'limit'">
                        <span style="color: #303133; font-weight: 500;">¥ {{ fmtYuan(record.limit) }}</span>
                        <a-button v-hasPermi="'finance:creditLimit:edit'" type="link" size="small" class="p-0 ml-8" @click="openEdit(record)">
                            <template #icon><EditOutlined /></template>修改
                        </a-button>
                    </template>
                    <template v-else-if="column.key === 'currency'">{{ record.currency || '-' }}</template>
                    <template v-else-if="column.key === 'remark'">{{ record.remark || '-' }}</template>
                    <template v-else-if="column.key === 'status'">
                        <!-- 复合状态：服务状态 tag / 信用额度 tag 上下两行（Tag 只渲染第一个子节点，故拆成两个 tag） -->
                        <div class="status-tags">
                            <a-tag :color="record.serviceStatus === 2 ? 'error' : 'success'">
                                {{ record.serviceStatus === 2 ? '已停止' : '服务中' }}
                            </a-tag>
                            <a-tag :color="Number(record.balance) < 0 ? 'error' : 'success'">
                                {{ Number(record.balance) < 0 ? '消耗信用额度' : '未消耗信用额度' }}
                            </a-tag>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'balance'">
                        <span :style="{ color: balanceColor(record.balance) }">¥ {{ fmtYuan(record.balance) }}</span>
                    </template>
                    <template v-else-if="column.key === 'availableBalance'">
                        <span :style="{ color: balanceColor(record.availableBalance) }">¥ {{ fmtYuan(record.availableBalance) }}</span>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <div><a-button type="link" size="small" class="p-0" @click="openDetail(record)"><template #icon><EyeOutlined /></template>账户明细</a-button></div>
                        <div><a-button type="link" size="small" class="p-0" @click="openLog(record)"><template #icon><HistoryOutlined /></template>变更记录</a-button></div>
                    </template>
                </template>
            </a-table>
        </a-card>

        <EditCreditDialog v-model="editDialogVisible" :row="editRow" @success="getList" />
        <CreditLogDrawer v-model="logDrawerVisible" :row="logRow" />
        <AccountDetailDrawer v-model="detailDrawerVisible" :row="detailRow" @success="getList" />
    </hmContainer>
</template>

<style scoped>
/* 状态列：两个 tag 上下排列（「\n」用 flex 列布局实现，不在 Tag 内塞多子节点） */
.status-tags {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
}
</style>
