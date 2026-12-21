<script setup>
import { getOperationTaskDeviceProcessDetail } from '@/api/device/operation.js'
import dayjs from 'dayjs'
import { ref, watch, computed } from 'vue'

const visible = defineModel({ default: false })

const props = defineProps({
    taskId: { type: [String, Number], default: '' },
    license: { type: String, default: '' },
})

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])
const loading = ref(false)

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

const getList = async () => {
    if (!props.taskId || !props.license) return
    loading.value = true
    try {
        const res = await getOperationTaskDeviceProcessDetail({
            taskId: props.taskId,
            license: props.license,
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code === 0) {
            tableData.value = res.data.list
            total.value = res.data.page.totalCount
        }
    } finally {
        loading.value = false
    }
}

// 打开时重置并加载
watch(visible, (val) => {
    if (val) {
        page.value = 1
        getList()
    }
})

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

function getProcessStatus(value) {
    const kv = {
        1: { text: '处理中', color: 'blue' },
        2: { text: '失败', color: 'red' },
        3: { text: '已完成', color: 'success' },
    }
    return kv[value] || { text: '-', color: 'default' }
}

const columns = [
    { key: 'index', title: '序号', width: 60, align: 'center' },
    { key: 'status', title: '处理进度', width: 110, align: 'center' },
    { key: 'desc', title: '返回错误信息', width: 160, ellipsis: true },
    { key: 'createdAt', title: '触发时间', width: 190, sorter: (a, b) => (a.createdAt || 0) - (b.createdAt || 0) },
]
</script>

<template>
    <a-drawer v-model:open="visible" :size="700" destroy-on-hidden>
        <template #title>
            <span class="drawer-title">License：<b>{{ license }}</b></span>
        </template>

        <a-table
            :data-source="tableData"
            :columns="columns"
            bordered
            :loading="loading"
            style="width: 100%"
            row-key="id"
            :pagination="tablePagination" @change="handlePageChange"
        >
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">
                    {{ (page - 1) * pageSize + index + 1 }}
                </template>
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="getProcessStatus(record.status).color">
                        {{ getProcessStatus(record.status).text }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'desc'">
                    {{ record.desc || '-' }}
                </template>
                <template v-else-if="column.key === 'createdAt'">
                    {{ record.createdAt ? dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-' }}
                </template>
            </template>
        </a-table>
    </a-drawer>
</template>

<style scoped>
.drawer-title {
    font-size: 14px;
    color: #303133;
}
.drawer-title b {
    color: #1677ff;
}
</style>
