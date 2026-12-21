<script setup>
import dayjs from 'dayjs'
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, StopOutlined, EyeOutlined } from '@antdv-next/icons'
import BatchDetailDrawer from './components/BatchDetailDrawer.vue'
import AdminOpenDrawer from './components/AdminOpenDrawer.vue'
import AdminCloseDrawer from './components/AdminCloseDrawer.vue'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import PackageSelect from '@/components/searchSelect/packageSelect.vue'
import { getAdminRecordList, cancelPackageOpen } from '@/api/packages/packageAdmin.js'
import { formatDateTime } from '@/utils'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 搜索
const searchBatchNo = ref('')
const searchKey = ref('')
const deviceCompanyId = ref('')
const packageCompanyId = ref('')
const packageId = ref('')
const produceOrderId = ref('')
const searchDateRange = ref([])

async function getList() {
    loading.value = true
    try {
        const res = await getAdminRecordList({
            page: currentPage.value, pageSize: pageSize.value,
            serialNumber: searchBatchNo.value || undefined,
            target: searchKey.value || undefined,
            deviceCompanyId: deviceCompanyId.value || undefined,
            packageCompanyId: packageCompanyId.value || undefined,
            packageId: packageId.value || undefined,
            produceOrderId: produceOrderId.value || undefined,
            startTime: searchDateRange.value?.[0] ? dayjs(searchDateRange.value[0]).unix() : '',
            endTime: searchDateRange.value?.[1] ? dayjs(searchDateRange.value[1]).unix() : '',
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

function handleSearch() {
    currentPage.value = 1
    getList()
}

function handleReset() {
    searchBatchNo.value = ''
    searchKey.value = ''
    deviceCompanyId.value = ''
    packageCompanyId.value = ''
    packageId.value = ''
    produceOrderId.value = ''
    searchDateRange.value = []
    handleSearch()
}

// 开通套餐抽屉
const openDrawerShow = ref(false)

function handleOpenPackage() {
    openDrawerShow.value = true
}

function handleOpenSuccess() {
    getList()
}

// 关闭套餐抽屉
const closeDrawerShow = ref(false)

function handleClosePackage() {
    closeDrawerShow.value = true
}

function handleCloseSuccess() {
    getList()
}

// 详情内撤回成功后刷新外层列表（四态计数与「取消开通」按钮状态）
function handleDetailSuccess() {
    getList()
}

// 批次详情抽屉
const detailShow = ref(false)
const detailRow = ref(null)

function operationTagType(type) {
    return type === 1 ? 'success' : 'error'
}
function operationText(type) {
    return type === 1 ? '开通套餐' : '关闭套餐'
}

function handleDetail(row) {
    detailRow.value = row
    detailShow.value = true
}

// 取消开通（列表入口，批次级撤回）
const cancelingId = ref(null)

function canCancel(row) {
    return row.type === 1 && row.effectType === 2 && (row.pendingCount ?? 0) > 0
}

function handleCancelOpen(row) {
    modal.confirm({
        title: '取消开通确认',
        content: `将撤回批次「${row.serialNumber}」全部「待开通」的明细，撤回后不可恢复，是否继续？`,
        okText: '确定取消',
        okType: 'danger',
        cancelText: '返回',
        onOk: async () => {
            cancelingId.value = row.id
            try {
                const res = await cancelPackageOpen({ serialNumber: row.serialNumber, ids: [] })
                if (res.code === 0) {
                    const opened = res.data?.openedLicenses || []
                    if (opened.length > 0) {
                        modal.info({
                            title: '部分明细未撤回',
                            content: `以下 License 在取消前已开通套餐，未撤回：${opened.join('、')}`,
                        })
                    } else {
                        message.success(`已取消开通 ${res.data?.cancelledCount ?? 0} 个目标`)
                    }
                    getList()
                }
            } finally {
                cancelingId.value = null
            }
        },
    })
}

function goOrderDetail(orderId) {
    window.open(`/production/productionOrderDetail?orderId=${orderId}`, '_blank')
}

getList()

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '操作批次号', key: 'serialNumber', dataIndex: 'serialNumber', width: 150 },
    { title: '设备企业/用户企业', key: 'company', width: 130 },
    { title: '套餐企业', key: 'packageCompany', width: 150 },
    { title: '套餐信息', key: 'packageInfo', width: 150 },
    { title: '应用方向', key: 'applicationDirection', width: 100 },
    { title: '操作类型', key: 'type', width: 130 },
    { title: '来源类型', key: 'sourceType', width: 120 },
    { title: '来源工单', key: 'produceOrder', width: 180 },
    { title: '设备/用户数', key: 'targetCount', width: 190, align: 'center' },
    { title: '备注说明', key: 'remark', dataIndex: 'remark', width: 120, ellipsis: true },
    { title: '操作人', key: 'operateUser', dataIndex: 'operateUser', width: 120 },
    { title: '操作时间', key: 'createdAt', width: 160 },
    { title: '操作', key: 'action', width: 100, align: 'center', fixed: 'right' },
]

// a-table 内置分页（后端分页，纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
    current: currentPage.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
    currentPage.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}
</script>

<template>
    <hmContainer>
        <a-card :styles="{ body: { padding: '20px' } }">
            <!-- 标题 & 操作按钮 -->
            <div class="flex justify-between items-center mb-16">
                <div class="text-18 font-600">超管开关套餐记录</div>
                <div class="flex gap-8">
                    <a-button v-hasPermi="'package:admin:close'" danger @click="handleClosePackage">
                        <template #icon><StopOutlined /></template>关闭套餐
                    </a-button>
                    <a-button v-hasPermi="'package:admin:open'" type="primary" @click="handleOpenPackage">
                        <template #icon><PlusOutlined /></template>开通套餐
                    </a-button>
                </div>
            </div>
            <!-- 搜索栏（inline 表单） -->
            <a-form layout="inline" class="mb-16 search-form">
                <a-form-item>
                    <a-input v-model:value="searchBatchNo" placeholder="操作批次号" allow-clear style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="searchKey" placeholder="请输入License/DID/UID/帐号" allow-clear style="width: 240px" />
                </a-form-item>
                <a-form-item>
                    <CompanySelect class="w-340!" v-model="deviceCompanyId" placeholder="设备企业"
                        type1-label="设备企业" type2-label="企业ID" />
                </a-form-item>
                <a-form-item>
                    <CompanySelect  class="w-340!" v-model="packageCompanyId" placeholder="套餐企业"
                        type1-label="套餐企业" type2-label="企业ID" />
                </a-form-item>
                <a-form-item>
                    <PackageSelect v-model="packageId" :company-id="packageCompanyId" :disabled="!packageCompanyId" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="produceOrderId" placeholder="请输入工单ID" allow-clear style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-range-picker v-model:value="searchDateRange" allow-clear
                        :placeholder="['开始时间', '结束时间']" />
                </a-form-item>
                <a-form-item>
                    <a-button type="primary" @click="handleSearch">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button class="ml-8" @click="handleReset">
                        <template #icon><ReloadOutlined /></template>重置
                    </a-button>
                </a-form-item>
            </a-form>
            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered
                style="width: 100%" row-key="id" :scroll="{ x: 1880 }" :pagination="tablePagination"
                @change="handlePageChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'company'">
                        <template v-if="record.deviceCompanyId">
                            <div class="text-gray-400 text-12">{{ record.applicationDirection === 2 ? '用户企业' : '设备企业' }}
                            </div>
                            <div>{{ record.deviceCompanyName }}</div>
                            <div v-if="record.deviceCompanyId" class="text-gray-400 text-12">ID: {{ record.deviceCompanyId }}
                            </div>
                        </template>
                        <span v-else>--</span>
                    </template>
                    <template v-else-if="column.key === 'packageCompany'">
                        <div>{{ record.packageCompanyName || '-' }}</div>
                        <div v-if="record.packageCompanyId" class="text-gray-400 text-12">ID: {{ record.packageCompanyId }}
                        </div>
                    </template>
                    <template v-else-if="column.key === 'packageInfo'">
                        <template v-if="record.type === 2">
                            <div>--</div>
                        </template>
                        <template v-else>
                            <div>{{ record.packageName || '-' }}</div>
                            <div v-if="record.packageId" class="text-gray-400 text-12">ID: {{ record.packageId }}</div>
                        </template>
                    </template>
                    <template v-else-if="column.key === 'applicationDirection'">
                        <div class="text-gray-400 text-12">{{ record.applicationDirection == 1 ? '设备' : '用户' }}</div>
                    </template>
                    <template v-else-if="column.key === 'type'">
                        <a-tag :color="operationTagType(record.type)">
                            {{ operationText(record.type) }}
                        </a-tag>
                        <div v-if="record.effectType" class="text-gray-400 text-12 mt-2">{{ record.effectType ===
                            1 ? "立即生效" : "后生效(用户绑定后)" }}</div>
                    </template>
                    <template v-else-if="column.key === 'sourceType'">
                        {{ { 1: '手动开通', 2: '按工单开通' }[record.sourceType] || '--' }}
                    </template>
                    <template v-else-if="column.key === 'produceOrder'">
                        <template v-if="record.sourceType === 2 && record.produceOrderId">
                            <a-button type="link" size="small" class="p-0" @click="goOrderDetail(record.produceOrderId)">
                                <template #icon><EyeOutlined /></template>{{ record.produceOrderName || record.produceOrderId }}
                            </a-button>
                            <div class="text-gray-400 text-12">{{ record.produceOrderId }}</div>
                        </template>
                        <span v-else>--</span>
                    </template>
                    <template v-else-if="column.key === 'targetCount'">
                        <a-button type="link" size="small" class="p-0" @click="handleDetail(record)">
                            <template #icon><EyeOutlined /></template>{{ record.targetCount }}
                        </a-button>
                        <div v-if="record.type === 1" class="text-12 mt-2">
                            <div style="color: #67c23a">已开通 {{ record.activeCount ?? 0 }}</div>
                            <div style="color: #409eff">待开通 {{ record.pendingCount ?? 0 }}</div>
                            <div style="color: #909399">失败 {{ record.failedCount ?? 0 }}</div>
                            <div style="color: #d46b08">已取消 {{ record.cancelledCount ?? 0 }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button v-hasPermi="'package:admin:cancelOpen'" v-if="canCancel(record)" type="link" danger size="small" class="p-0"
                            :loading="cancelingId === record.id" @click="handleCancelOpen(record)">
                            取消开通
                        </a-button>
                        <span v-else>--</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ record.createdAt ? formatDateTime(record.createdAt) : '-' }}
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 批次详情抽屉 -->
        <BatchDetailDrawer v-model:show="detailShow" :row="detailRow" @success="handleDetailSuccess" />

        <!-- 开通套餐抽屉 -->
        <AdminOpenDrawer v-model:show="openDrawerShow" @success="handleOpenSuccess" />

        <!-- 关闭套餐抽屉 -->
        <AdminCloseDrawer v-model:show="closeDrawerShow" @success="handleCloseSuccess" />
    </hmContainer>
</template>

<style scoped>
.search-form {
    display: flex;
    flex-wrap: wrap;
    row-gap: 12px;
    column-gap: 8px;
}

.search-form :deep(.ant-form-item) {
    margin-bottom: 0;
}
</style>
