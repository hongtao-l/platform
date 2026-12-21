<template>
    <div>
        <!-- 搜索区域 -->
        <div class="search-bar">
            <div class="search-row">
                <div class="search-item">
                    <a-input v-model:value="searchForm.appName" placeholder="请输入应用名称" allow-clear
                        style="width: 200px;" />
                </div>
                <div class="search-item">
                    <a-input v-model:value="searchForm.appId" placeholder="请输入 AppID" allow-clear
                        style="width: 200px;" />
                </div>
                <div class="search-item">
                    <a-input v-model:value="searchForm.packageName" placeholder="请输入应用包名" allow-clear
                        style="width: 200px;" />
                </div>
                <div class="search-item">
                    <CompanySelect v-model="searchForm.companyId" />
                </div>
                <div class="search-item">
                    <a-select v-model:value="searchForm.platformType" placeholder="请选择系统平台" allow-clear
                        :options="platformTypeOptions" style="width: 200px;" />
                </div>
            </div>
            <div class="search-actions">
                <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查 询</a-button>
                <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重 置</a-button>
            </div>
        </div>

        <!-- 表格 -->
        <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" class="mt-12"
            :pagination="tablePagination" :scroll="{ x: 1200 }" row-key="id" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + record._index }}</template>
                <template v-else-if="column.key === 'appInfo'">
                    <div class="flex items-center gap-12">
                        <a-avatar :size="40" :src="record.logoUrl" shape="square">
                            <template #icon><PictureOutlined /></template>
                        </a-avatar>
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-4">
                                <span class="truncate">{{ record.appName || '—' }}</span>
                            </div>
                            <!-- 应用编码：灰色小字、单行省略，弱化展示 -->
                            <div class="text-gray-400 text-12 mt-2 truncate">code: <span style="font-family: monospace;">{{ record.appCode || '—' }}</span></div>
                        </div>
                    </div>
                </template>
                <template v-else-if="column.key === 'paymentMethod'">{{ getPaymentMethodText(record.paymentMethod) }}</template>
                <template v-else-if="column.key === 'platformType'">{{ getPlatformTypeText(record.platformType) }}</template>
                <template v-else-if="column.key === 'appId'">
                    <span style="font-family: monospace;">{{ record.appId || '—' }}</span>
                </template>
                <template v-else-if="column.key === 'packageName'">
                    <span v-if="record.packageName">{{ record.packageName }}</span>
                    <span v-else class="text-gray-400">待补充</span>
                </template>
                <template v-else-if="column.key === 'paymentAccounts'">
                    <template v-if="record.paymentAccounts?.length">
                        <a-tag v-for="acc in record.paymentAccounts" :key="acc.merchantNo"
                            class="mr-4 mb-4">
                            {{ getPaymentChannelText(acc.paymentChannel) }}
                        </a-tag>
                    </template>
                    <span v-else>—</span>
                </template>
                <template v-else-if="column.key === 'region'">{{ getRegionText(record.region) }}</template>
                <template v-else-if="column.key === 'companyInfo'">
                    <div>
                        <div>{{ record.companyName || '—' }}</div>
                        <div class="text-gray-400 text-12" v-if="record.companyId">ID: {{ record.companyId }}</div>
                    </div>
                </template>
                <template v-else-if="column.key === 'status'">
                    <span class="status-dot" :style="{ background: statusColorMap[record.status] || '#909399' }"></span>
                    {{ statusTextMap[record.status] || '未知' }}
                </template>
                <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" size="small" class="p-0" @click="handleAudit(record)"><template #icon><AuditOutlined /></template>审核</a-button>
                </template>
            </template>
        </a-table>

        <!-- 审核抽屉 -->
        <AuditDrawer v-model="auditVisible" :data="auditData" @success="getList()" />
    </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, PictureOutlined, AuditOutlined } from '@antdv-next/icons'
import { getSystemPlatformList } from '@/api/app/index'
import dayjs from 'dayjs'
import AuditDrawer from './auditDrawer.vue'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import { channelKV, platformTypeKV, Ragionkv } from '../merchant/enmu'

