<template>
    <hmContainer>
        <!-- 筛选区 -->
        <a-card hoverable class="mb-16">
            <a-alert type="info" show-icon :closable="false" class="mb-16">
                <template #title>
                    <div class="tool-alert">
                        <span class="tool-alert__text">
                            使用平台产测工具的生产工单，需先下载产测工具后再进行生产；未使用平台产测工具的工单（非平台产测），无需下载，可忽略。
                        </span>
                        <a-button v-hasPermi="'production:productionOrder:downloadTool'" size="small" type="primary" class="tool-alert__btn"
                            @click="downloadToolVisible = true">
                            <template #icon><DownloadOutlined /></template>
                            下载产测工具
                        </a-button>
                    </div>
                </template>
            </a-alert>
            <SearchForm v-model="searchForm" @search="handleSearch" />
            <!-- 操作按钮区 -->
            <div class="action-bar">
                <a-button v-hasPermi="'production:addProductionOrder'" type="primary" @click="handleAddOrder">
                    <template #icon><PlusOutlined /></template>
                    创建工单
                </a-button>
                <a-button v-hasPermi="'production:productionOrder:assignGroup'" @click="handleAssignGroup">
                    <template #icon><ClusterOutlined /></template>
                    指定产测分组
                </a-button>
            </div>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :row-selection="rowSelection" :loading="loading"
                :scroll="{ x: 2100 }" row-key="orderId" bordered @change="handleTableChange"
                :pagination="tablePagination">
                <template #bodyCell="{ column, record }">
                    <!-- 工单信息 -->
                    <template v-if="column.key === 'order'">
                        <div>{{ record.name }}</div>
                        <div style="color: #666;">{{ record.orderId }}</div>
                    </template>

                    <!-- 所属企业 -->
                    <template v-else-if="column.key === 'company'">
                        <div>{{ record.companyName }}</div>
                        <div style="color: #666;">{{ record.companyId }}</div>
                    </template>

                    <!-- 生产产品 -->
                    <template v-else-if="column.key === 'product'">
                        <div>{{ record.productName }}</div>
                        <div style="color: #666;">{{ record.productId }}</div>
                        <div v-if="record.pcbaProductId" style="color: #999;font-size:12px;">
                            方案：{{ record.pcbaProductName }} / {{ record.pcbaProductId }}
                        </div>
                    </template>

                    <!-- 设备类型 -->
                    <template v-else-if="column.key === 'productKind'">
                        <a-tag :color="record.productKind === 1 ? 'blue' : 'green'">
                            {{ record.productKind === 1 ? '方案产品' : '整机产品' }}
                        </a-tag>
                    </template>

                    <!-- 创建时间 -->
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatDateTime(record.createdAt) }}
                    </template>

                    <!-- 生产工具 -->
                    <template v-else-if="column.key === 'produceToolType'">
                        <a-tag color="blue">
                            {{ record.produceToolType === 1 ? '平台产测' : '非平台产测' }}
                        </a-tag>
                    </template>

                    <!-- 生产进度 -->
                    <template v-else-if="column.key === 'progress'">
                        <div class="progress-cell">
                            <div class="progress-info">
                                <span>已生产 <b>{{ (record.producedCount ?? 0).toLocaleString() }}</b> / {{ (record.licenseCount ?? 0).toLocaleString() }}</span>
                                <span>待生产 {{ (record.waitProduceCount ?? 0).toLocaleString() }}</span>
                            </div>
                            <a-progress :percent="record.produceProgress ?? 0" :stroke-color="getProgressColor(record)" :show-info="false" />
                            <div class="progress-pct" :style="{ color: getProgressColor(record) }">{{ record.produceProgress ?? 0 }}%</div>
                        </div>
                    </template>

                    <!-- 工单状态 -->
                    <template v-else-if="column.key === 'status'">
                        <span v-if="record.status === 1" class="status-text status-pending">待生产</span>
                        <span v-else-if="record.status === 2" class="status-text status-producing">生产中</span>
                        <span v-else-if="record.status === 10" class="status-text status-done">生产完成</span>
                        <span v-else-if="record.status === 3" class="status-text status-stopped">已终止生产</span>
                    </template>

                    <!-- 授权提醒 -->
                    <template v-else-if="column.key === 'alarm'">
                        <div class="flex items-center justify-center gap-4">
                            <template v-if="record.isLicenseAlarm === 1">
                                <span class="text-13">低于{{ record.licenseRemainCount }}{{ record.licenseRemainType === 1 ? '%' : '个' }}，产测强提醒</span>
                            </template>
                            <span v-else class="text-13 color-#999">未开启</span>
                            <a-button type="text" size="small" @click="handleLicenseSetting(record)">
                                <template #icon><EditOutlined /></template>
                            </a-button>
                        </div>
                    </template>

                    <!-- 操作 -->
                    <template v-else-if="column.key === 'action'">                        <a-space :size="4" wrap>
                            <a-button v-hasPermi="'production:productionOrder:edit'" v-if="[1, 2].includes(record.status)" type="link" size="small" @click="handleEdit(record)">
                                <template #icon><FormOutlined /></template>编辑工单
                            </a-button>
                            <a-button v-hasPermi="'production:productionOrder:add'" type="link" size="small" @click="handleCopyOrder(record)">
                                <template #icon><CopyOutlined /></template>复制创建
                            </a-button>
                            <a-button type="link" size="small" @click="handleOrderDetail(record)">
                                <template #icon><FileTextOutlined /></template>工单详情
                            </a-button>
                            <a-button v-hasPermi="'production:productionOrder:terminate'" v-if="[1, 2].includes(record.status) && record.produceToolType === 1" type="link" size="small" danger @click="handleTerminate(record)">
                                <template #icon><StopOutlined /></template>终止生产
                            </a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>
        <!-- 修改产测分组组件 -->
        <UpdateOrderGroup v-model:show="updateGroupVisible" :orderList="selectedRows" @success="handleUpdateGroupSuccess" />
        <LicenseSetting v-model:show="licenseSettingVisible" :order="currentLicenseRow" @success="getList" />
        <DownloadToolModal v-model:show="downloadToolVisible" />
    </hmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, ClusterOutlined, FormOutlined, CopyOutlined, FileTextOutlined, StopOutlined, DownloadOutlined } from '@antdv-next/icons'
