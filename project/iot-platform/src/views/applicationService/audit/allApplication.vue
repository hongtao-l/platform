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
            </div>
            <div class="search-row">
                <div class="search-item">
                    <a-select v-model:value="searchForm.platformType" placeholder="请选择系统平台" allow-clear
                        :options="platformTypeOptions" style="width: 200px;" />
                </div>
                <div class="search-item">
                    <a-select v-model:value="searchForm.status" placeholder="请选择状态" allow-clear :options="statusOptions"
                        style="width: 200px;" />
                </div>
            </div>
            <div class="search-actions">
                <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查 询</a-button>
                <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重 置</a-button>
            </div>
        </div>

        <!-- 应用级表格 -->
        <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" class="mt-12" row-key="id"
            v-model:expandedRowKeys="expandedRows" :pagination="tablePagination" :scroll="{ x: 1100 }"
            @change="handleTableChange">
            <template #expandedRowRender="{ record }">
                <SubPlatformTable :appCode="record.appCode" :appName="record.appName" :queryParams="subQueryParams" />
            </template>
            <template #bodyCell="{ column, record }">
                <!-- 应用基本信息 -->
                <template v-if="column.key === 'appInfo'">
                    <div class="flex items-center gap-12">
                        <a-avatar :size="40" :src="record.logoUrl" shape="square">
                            <template #icon><PictureOutlined /></template>
                        </a-avatar>
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-4">
                                <span class="truncate">{{ record.appName }}</span>
                                <EditOutlined class="cursor-pointer color-#409eff flex-shrink-0" @click="openEditApp(record)" />
                            </div>
                            <!-- 应用编码：灰色小字、单行省略，弱化展示 -->
                            <div class="text-gray-400 text-12 mt-2 truncate">code: <span style="font-family: monospace;">{{ record.appCode || '—' }}</span></div>
                        </div>
                    </div>
                </template>
                <!-- 收款方式 -->
                <template v-else-if="column.key === 'paymentMethod'">
                    {{ getPaymentMethodText(record.paymentMethod) }}
                </template>
                <!-- 所属企业 -->
                <template v-else-if="column.key === 'companyInfo'">
                    <div>
                        <div>{{ record.companyName || '—' }}</div>
                        <div class="text-gray-400 text-12" v-if="record.companyId">ID: {{ record.companyId }}</div>
                    </div>
                </template>
                <!-- 覆盖平台 -->
                <template v-else-if="column.key === 'platform'">
                    <span class="text-primary">{{ record.totalPlatform || 0 }}个端</span>
                    <span class="ml-8 text-success">已生效{{ record.validPlatform || 0 }}个</span>
                </template>
                <!-- 运营标签 -->
                <template v-else-if="column.key === 'operationTags'">
                    <template v-if="record.operationTags && record.operationTags.length">
                        <a-tag
                            v-for="(tag, idx) in record.operationTags"
                            :key="tag.platformType ?? idx"
                            :color="tag.operationMode === 2 ? 'blue' : tag.operationMode === 1 ? 'default' : ''"
                            class="mr-4"
                        >
                            {{ platformTypeKV[tag.platformType] || '未知' }} · {{ tag.operationMode === 2 ? '平台代运营' : tag.operationMode === 1 ? '企业自运营' : '未设置' }}
                        </a-tag>
                    </template>
                    <span v-else class="text-gray-400">—</span>
                </template>
                <!-- 操作 -->
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" size="small" class="p-0" @click="openDownload(record)"><template #icon><DownloadOutlined /></template>下载配置</a-button>
                </template>
            </template>
        </a-table>

        <DownloadPage v-model="downloadVisible" :appName="downloadAppName" :appCode="downloadAppCode" @save="getList" />
        <AddApplication v-model="editDialogVisible" :editData="editAppData" @success="getList" />
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, PictureOutlined, DownloadOutlined, EditOutlined } from '@antdv-next/icons'
import { getAppPageList } from '@/api/app/index.js'
import SubPlatformTable from './components/SubPlatformTable.vue'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import DownloadPage from '../components/downloadPage.vue'
import AddApplication from '../components/addApplication.vue'
import { platformTypeKV } from '../merchant/enmu.js'

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 透传给子组件的平台级查询条件
const subQueryParams = ref({})

