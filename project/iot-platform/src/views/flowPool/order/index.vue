<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined, EyeOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import { exportOrders, getOrderList } from '@/api/flowPool/order.js'
import { saveAs } from '@/utils/download.js'
import {
    ORDER_STATUS,
    ORDER_STATUS_OPTIONS,
    PAYMENT_CHANNEL,
    formatAmount,
    formatTime,
} from '../constants.js'
import OrderDetailDrawer from './components/OrderDetailDrawer.vue'

const { message } = App.useApp()
const appStore = useAppStore()

const isPlatform = computed(() => appStore.isPlatform)

const loading = ref(false)
const exporting = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const query = ref({
    orderNo: '',
    iccid: '',
    status: undefined,
})

const columns = computed(() => {
    const cols = [
        { title: '订单号', dataIndex: 'orderNo', key: 'orderNo', width: 200 },
        { title: '流量卡', key: 'card', width: 200 },
        { title: '套餐', key: 'package', width: 200 },
    ]
    if (isPlatform.value) {
        cols.push({ title: '所属企业', key: 'company', width: 190 })
    }
    cols.push(
        { title: '支付信息', key: 'payment', width: 200 },
        { title: '订单状态', key: 'status', width: 110, align: 'center' },
        { title: '下单时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
        { title: '操作', key: 'action', width: 110, fixed: 'right', align: 'center' },
    )
    return cols
})

const scrollX = computed(() => columns.value.reduce((sum, col) => sum + (col.width || 0), 0))

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
    onChange: (cur, size) => {
        page.value = cur
        pageSize.value = size
        getList()
    },
}))

const detailOpen = ref(false)
const detailId = ref(undefined)

function buildParams() {
    return {
        orderNo: query.value.orderNo || undefined,
        iccid: query.value.iccid || undefined,
        status: query.value.status ?? undefined,
    }
}

async function getList() {
    loading.value = true
    try {
        const res = await getOrderList({ ...buildParams(), page: page.value, pageSize: pageSize.value })
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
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
    query.value = { orderNo: '', iccid: '', status: undefined }
    handleSearch()
}

async function handleExport() {
    exporting.value = true
    try {
        const result = await exportOrders(buildParams())
        if (result instanceof Blob) {
            saveAs(result, `流量订单_${dayjs().format('YYYYMMDDHHmmss')}.csv`)
            message.success('导出成功')
        }
    } finally {
        exporting.value = false
    }
}

function openDetail(record) {
    detailId.value = record.id
    detailOpen.value = true
}

function getStatusMeta(record) {
    return ORDER_STATUS[record.status] || { label: '-', color: 'default' }
}

onMounted(getList)
</script>

<template>
    <hmContainer>
        <a-card variant="borderless" class="mb-16">
            <a-form layout="inline">
                <a-form-item>
                    <a-input v-model:value="query.orderNo" placeholder="请输入订单号" allow-clear style="width: 200px"
                        @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="query.iccid" placeholder="请输入 ICCID" allow-clear style="width: 200px"
                        @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="query.status" :options="ORDER_STATUS_OPTIONS" placeholder="请选择订单状态" allow-clear
                        style="width: 140px" />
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
                    <a-button v-hasPermi="'traffic:order:export'" class="ml-8" :loading="exporting" @click="handleExport">
                        <template #icon>
                            <DownloadOutlined />
                        </template>导出
                    </a-button>
                </a-form-item>
            </a-form>
        </a-card>

        <a-card variant="borderless">
            <a-table :data-source="list" :columns="columns" :loading="loading" bordered row-key="id"
                :scroll="{ x: scrollX }" :pagination="tablePagination">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'card'">
                        <div>{{ record.iccid || '-' }}</div>
                        <div v-if="record.msisdn" class="sub-text">{{ record.msisdn }}</div>
                    </template>
                    <template v-else-if="column.key === 'package'">
                        <div>{{ record.packageName || '-' }}</div>
                        <div v-if="record.appName" class="sub-text">{{ record.appName }}</div>
                    </template>
                    <template v-else-if="column.key === 'company'">
                        <div>{{ record.companyName || '-' }}</div>
                        <div v-if="record.companyId" class="sub-text">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'payment'">
                        <div>{{ PAYMENT_CHANNEL[record.paymentChannel] || '-' }}</div>
                        <div class="sub-text">{{ record.currency || '-' }} {{ formatAmount(record.amount, record.currency)
                            }}</div>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="getStatusMeta(record).color">{{ getStatusMeta(record).label }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="openDetail(record)">
                            <template #icon>
                                <EyeOutlined />
                            </template>详情
                        </a-button>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无流量订单" />
                </template>
            </a-table>
        </a-card>

        <OrderDetailDrawer v-model:open="detailOpen" :order-id="detailId" />
    </hmContainer>
</template>

<style scoped>
.sub-text {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}
</style>