import { h } from 'vue'
import SearchForm from './search.vue'
import UpdateOrderGroup from './updateOrderGroup.vue'
import LicenseSetting from './licenseSetting.vue'
import DownloadToolModal from './components/DownloadToolModal.vue'
import { useRouter } from 'vue-router'
import { getOrderList, updateOrderStatusAPI } from '@/api/production/order.js'
import { formatDateTime } from '@/utils'
import { useAppStore } from "@/stores/app.js";
const app = useAppStore()
const { message, modal } = App.useApp()
const router = useRouter()
const tableData = ref([])
const selectedRows = ref([])
const total = ref(0)
const pageSize = ref(10)
const page = ref(1)

// 搜索表单
const searchForm = ref({
    orderValue: '',
    productId: '',
    groupId: '',
    createdAtRange: null,
})

// 保存转换后的查询参数
const searchParams = ref({})

// 排序参数
const orderBy = ref('')
const orderType = ref('asc')

const updateGroupVisible = ref(false)
const loading = ref(false)
const licenseSettingVisible = ref(false)
const currentLicenseRow = ref({})
const downloadToolVisible = ref(false)

async function getList() {
    try {
        loading.value = true
        const result = await getOrderList({
            ...searchParams.value,
            page: page.value,
            pageSize: pageSize.value,
            orderBy: orderBy.value,
            orderType: orderType.value
        })
        if (result.code === 0) {
            tableData.value = result.data.list
            total.value = result.data.page.totalCount
        }
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
}

const rowSelection = computed(() => ({
    selectedRowKeys: selectedRows.value.map(item => item.orderId),
    onChange: (keys, rows) => {
        selectedRows.value = rows
    },
}))

const statusFilters = [
    { text: '待生产', value: 1 },
    { text: '生产中', value: 2 },
    { text: '已完成', value: 10 },
    { text: '停止生产', value: 3 }
]
function filterStatus(value, record) {
    return record.status === value
}

const columns = computed(() => [
    { key: 'order', title: '工单信息', width: 180 },
    // 所属企业仅平台端展示（平台 company_id = "0"）
    ...(app.isPlatform ? [{ key: 'company', title: '所属企业', width: 190 }] : []),
    { key: 'product', title: '生产产品', width: 200 },
    { key: 'productKind', title: '设备类型', width: 110, align: 'center' },
    { key: 'produceToolType', title: '生产工具', width: 120, align: 'center' },
    { key: 'licenseCount', title: '授权总数', dataIndex: 'licenseCount', width: 130, align: 'center', sorter: true },
    { key: 'createdAt', title: '创建时间', dataIndex: 'createdAt', width: 170 },
    { key: 'progress', title: '生产进度', width: 280 },
    { key: 'status', title: '工单状态', width: 120, align: 'center', filters: statusFilters, onFilter: filterStatus },
    { key: 'testGroupName', title: '生产分组', dataIndex: 'testGroupName', width: 280 },
    { key: 'alarm', title: '授权提醒', width: 200, align: 'center' },
    { key: 'action', title: '操作', width: 230, fixed: 'right' },
])

function handleAssignGroup() {
    if (selectedRows.value.length > 0) {
        updateGroupVisible.value = true
    } else {
        message.error('请选择要操作的工单')
    }
}

function handleEdit(row) {
    router.push({
        path: '/production/addProductionOrder',
        query: {
            orderId: row.orderId
        }
    })
}

function handleUpdateGroupSuccess() {
    getList()
}

function handleAddOrder() {
    router.push('/production/addProductionOrder')
}

function handleLicenseSetting(row) {
    currentLicenseRow.value = row
    licenseSettingVisible.value = true
}

function handleCopyOrder(row) {
    router.push({
        path: '/production/addProductionOrder',
        query: { copyFrom: row.orderId }
    })
}

function handleOrderDetail(row) {
    router.push({ path: '/production/productionOrderDetail', query: { orderId: row.orderId } })
}

function handleSearch(searchData) {
    page.value = 1
    searchParams.value = searchData
    getList()
}

function handleTerminate(row) {
    modal.confirm({
        title: '终止生产',
        content: h('span', null, [
            '终止生产不可恢复，',
            h('span', { style: 'color: #F56C6C; font-weight: bold' }, '待生产的License将销毁！'),
            '，系统会反还你的授权余额。你确认要停止吗？'
        ]),
        okText: '确 认',
        cancelText: '取 消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const result = await updateOrderStatusAPI({
                orderIds: [row.orderId],
                status: 3,
            })
            if (result.code === 0) {
                message.success('终止生产成功')
                getList()
            }
        },
    })
}

