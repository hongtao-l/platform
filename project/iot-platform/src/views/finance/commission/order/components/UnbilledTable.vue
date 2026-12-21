<script setup>
import { ref, computed } from 'vue'
import { EyeOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import companySelect from '@/components/searchSelect/companySelect.vue'
import { getCommissionBillList } from '@/api/finance/index.js'
import BillDetailDrawer from './BillDetailDrawer.vue'

const emit = defineEmits(['total'])

const queryForm = ref({ companyId: '', paymentMethod: undefined })
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

function handleSearch() { page.value = 1; getList() }
function handleReset() {
    queryForm.value = { companyId: '', paymentMethod: undefined }
    page.value = 1
    getList()
}

async function getList() {
    loading.value = true
    try {
        const res = await getCommissionBillList({ page: page.value, pageSize: pageSize.value, ...queryForm.value, isBilled: 2 })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
            emit('total', total.value)
        }
    } finally { loading.value = false }
}

const payDirLabel = { 1: '企业自收款', 2: '平台代收款' }
const payDirTag = { 1: 'warning', 2: 'error' }

function fmtCent(val) {
    if (val == null) return '0.00'
    return (Number(val) / 100).toFixed(2)
}

function formatApps(row) {
    return (row.appInfoList || []).map(a => a.appName).filter(Boolean)
}

// ── 详情抽屉 ──
const drawerVisible = ref(false)
const currentBillId = ref('')
function openDetail(row) {
    currentBillId.value = row.id
    drawerVisible.value = true
}

getList()

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

const columns = [
    {
        title: '企业信息', key: 'company', width: 220,
    },
    {
        title: 'App范围', key: 'apps', width: 220,
    },
    {
        title: '收款方向', key: 'paymentMethod', width: 120,
    },
    { title: '订单笔数', dataIndex: 'orderCount', key: 'orderCount', width: 100 },
    {
        title: '订单总金额', key: 'orderAmount', width: 160,
    },
    {
        title: '操作', key: 'action', width: 80, fixed: 'right',
    },
]
</script>

<template>
    <div>
        <a-form :model="queryForm" layout="inline" class="mb-16" @submit.prevent>
            <a-form-item>
                <companySelect v-model="queryForm.companyId" />
            </a-form-item>
            <a-form-item>
                <a-select v-model:value="queryForm.paymentMethod" placeholder="收款方向" allow-clear style="width: 120px"
                    :options="[{ label: '企业自收款', value: 1 }, { label: '平台代收款', value: 2 }]" />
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

        <a-table :data-source="tableData" bordered :loading="loading" :columns="columns" row-key="id"
            :pagination="tablePagination" :scroll="{ x: 1000 }" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'company'">
                    <div>{{ record.companyName }}</div>
                    <div class="text-12 color-#999">ID: {{ record.companyId }}</div>
                </template>
                <template v-else-if="column.key === 'apps'">
                    <template v-if="!formatApps(record).length">—</template>
                    <template v-else-if="formatApps(record).length <= 2">
                        <div v-for="app in formatApps(record)" :key="app">{{ app }}</div>
                    </template>
                    <a-tooltip v-else placement="top" :title="formatApps(record).join('\n')">
                        <div>
                            <div v-for="app in formatApps(record).slice(0, 2)" :key="app">{{ app }}</div>
                            <div class="text-12 color-#999">等 {{ formatApps(record).length }} 个端...</div>
                        </div>
                    </a-tooltip>
                </template>
                <template v-else-if="column.key === 'paymentMethod'">
                    <a-tag :color="payDirTag[record.paymentMethod]">{{ payDirLabel[record.paymentMethod] || '-' }}</a-tag>
                </template>
                <template v-else-if="column.key === 'orderAmount'">
                    <div>¥ {{ fmtCent(record.orderAmountCny) }}</div>
                    <div class="text-12 color-#999">$ {{ fmtCent(record.orderAmountUsd) }}</div>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" size="small" @click="openDetail(record)"><template #icon><EyeOutlined /></template>详情</a-button>
                </template>
            </template>
        </a-table>

        <BillDetailDrawer v-model="drawerVisible" :bill-id="currentBillId" />
    </div>
</template>
