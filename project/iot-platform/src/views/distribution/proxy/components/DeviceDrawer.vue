<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'
import { getDistributionDeviceList, exportDistributionDevices } from '@/api/distribution/my.js'
import { CopyOutlined, DownloadOutlined } from '@antdv-next/icons'

const { message } = App.useApp()

const props = defineProps({
    row: { type: Object, default: null },
})

const visible = defineModel({ type: Boolean, default: false })

const drawerTitle = computed(() => {
    const batchNo = props.row?.distributionBatchNo
    return batchNo ? `分销详情 - ${batchNo}` : '分销详情'
})

// ── 摘要 items（:items 数组写法） ──
const summaryItems = computed(() => [
    { key: 'batchNo', label: '批次号', content: props.row?.distributionBatchNo || '—' },
    {
        key: 'deviceCount',
        label: '设备数量',
        content: props.row?.totalLicenseLimit != null ? `${props.row.totalLicenseLimit} 台` : '—',
    },
    { key: 'parentCompany', label: '上级分销', content: props.row?.parentCompanyName || '—' },
    { key: 'createdAt', label: '分销时间', content: formatTime(props.row?.createdAt) },
])

function formatTime(ts) {
    if (!ts) return '—'
    return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
}

// ── 设备列表 ──
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (t) => `共 ${t} 条`,
}))

async function getDeviceList() {
    if (!props.row?.id) return
    loading.value = true
    try {
        const res = await getDistributionDeviceList({
            distributionRelationId: props.row.id,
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

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getDeviceList()
}

// ── 导出 ──
const exporting = ref(false)

async function handleExport() {
    if (!props.row?.id) return
    exporting.value = true
    try {
        const res = await exportDistributionDevices(props.row.id)
        window.open(res.data)
    } catch {
        // handled by request interceptor
    } finally {
        exporting.value = false
    }
}

const { copy: clipboardCopy } = useClipboard()
function copyText(text) {
    clipboardCopy(text).then(() => {
        message.success('已复制')
    })
}

// 设备表格列
const columns = [
    {
        title: 'License', key: 'license', width: 180,
    },
    {
        title: '所属产品', key: 'product', width: 180,
    },
    {
        title: '设备状态', key: 'activeStatus', width: 100, align: 'center',
    },
]

watch(visible, (val) => {
    if (val && props.row) {
        page.value = 1
        getDeviceList()
    }
})
</script>

<template>
    <a-drawer v-model:open="visible" :title="drawerTitle" :size="880" destroy-on-hidden>
        <template v-if="row">
            <!-- 摘要信息 -->
            <a-descriptions :items="summaryItems" :column="2" bordered class="mb-20" size="small">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'deviceCount'">
                        <span class="font-600">
                            {{ row.totalLicenseLimit != null ? `${row.totalLicenseLimit} 台` : '—' }}
                        </span>
                    </template>
                </template>
            </a-descriptions>

            <!-- 设备列表标题 + 导出 -->
            <div class="flex items-center justify-between mb-12">
                <h4 class="font-600">设备列表</h4>
                <a-button @click="handleExport" :loading="exporting">
                    <template #icon><DownloadOutlined /></template>导出
                </a-button>
            </div>

            <!-- 设备表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered size="small"
                row-key="license" @change="handlePageChange"
                :pagination="tablePagination">
                <template #bodyCell="{ column, record }">
                    <!-- License -->
                    <template v-if="column.key === 'license'">
                        <div class="flex items-center gap-4">
                            <span>{{ record.license || '—' }}</span>
                            <CopyOutlined v-if="record.license" class="cursor-pointer color-#409eff"
                                @click="copyText(record.license)" />
                        </div>
                    </template>

                    <!-- 所属产品 -->
                    <template v-else-if="column.key === 'product'">
                        <div class="font-600">{{ record.productName || '—' }}</div>
                        <div class="text-12 color-#999">{{ record.productId || '' }}</div>
                    </template>

                    <!-- 设备状态 -->
                    <template v-else-if="column.key === 'activeStatus'">
                        <a-tag v-if="record.activeStatus === 1" color="success">已激活</a-tag>
                        <a-tag v-else-if="record.activeStatus === 0" color="default">未激活</a-tag>
                        <span v-else>-</span>
                    </template>
                </template>
            </a-table>
        </template>
    </a-drawer>
</template>
