<script setup>
import SearchForm from './searchForm.vue'
import { get4gOrderList, export4gOrder } from '@/api/order/4g.js'
import { saveAs } from '@/utils/download'
import { fmtUnix, fmtUnixUTC } from '@/utils/index.js'
import { channelKV } from '@/views/applicationService/merchant/enmu'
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
const pageSize = ref(20)
const total = ref(0)

const fmtPrice = (fen) => (fen != null ? (fen / 100).toFixed(2) : '0.00')


// 搜索后必须回到第 1 页：否则会带着旧页码请求，筛选后结果不足该页时列表空白
const handleSearch = () => {
    page.value = 1
    getList()
}
const getList = async () => {
    loading.value = true
    try {
        const { payTime, refundTime, ...restSearch } = searchForm
        const res = await get4gOrderList({
            ...restSearch,
            paymentStartTime: payTime?.[0],
            paymentEndTime: payTime?.[1],
            refundStartTime: refundTime?.[0],
            refundEndTime: refundTime?.[1],
            page: page.value,
            pageSize: pageSize.value,
        })
        tableData.value = res.data?.list || []
        total.value = res.data?.page.totalCount || 0
    } finally {
        loading.value = false
    }
}

const statusMap = {
    1: { label: '已支付', color: 'success' },
    2: { label: '已全额退款', color: 'error' },
    3: { label: '已部分退款', color: 'warning' },
    4: { label: '已作废', color: 'default' },
}

const currencyMap = { CNY: '人民币', USD: '美元', HKD: '港元' }
const getCurrency = (val) => currencyMap[val] || val || '-'

function getPayChannel(key) {
    return channelKV[key] || `未知(${key})`
}

// ==================== 导出 ====================
const handleExport = async () => {
   const blob = await export4gOrder({ ...searchForm });
   saveAs(blob, `4G订单_${fmtUnix(new Date())}.xlsx`);
}

onMounted(() => getList())

// ==================== 表格列 ====================
const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '订单编号', dataIndex: 'orderId', key: 'orderId', width: 200, ellipsis: true },
    { title: '套餐信息', key: 'packageInfo', width: 240 },
    { title: '卡商', dataIndex: 'cardMerchantName', key: 'cardMerchantName', width: 100 },
    { title: 'License', dataIndex: 'license', key: 'license', width: 100 },
    { title: 'ICCID', dataIndex: 'iccid', key: 'iccid', width: 100 },
    { title: '设备企业', key: 'deviceCompany', width: 160 },
    { title: '4G卡企业', key: 'cardCompany', width: 180 },
    { title: '订单状态', key: 'status', width: 120 },
    { title: '支付时间', key: 'paymentTime', width: 200 },
    { title: '退款时间', key: 'refundTime', width: 170 },
    { title: '支付通道', key: 'paymentChannel', width: 100 },
    { title: '支付币种', key: 'currency', width: 100 },
    { title: '支付金额', key: 'amount', width: 120 },
    { title: '用户ID', dataIndex: 'userId', key: 'userId', width: 120, ellipsis: true },
]

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

const handleTableChange = (pager) => {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}
</script>

<template>
    <hmContainer>
        <!-- 搜索区域 -->
        <a-card variant="borderless" class="mb-12">
            <SearchForm v-model="searchForm" @search="handleSearch" @reset="handleReset" @export="handleExport" />
        </a-card>

        <!-- 表格 -->
        <a-card variant="borderless">
            <a-table :data-source="tableData" :loading="loading" bordered :columns="columns"
                row-key="orderId" :scroll="{ x: 1400 }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ (page - 1) * pageSize + index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'packageInfo'">
                        <div>{{ record.packageName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.packageId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'deviceCompany'">
                        <div>{{ record.deviceCompanyName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.deviceCompanyId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'cardCompany'">
                        <div>{{ record.cardCompanyName || '-' }}</div>
                        <div class="c-secondary text-12">ID: {{ record.cardCompanyId || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="(statusMap[record.status] || {}).color">
                            {{ (statusMap[record.status] || {}).label || '-' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'paymentTime'">
                        <div>{{ fmtUnixUTC(record.paymentTime) }} (UTC)</div>
                        <div class="c-secondary text-12">{{ fmtUnix(record.paymentTime) }} (Local)</div>
                    </template>
                    <template v-else-if="column.key === 'refundTime'">
                        <span v-if="record.refundTime">{{ fmtUnix(record.refundTime) }}</span>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'paymentChannel'">
                        {{ record.paymentChannel != null ? getPayChannel(record.paymentChannel) : '-' }}
                    </template>
                    <template v-else-if="column.key === 'currency'">
                        {{ getCurrency(record.currency) }}
                    </template>
                    <template v-else-if="column.key === 'amount'">
                        {{ fmtPrice(record.amount) }}
                    </template>
                </template>
                <template #emptyText>暂无数据</template>
            </a-table>
        </a-card>
    </hmContainer>
</template>

<style scoped>
.c-primary {
    color: #409eff;
}

.c-secondary {
    color: #909399;
}
</style>
