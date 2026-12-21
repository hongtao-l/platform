<script setup>
import { ref, watch, computed } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getCreditLimitLogList } from '@/api/finance/index.js'
import { fmtUnix } from '@/utils/index.js'

const visible = defineModel({ default: false })
const props = defineProps({ row: { type: Object, default: null } })

const loading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const timeRange = ref([])

watch(visible, (val) => {
    if (val) {
        timeRange.value = []
        page.value = 1
        loadList()
    }
})

async function loadList() {
    if (!props.row?.companyId) return
    loading.value = true
    try {
        const params = {
            companyId: props.row.companyId,
            page: page.value,
            pageSize: pageSize.value,
        }
        if (timeRange.value?.length === 2) {
            params.createdStartTime = timeRange.value[0].unix()
            params.createdEndTime = timeRange.value[1].unix()
        }
        const res = await getCreditLimitLogList(params)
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
    loadList()
}

function handleReset() {
    timeRange.value = []
    handleSearch()
}

const fmtPrice = (fen) => fen != null ? '¥' + (fen / 100).toFixed(2) : '-'

const columns = [
    { key: 'createdAt', title: '操作时间', width: 160 },
    { key: 'operateUser', title: '操作账号', dataIndex: 'operateUser', width: 120 },
    { key: 'creditLimit', title: '信用额度', width: 120 },
    { key: 'remark', title: '备注信息', dataIndex: 'remark', width: 180, ellipsis: true },
]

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
    loadList()
}
</script>

<template>
    <a-drawer v-model:open="visible" :title="`额度变更记录 - ${row?.companyName || ''}`" :size="640" destroy-on-hidden>
        <a-form :model="{ timeRange }" layout="inline" class="mb-16" @submit.prevent>
            <a-form-item>
                <a-range-picker :placeholder="['操作开始时间', '操作结束时间']" v-model:value="timeRange" format="YYYY-MM-DD" />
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
        <a-table :data-source="list" :columns="columns" :loading="loading" bordered :pagination="tablePagination"
            :scroll="{ x: 580 }" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'createdAt'">{{ fmtUnix(record.createdAt) }}</template>
                <template v-else-if="column.key === 'creditLimit'">{{ fmtPrice(record.creditLimit) }}</template>
            </template>
            <template #emptyText>暂无记录</template>
        </a-table>
    </a-drawer>
</template>