// 进度条颜色
function getProgressColor(row) {
    if (row.status === 10) return '#67C23A'
    if (row.status === 3) return '#F56C6C'
    if ((row.produceProgress ?? 0) > 0) return '#409EFF'
    return '#C0C4CC'
}

// 分页变化回调（a-table @change 首参为 pager 对象，由 handleTableChange 分发调用）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50'],
    showTotal: (t) => `共${t}条记录`,
}))

// 处理排序/分页事件（分页变化走 handlePageChange，排序仍走原逻辑）
function handleTableChange(pager, filters, sorter) {
    // 分页变化（pager.current/pageSize 与当前值不同）交给 handlePageChange，避免与排序逻辑冲突
    if (pager && (pager.current !== page.value || pager.pageSize !== pageSize.value)) {
        handlePageChange(pager)
        return
    }
    // 若由分页触发（无 sorter），直接返回，避免重置回第 1 页
    if (!sorter || !sorter.order) return
    // 映射前端prop到后端orderBy枚举
    const propMap = {
        licenseCount: 'license_count',
        producedCount: 'produce_count',
        produceToolType: 'produce_tool_type'
    }
    orderBy.value = sorter?.order ? (propMap[sorter.field] || '') : ''
    orderType.value = sorter?.order === 'ascend' ? 'asc' : 'desc'
    page.value = 1
    getList()
}

getList();
</script>

<style scoped lang="scss">
.tool-alert {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;

    &__text {
        flex: 1;
        min-width: 0;
    }

    &__btn {
        flex-shrink: 0;
    }
}

.action-bar {
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 12px;
}

.progress-cell {
    .progress-info {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        color: #666;
        margin-bottom: 4px;

        b {
            color: #303133;
        }
    }

    .progress-pct {
        text-align: right;
        font-size: 12px;
        margin-top: 2px;
    }
}

.status-text {
    font-size: 13px;
    font-weight: 500;

    &.status-pending {
        color: #909399;
    }

    &.status-producing {
        color: #409EFF;
    }

    &.status-done {
        color: #67C23A;
    }

    &.status-stopped {
        color: #F56C6C;
    }
}
</style>
