<script setup>
// Vue 的 API 已通过 unplugin-auto-import 自动导入
import { getCardHistory, exportCardDetail } from '@/api/4G/index.js'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from '@antdv-next/icons'
import { computed } from 'vue'
import editHeader from '@/components/editHeader/index.vue'
import { saveAs } from '@/utils/download'

const { message } = App.useApp()

// 搜索表单
const searchForm = reactive({
    iccid: ''
})

// 表格数据
const tableData = ref([])

// 分页
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}

const columns = [
    { title: '序号', key: 'index', width: 80, align: 'center' },
    { title: '所属卡商', key: 'merchant', width: 150, align: 'center' },
    { title: '调入企业', key: 'targetCompanyName', dataIndex: 'targetCompanyName', width: 150, align: 'center' },
    { title: '批次数量', key: 'batchQuantity', dataIndex: 'batchQuantity', width: 100, align: 'center' },
    { title: '备注信息', key: 'remark', dataIndex: 'remark', width: 200, align: 'center' },
    { title: '调拨时间', key: 'transferTime', dataIndex: 'transferTime', width: 180, align: 'center' },
    { title: '操作', key: 'action', width: 120, align: 'center' },
]

// 查询
const handleSearch = () => {
    page.value = 1
    getList()
}

// 重置
const handleReset = () => {
    searchForm.iccid = ''
    page.value = 1
    getList()
}

// 获取列表数据
const getList = async () => {
    try {
        const res = await getCardHistory({
            iccid: searchForm.iccid,
            page: page.value,
            pageSize: pageSize.value
        })

        if (res.code === 0) {
            tableData.value = res.data.list
            total.value = res.data.page.totalCount
        }
    } catch (error) {
        console.error('查询历史记录失败:', error)
        message.error('查询历史记录失败')
    }
}

// 导出详情
const handleExportDetail = async (row) => {
    try {
        const res = await exportCardDetail(row.id)
        saveAs(res, `4G卡调拨详情_${row.targetCompanyName}_${dayjs(row.transferTime * 1000).format('YYYYMMDD_HH:mm:ss')}.xlsx`)
    } catch (error) {
        console.error('导出详情失败:', error)
    }
}
const formatterTime = (e) => {
    const time = dayjs(e * 1000).format('YYYY-MM-DD HH:mm:ss')
    return e ? time : '-'
}
// 初始化加载数据
onMounted(() => {
    getList()
})
</script>

<template>
    <hm-container hide-title>
        <a-card variant="borderless">
            <editHeader title="4G卡调拨详情" />
            <!-- 搜索区域 -->
            <a-form :model="searchForm" layout="inline" class="mt-24" @submit.prevent>
                <a-form-item>
                    <a-input v-model:value="searchForm.iccid" placeholder="请输入ICCID" allow-clear style="width: 200px" @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-space size="small">
                        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
                        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>
        <a-card variant="borderless" class="mt-24">
            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" bordered row-key="id" class="data-table"
                :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        <span>{{ (page - 1) * pageSize + index + 1 }}</span>
                    </template>
                    <template v-else-if="column.key === 'merchant'">
                        <div>{{ record.merchantName || '-' }}</div>
                        <div v-if="record.merchantId" style="color: #909399; font-size: 12px;">ID: {{ record.merchantId }}</div>
                    </template>
                    <template v-else-if="column.key === 'transferTime'">
                        {{ formatterTime(record.transferTime) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="handleExportDetail(record)"><template #icon><DownloadOutlined /></template>导出详情</a-button>
                    </template>
                </template>
            </a-table>
        </a-card>
    </hm-container>
</template>

<style scoped>
.view-history-container {
    padding: 20px;
    background: #fff;
}

.search-section {
    margin-bottom: 20px;
}

.tip-box {
    background: #fff9e6;
    border: 1px solid #ffe58f;
    padding: 12px 16px;
    margin-bottom: 20px;
    border-radius: 4px;
    color: #333;
    font-size: 14px;
}

.data-table {
    margin-bottom: 20px;
}
</style>
