<template>
    <hmContainer>
        <div class="mb-16">
            <div class="text-18 font-600">多设备套餐开通</div>
            <div class="text-gray-400 text-12 mt-4">按用户身份创建多设备套餐任务，再指定 License/DID 开通</div>
        </div>

        <a-alert type="warning" show-icon :closable="false" class="mb-16"
            title="创建任务不会立即扣费，每台设备开通成功时按赠送套餐商务配置扣除对应套餐底价，请确保用户归属企业余额充足。" />

        <a-card variant="borderless" class="mb-16">
            <a-form layout="inline" class="search-form">
                <a-form-item>
                    <a-input v-model:value="filters.userIdentity" placeholder="请输入 UID/手机号/邮箱" allow-clear
                        style="width: 220px" @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="filters.orderId" placeholder="请输入订单号" allow-clear
                        style="width: 200px" @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-space-compact>
                        <a-select v-model:value="filters.packageSearchType" style="width: 110px"
                            :options="[
                                { label: '套餐名称', value: 'name' },
                                { label: '套餐ID', value: 'id' },
                            ]" />
                        <a-input v-model:value="filters.packageSearchValue" placeholder="请输入套餐名称/ID" allow-clear
                            style="width: 200px" @press-enter="handleSearch" />
                    </a-space-compact>
                </a-form-item>
                <a-form-item v-if="isPlatform">
                    <a-space-compact>
                        <a-select v-model:value="filters.packageCompanySearchType" style="width: 110px"
                            :options="[
                                { label: '套餐企业', value: 'name' },
                                { label: '企业ID', value: 'id' },
                            ]" />
                        <a-input v-model:value="filters.packageCompanySearchValue" placeholder="请输入套餐企业/企业ID"
                            allow-clear style="width: 200px" @press-enter="handleSearch" />
                    </a-space-compact>
                </a-form-item>
                <a-form-item>
                    <a-range-picker v-model:value="filters.dateRange" allow-clear
                        :placeholder="['创建开始时间', '创建结束时间']" />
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
        </a-card>

        <a-card variant="borderless">
            <div class="flex items-center justify-between mb-12">
                <div class="text-16 font-600">多设备套餐任务</div>
                <a-button v-hasPermi="'package:multiGift:open'" type="primary" @click="handleCreate">
                    <template #icon><PlusOutlined /></template>多设备套餐开通
                </a-button>
            </div>
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered style="width: 100%"
                row-key="id" :scroll="{ x: 1900 }" :pagination="tablePagination" @change="handlePageChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'taskNo'">
                        <a-typography-text copyable>{{ record.taskNo }}</a-typography-text>
                    </template>
                    <template v-else-if="column.key === 'userIdentity'">
                        <div class="font-500">
                            <a-tag>{{ IDENTITY_TYPE[record.userIdentityType] || '-' }}</a-tag>
                            {{ record.userCountryCode ? `+${record.userCountryCode} ` : '' }}{{ record.userIdentity }}
                        </div>
                        <div class="text-gray-400 text-12">账号：{{ record.userAccount || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'packageInfo'">
                        <div class="font-500">{{ record.packageName }}</div>
                        <div class="text-gray-400 text-12">ID: {{ record.packageId }}</div>
                    </template>
                    <template v-else-if="column.key === 'orderId'">
                        <a-typography-text copyable>{{ record.orderId }}</a-typography-text>
                    </template>
                    <template v-else-if="column.key === 'packageDeviceNum'">
                        {{ record.packageDeviceNum }}
                    </template>
                    <template v-else-if="column.key === 'counts'">
                        <a-button type="link" size="small" class="p-0" @click="handleDetail(record)">
                            共 {{ record.packageDeviceNum }} 台
                        </a-button>
                        <div class="text-12 mt-2 count-lines">
                            <div style="color: #e6a23c"><i class="dot" />待绑定 {{ record.pendingCount ?? 0 }}</div>
                            <div style="color: #67c23a"><i class="dot" />已开通 {{ record.openedCount ?? 0 }}</div>
                            <div style="color: #f56c6c"><i class="dot" />开通失败 {{ record.failedCount ?? 0 }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'operateCompany'">
                        <div>{{ record.operateCompanyName || '-' }}</div>
                        <div class="text-gray-400 text-12">企业ID: {{ record.operateCompanyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'packageCompany'">
                        <div>{{ record.packageCompanyName || '-' }}</div>
                        <div class="text-gray-400 text-12">企业ID: {{ record.packageCompanyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'creator'">
                        <div>{{ record.creatorName || '-' }}</div>
                        <div class="text-gray-400 text-12">{{ record.creatorAccount || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ fmtCST(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'remark'">
                        <span :title="record.remark">{{ record.remark || '-' }}</span>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="handleDetail(record)">
                            <template #icon><EyeOutlined /></template>详情
                        </a-button>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无任务" />
                </template>
            </a-table>
        </a-card>

        <CreateTaskDrawer v-model:open="createVisible" @success="handleCreateSuccess" />
        <TaskDetailDrawer v-model:open="detailVisible" :task-id="detailTaskId" @success="getList" />
    </hmContainer>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EyeOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getMultiGiftTaskList } from '@/api/packages/multiGift.js'
import CreateTaskDrawer from './components/CreateTaskDrawer.vue'
import TaskDetailDrawer from './components/TaskDetailDrawer.vue'
import { IDENTITY_TYPE, fmtCST } from './components/statusMaps.js'

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const loading = ref(false)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const createVisible = ref(false)
const detailVisible = ref(false)
const detailTaskId = ref(null)

const filters = reactive({
    userIdentity: '',
    orderId: '',
    packageSearchType: 'name',
    packageSearchValue: '',
    packageCompanySearchType: 'name',
    packageCompanySearchValue: '',
    dateRange: [],
})

const columns = computed(() => {
    const base = [
        { title: '任务号', key: 'taskNo', width: 180 },
        { title: '用户标识', key: 'userIdentity', width: 190 },
        { title: '套餐信息', key: 'packageInfo', width: 180 },
        { title: '订单号', key: 'orderId', width: 180 },
        { title: '可绑设备', key: 'packageDeviceNum', width: 100, align: 'center' },
        { title: '开通情况', key: 'counts', width: 190 },
    ]
    if (isPlatform.value) {
        base.push({ title: '操作企业', key: 'operateCompany', width: 180 })
        base.push({ title: '套餐企业', key: 'packageCompany', width: 180 })
    }
    base.push(
        { title: '创建人', key: 'creator', width: 140 },
        { title: '创建时间', key: 'createdAt', width: 170 },
        { title: '备注', key: 'remark', dataIndex: 'remark', width: 160, ellipsis: true },
        { title: '操作', key: 'action', width: 90, align: 'center', fixed: 'right' },
    )
    return base
})

const tablePagination = computed(() => ({
    current: currentPage.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

async function getList() {
    loading.value = true
    try {
        const res = await getMultiGiftTaskList({
            page: currentPage.value,
            pageSize: pageSize.value,
            userIdentity: filters.userIdentity || undefined,
            orderId: filters.orderId || undefined,
            packageName: filters.packageSearchType === 'name' ? (filters.packageSearchValue || undefined) : undefined,
            packageId: filters.packageSearchType === 'id' ? (filters.packageSearchValue || undefined) : undefined,
            packageCompanyName: filters.packageCompanySearchType === 'name' ? (filters.packageCompanySearchValue || undefined) : undefined,
            packageCompanyId: filters.packageCompanySearchType === 'id' ? (filters.packageCompanySearchValue || undefined) : undefined,
            startTime: filters.dateRange?.[0] ? dayjs(filters.dateRange[0]).unix() : undefined,
            endTime: filters.dateRange?.[1] ? dayjs(filters.dateRange[1]).endOf('day').unix() : undefined,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } catch {
        /* 拦截器已提示 */
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    currentPage.value = 1
    getList()
}

function handleReset() {
    filters.userIdentity = ''
    filters.orderId = ''
    filters.packageSearchType = 'name'
    filters.packageSearchValue = ''
    filters.packageCompanySearchType = 'name'
    filters.packageCompanySearchValue = ''
    filters.dateRange = []
    handleSearch()
}

function handlePageChange(pager) {
    currentPage.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

function handleCreate() {
    createVisible.value = true
}

function handleCreateSuccess() {
    currentPage.value = 1
    getList()
}

function handleDetail(record) {
    detailTaskId.value = record.id
    detailVisible.value = true
}

getList()
</script>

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

.count-lines .dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    margin-right: 6px;
    vertical-align: middle;
}
</style>
