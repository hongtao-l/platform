<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, ClockCircleOutlined, MonitorOutlined, FileTextOutlined, WarningFilled, EyeOutlined, CheckCircleOutlined } from '@antdv-next/icons'
import { getRechargeApplyList } from '@/api/finance/index.js'
import { fmtUnix } from '@/utils/index.js'
import companySelect from '@/components/searchSelect/companySelect.vue'
import AuditDrawer from './AuditDrawer.vue'

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const searchForm = ref({
    serialNumber: '',
    companyId: '',
    auditStatus: -1,
})

const statusMap = {
    0: { label: '待审核', color: '#e6a23c' },
    1: { label: '已通过', color: '#67c23a' },
    2: { label: '已驳回', color: '#f56c6c' },
}
const typeMap = { 1: '在线充值', 2: '对公转账' }

const statusOptions = [
    { label: '全部', value: -1 },
    { label: '待审核', value: 0 },
    { label: '已通过', value: 1 },
    { label: '已驳回', value: 2 },
]

async function getList() {
    loading.value = true
    try {
        const res = await getRechargeApplyList(searchForm.value)
        if (res.code === 0) {
            tableData.value = res.data?.list || []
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
    searchForm.value = { serialNumber: '', companyId: '', auditStatus: -1 }
    handleSearch()
}

// 查看凭证
const previewVisible = ref(false)
const previewIndex = ref(0)
function openVoucher(jsonStr) {
    try {
        const urls = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr
        previewUrls.value = Array.isArray(urls) ? urls : [urls]
    } catch {
        previewUrls.value = [jsonStr]
    }
    previewIndex.value = 0
    previewVisible.value = true
}
const previewUrls = ref([])

// 审核
const auditVisible = ref(false)
const auditRow = ref(null)
function openAudit(row) {
    auditRow.value = row
    auditVisible.value = true
}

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
    { title: '充值流水号', dataIndex: 'serialNumber', key: 'serialNumber', width: 160, ellipsis: true },
    { title: '企业信息', key: 'company', width: 200 },
    { title: '充值金额', key: 'amount', width: 120, align: 'center' },
    { title: '充值方式', key: 'type', width: 140 },
    { title: '状态', key: 'status', width: 100, align: 'center' },
    { title: '提交时间', key: 'createdAt', width: 160 },
    { title: '操作', key: 'action', width: 80, align: 'center' },
]

getList()

defineExpose({ getList })
</script>

<template>
    <div>
        <!-- 搜索 -->
        <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
            <a-form-item>
                <a-input v-model:value="searchForm.serialNumber" placeholder="流水号" allow-clear style="width: 160px;" />
            </a-form-item>
            <a-form-item>
                <companySelect v-model="searchForm.companyId" />
            </a-form-item>
            <a-form-item>
                <a-select v-model:value="searchForm.auditStatus" placeholder="审核状态" style="width: 120px;"
                    :options="statusOptions" />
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

        <div class="flex items-center gap-6 mb-12">
            <ClockCircleOutlined />
            <span class="font-600">充值审核列表</span>
        </div>

        <a-table :data-source="tableData" :loading="loading" bordered :columns="columns" row-key="id"
            :pagination="tablePagination" :scroll="{ x: 1000 }" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'company'">
                    <div>{{ record.companyName || '-' }}</div>
                    <div class="text-12" style="color: #909399;">ID: {{ record.companyId || '-' }}</div>
                </template>
                <template v-else-if="column.key === 'amount'">
                    {{ record.currency || '' }} {{ record.amount != null ? (record.amount / 100).toFixed(2) : '-' }}
                </template>
                <template v-else-if="column.key === 'type'">
                    <div>
                        <MonitorOutlined v-if="record.type === 1" style="color: #409eff; margin-right: 4px;" />
                        <FileTextOutlined v-else style="margin-right: 4px;" />
                        {{ typeMap[record.type] || '-' }}
                    </div>
                    <div v-if="record.type === 1 && record.outTradeNo" class="text-12" style="color: #909399;">
                        交易号: {{ record.outTradeNo }}
                    </div>
                    <a-button v-if="record.type === 2 && record.remittanceVoucher" type="link" size="small"
                        class="p-0 text-12" @click="openVoucher(record.remittanceVoucher)"><template #icon><EyeOutlined /></template>查看凭证</a-button>
                </template>
                <template v-else-if="column.key === 'status'">
                    <span :style="{ color: statusMap[record.auditStatus]?.color }">
                        ● {{ statusMap[record.auditStatus]?.label || '-' }}
                    </span>
                    <a-tooltip v-if="record.auditStatus === 2 && record.auditReason" placement="top">
                        <template #title>{{ record.auditReason }}</template>
                        <WarningFilled style="margin-left: 4px; color: #f56c6c; cursor: pointer;" />
                    </a-tooltip>
                </template>
                <template v-else-if="column.key === 'createdAt'">
                    {{ fmtUnix(record.createdAt) }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" size="small" class="p-0" :disabled="record.auditStatus !== 0"
                        @click="openAudit(record)"><template #icon><CheckCircleOutlined /></template>审核</a-button>
                </template>
            </template>
        </a-table>

        <!-- 图片预览 -->
        <a-image v-if="previewVisible" :width="0" :src="previewUrls[previewIndex] || ''"
            :preview="{ visible: previewVisible, images: previewUrls, current: previewIndex, onVisibleChange: (v) => (previewVisible = v) }"
            style="display: none;" />

        <!-- 审核抽屉 -->
        <AuditDrawer v-model="auditVisible" :row="auditRow" @success="getList" />
    </div>
</template>