const searchForm = ref({
    appName: '',
    packageName: '',
    companyId: undefined,
    appId: '',
    platformType: undefined,
    status: undefined,
})

const platformTypeOptions = Object.keys(platformTypeKV).map((key) => ({
    label: platformTypeKV[key],
    value: Number(key),
}))

const statusOptions = [
    { label: '待提交', value: 1 },
    { label: '审核中', value: 2 },
    { label: '已生效', value: 3 },
    { label: '已驳回', value: 4 },
]

const columns = [
    { key: 'appInfo', title: '应用基本信息', width: 240 },
    { key: 'paymentMethod', title: '收款方式', dataIndex: 'paymentMethod', width: 120 },
    { key: 'companyInfo', title: '所属企业', width: 180 },
    { key: 'platform', title: '覆盖平台', width: 200, align: 'center' },
    { key: 'operationTags', title: '运营标签', width: 180, align: 'center' },
    { key: 'action', title: '操作', width: 120, fixed: 'right' },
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

const getPaymentMethodText = (method) => {
    const map = { 1: '企业自收款', 2: '平台代收款' }
    return map[method] || '未知'
}

const buildParams = () => {
    const params = { page: page.value, pageSize: pageSize.value }
    // 输入框类条件：左右去空格后再下发（后端同样会 trim 一次）
    const { appName, packageName, companyId, appId, platformType, status } = searchForm.value
    const trimmedAppName = (appName || '').trim()
    const trimmedPackageName = (packageName || '').trim()
    const trimmedAppId = (appId || '').trim()
    if (trimmedAppName) params.appName = trimmedAppName
    if (trimmedPackageName) params.packageName = trimmedPackageName
    params.companyId = companyId
    if (trimmedAppId) params.appId = trimmedAppId
    if (platformType) params.platformType = platformType
    if (status) params.status = status
    return params
}

const getList = async () => {
    loading.value = true
    try {
        const res = await getAppPageList(buildParams())
        if (res?.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } catch (error) {
        console.error('获取应用列表失败:', error)
    } finally {
        loading.value = false
    }
}

const handleSearch = () => {
    page.value = 1
    // 同步平台级条件给子组件
    const { appId, packageName, platformType, status } = searchForm.value
    const trimmedAppId = (appId || '').trim()
    const trimmedPackageName = (packageName || '').trim()
    subQueryParams.value = {
        ...(trimmedAppId ? { appId: trimmedAppId } : {}),
        ...(trimmedPackageName ? { packageName: trimmedPackageName } : {}),
        ...(platformType != null ? { platformType } : {}),
        ...(status != null ? { status } : {}),
    }
    getList()
}

const handleReset = () => {
    searchForm.value = {
        appName: '',
        packageName: '',
        companyId: '',
        appId: '',
        platformType: undefined,
        status: undefined,
    }
    subQueryParams.value = {}
    handleSearch()
}

getList()

// 下载配置
const downloadVisible = ref(false)
const downloadAppName = ref('')
const downloadAppCode = ref('')

// 编辑应用
const editDialogVisible = ref(false)
const editAppData = ref(null)

const expandedRows = ref([])

function openEditApp(row) {
    editAppData.value = row
    editDialogVisible.value = true
}

function openDownload(row) {
    downloadAppName.value = row.appName
    downloadAppCode.value = row.appCode
    downloadVisible.value = true
}
</script>

<style scoped>
.search-bar {
    display: flex;
    flex-direction: column;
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
    align-self: flex-end;
}
.text-primary {
    color: #409eff;
}
.text-success {
    color: #67c23a;
}
</style>