const props = defineProps({
    status: { type: Number, default: undefined },
})

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const searchForm = ref({
    appName: '',
    appId: '',
    packageName: '',
    companyId: '',
    platformType: undefined,
})

const platformTypeOptions = Object.keys(platformTypeKV).map((key) => ({
    label: platformTypeKV[key],
    value: Number(key),
}))

const statusTextMap = {
    1: '待提交',
    2: '审核中',
    3: '已生效',
    4: '已驳回',
}

const statusColorMap = {
    1: '#909399',
    2: '#e6a23c',
    3: '#67c23a',
    4: '#f56c6c',
}

const columns = [
    { key: 'index', title: '序号', width: 60, align: 'center' },
    { key: 'appInfo', title: '应用基本信息', width: 240 },
    { key: 'paymentMethod', title: '收款方式', dataIndex: 'paymentMethod', width: 120 },
    { key: 'platformType', title: '申请平台', width: 140 },
    { key: 'appId', title: 'AppID', dataIndex: 'appId', width: 220 },
    { key: 'packageName', title: '应用包名', dataIndex: 'packageName', width: 200 },
    { key: 'paymentAccounts', title: '收款通道', width: 200 },
    { key: 'region', title: '上架区域', width: 100 },
    { key: 'companyInfo', title: '所属企业', width: 180 },
    { key: 'status', title: '状态', width: 120 },
    { key: 'createdAt', title: '申请时间', dataIndex: 'createdAt', width: 180 },
    { key: 'action', title: '操作', width: 80, fixed: 'right' },
]

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}

const getPlatformTypeText = (type) => {
    return platformTypeKV[type] || '未知'
}

const getRegionText = (region) => {
    return Ragionkv[region] || '未知'
}

const getPaymentMethodText = (method) => {
    const map = { 1: '企业自收款', 2: '平台代收款' }
    return map[method] || '未知'
}

const getPaymentChannelText = (channel) => {
    return channelKV[channel] || '未知'
}

const formatTime = (time) => {
    return time ? dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss') : '—'
}

const buildParams = () => {
    const params = {
        page: page.value,
        pageSize: pageSize.value,
    }
    if (props.status) params.status = props.status

    // 输入框类条件：左右去空格后再下发（后端同样会 trim 一次）
    const { appName, appId, packageName, companyId, platformType } = searchForm.value
    const trimmedAppName = (appName || '').trim()
    const trimmedAppId = (appId || '').trim()
    const trimmedPackageName = (packageName || '').trim()
    if (trimmedAppName) params.appName = trimmedAppName
    if (trimmedAppId) params.appId = trimmedAppId
    if (trimmedPackageName) params.packageName = trimmedPackageName
    if (companyId) params.companyId = companyId
    if (platformType) params.platformType = platformType

    return params
}

const getList = async () => {
    loading.value = true
    try {
        const res = await getSystemPlatformList(buildParams())
        if (res?.code === 0) {
            tableData.value = (res.data?.list || []).map((item, index) => ({ ...item, _index: index + 1 }))
            total.value = res.data?.page?.totalCount || 0
        }
    } catch (error) {
        console.error('获取审核列表失败:', error)
    } finally {
        loading.value = false
    }
}

const handleSearch = () => {
    page.value = 1
    getList()
}

const handleReset = () => {
    searchForm.value = {
        appName: '',
        appId: '',
        packageName: '',
        companyId: '',
        platformType: undefined,
    }
    handleSearch()
}

// 审核
const auditVisible = ref(false)
const auditData = ref({})

const handleAudit = (row) => {
    auditData.value = row
    auditVisible.value = true
}

watch(() => props.status, () => {
    page.value = 1
    getList()
}, { immediate: true })
</script>

<style scoped>
.search-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 12px;
}

.search-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
}

.search-item {
    display: flex;
    align-items: center;
    gap: 4px;
}

.search-label {
    font-size: 14px;
    color: #606266;
    white-space: nowrap;
}

.search-actions {
    display: flex;
    gap: 8px;
}

.status-dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 6px;
}
</style>
