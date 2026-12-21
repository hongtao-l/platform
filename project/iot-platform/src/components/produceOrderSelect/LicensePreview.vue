<script setup>
import { getProduceOrderLicenses } from '@/api/packages/packageGift.js'

const props = defineProps({
    orderId: { type: String, default: '' },
    licenseCount: { type: Number, default: 0 },
})

const loading = ref(false)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const pagination = computed(() => ({
    current: currentPage.value,
    pageSize: pageSize.value,
    total: props.licenseCount,
    showSizeChanger: true,
    showTotal: (t) => `共 ${t} 条`,
    pageSizeOptions: ['10', '20', '50', '100'],
}))

function handleTableChange(pager) {
    if (pager.current !== currentPage.value) currentPage.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    fetchLicenses()
}

// 表格列定义
const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: 'License ID', dataIndex: 'license', key: 'license', ellipsis: true },
    { title: '生产状态', key: 'status', width: 90, align: 'center' },
]

async function fetchLicenses() {
    if (!props.orderId) return
    loading.value = true
    try {
        const res = await getProduceOrderLicenses({
            orderId: props.orderId,
            page: currentPage.value,
            pageSize: pageSize.value,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

watch(() => props.orderId, (val) => {
    if (val) {
        currentPage.value = 1
        fetchLicenses()
    } else {
        tableData.value = []
    }
}, { immediate: true })

const statusMap = { 0: '待生产', 1: '烧录中', 2: '烧录失败', 3: '已生产' }
const statusColorMap = { 0: '', 1: 'processing', 2: 'red', 3: 'green' }
</script>

<template>
    <div v-if="orderId" class="license-preview mt-12">
        <div class="preview-header flex justify-between items-center mb-8">
            <span class="font-500 text-14">License 开通预览</span>
            <span class="text-gray-500 text-12">共 {{ licenseCount }} 个 License，将全部用于本次赠送</span>
        </div>

        <a-table :data-source="tableData" :columns="columns" :loading="loading" :pagination="pagination" bordered
            size="small" style="width: 100%;" @change="handleTableChange">
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">
                    {{ (pagination.current - 1) * pagination.pageSize + index + 1 }}
                </template>
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="statusColorMap[record.status]">{{ statusMap[record.status] ?? record.status }}</a-tag>
                </template>
            </template>
        </a-table>
    </div>
</template>
