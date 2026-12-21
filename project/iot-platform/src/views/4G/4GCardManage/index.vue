<template>
    <hm-container>
        <a-card variant="borderless" class="mb-24">
            <!-- 搜索区域 -->
            <a-form :model="searchForm" layout="inline" @submit.prevent>
                <a-form-item>
                    <a-input v-model:value="searchForm.iccid" placeholder="请输入ICCID" allow-clear style="width: 280px"
                        @press-enter="handleSearch" />
                </a-form-item>

                <a-form-item>
                    <a-select v-model:value="searchForm.merchantGroupId" placeholder="请选择卡商" allow-clear show-search
                        style="width: 280px" :options="merchantOptions" :option-filter-prop="['label', 'value']">
                        <template #optionRender="{ option }">
                            <span>{{ option.data?.label ?? option.label }}</span>
                            <a-tag v-if="(option.data?.poolNames || []).length" color="blue" class="ml-8">{{
                                formatPoolNames(option.data.poolNames) }}</a-tag>
                        </template>
                        <template #labelRender="{ value: val }">
                            <template v-if="val">
                                <span>{{ selectedMerchantGroup?.label }}</span>
                                <a-tag v-if="selectedMerchantGroup?.poolNames?.length" color="blue" class="ml-8">{{
                                    formatPoolNames(selectedMerchantGroup.poolNames) }}</a-tag>
                            </template>
                        </template>
                    </a-select>
                </a-form-item>

                <a-form-item>
                    <a-select v-model:value="searchForm.status" placeholder="请选择状态" allow-clear style="width: 120px"
                        :options="statusOptions" />
                </a-form-item>

                <a-form-item v-if="appStore.isPlatform">
                    <company-search-select v-model="searchForm.sourceCompanyId" :options="companyOptions" />
                </a-form-item>

                <a-form-item>
                    <a-space size="small">
                        <a-button type="primary" @click="handleSearch"><template #icon>
                                <SearchOutlined />
                            </template>查询</a-button>
                        <a-button @click="handleReset"><template #icon>
                                <ReloadOutlined />
                            </template>重置</a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>

        <a-card variant="borderless">
            <!-- 操作按钮区域 -->
            <div class="mb-16">
                <a-button v-hasPermi="'4g:cardConfig:import'" type="primary" @click="handleImport"><template #icon>
                        <UploadOutlined />
                    </template>导入4G卡</a-button>
                <a-button type="primary" class="ml-8" @click="handleViewAllocation"><template #icon>
                        <HistoryOutlined />
                    </template>查看调拨记录</a-button>
            </div>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" bordered row-key="id" :pagination="tablePagination"
                @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        <span>{{ (page - 1) * pageSize + index + 1 }}</span>
                    </template>
                    <template v-else-if="column.key === 'merchantName'">
                        <div>{{ record.merchantName || '-' }}</div>
                        <div v-if="record.poolId > 0" class="mt-4">
                            <a-tag color="blue">{{ formatPoolTag(record.poolName) }}</a-tag>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        {{ getStatusText(record.status) }}
                    </template>
                    <template v-else-if="column.key === 'initialQuota'">
                        {{ formatInitialQuota(record) }}
                    </template>
                    <template v-else-if="column.key === 'activationTime'">
                        {{ formatterTime(record.activationTime) }}
                    </template>
                    <template v-else-if="column.key === 'remainingData'">
                        {{ formatRemainingData(record) }}
                    </template>
                    <template v-else-if="column.key === 'sourceCompany'">
                        <div>{{ record.sourceCompanyName || '-' }}</div>
                        <div v-if="record.sourceCompanyId && record.sourceCompanyId !== '0'"
                            class="text-gray-400 text-12">{{ record.sourceCompanyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'importTime'">
                        {{ formatterTime(record.importTime) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <template v-if="record.poolId > 0">
                            <a-button type="link" size="small" class="p-0" @click="openUsage(record)">用量查询</a-button>
                            <a-button type="link" size="small" class="ml-8 p-0" :loading="refreshingId === record.id"
                                :disabled="refreshingId !== null" @click="handleRefresh(record)">刷新数据</a-button>
                        </template>
                        <span v-else>-</span>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 导入4G卡抽屉 -->
        <Import4G v-model:visible="showImportDrawer" @success="handleImportSuccess" />
        <!-- 用量查询抽屉 -->
        <UsageDrawer v-model:open="showUsageDrawer" :record="usageRecord" />
    </hm-container>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, UploadOutlined, HistoryOutlined } from '@antdv-next/icons'
import Import4G from './Import4G.vue'
import UsageDrawer from './UsageDrawer.vue'
import CompanySearchSelect from '@/components/searchSelect/companySelect.vue'
import { useRouter } from 'vue-router'
import { get4GCardList, getFlowMerchantGroupBox, refreshFlowCard } from '@/api/4G/index.js'
import { formatPoolTag, formatPoolNames } from './usageTypeOptions.js'
import { formatRemainingData } from './remainingDisplay.js'
import { getAllCompanies } from '@/api/company.js'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()

const appStore = useAppStore()

const searchForm = reactive({
    iccid: '',
    merchantGroupId: '',
    status: '',
    sourceCompanyId: '',
})

const allCompanyList = ref([])

const statusOptions = [
    { label: '待激活', value: 0 },
    { label: '已激活', value: 1 },
    { label: '已停机', value: 2 },
    { label: '已销户', value: 3 },
]

const companyOptions = computed(() => allCompanyList.value.map(item => ({
    value: item.companyId,
    label: item.companyName,
})))

// 加载所有企业列表
const loadAllCompanies = async () => {
    try {
        const res = await getAllCompanies()
        if (res.code === 0 && res.data?.list) {
            allCompanyList.value = res.data.list
        }
    } catch (error) {
        console.error('获取企业列表失败:', error)
    }
}

const merchantOptions = ref([])
const selectedMerchantGroup = computed(() =>
    merchantOptions.value.find(item => item.value === searchForm.merchantGroupId)
)

const showImportDrawer = ref(false)

const showUsageDrawer = ref(false)
const usageRecord = ref(null)

// 正在刷新的卡ID，避免同/多行重复点击
const refreshingId = ref(null)

const tableData = ref([])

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
    { title: 'ICCID', key: 'iccid', dataIndex: 'iccid', width: 200 },
    { title: '卡商', key: 'merchantName', dataIndex: 'merchantName', width: 120 },
    { title: '状态', key: 'status', dataIndex: 'status', width: 100, align: 'center' },
    { title: '初始流量额度', key: 'initialQuota', width: 160, align: 'center' },
    { title: '激活时间', key: 'activationTime', dataIndex: 'activationTime', width: 180, align: 'center' },
    { title: '剩余流量', key: 'remainingData', dataIndex: 'remainingData', width: 120, align: 'center' },
    ...(appStore.isPlatform ? [{ title: '来源企业', key: 'sourceCompany', width: 180, align: 'center' }] : []),
    { title: '导入时间', key: 'importTime', dataIndex: 'importTime', width: 180, align: 'center' },
    { title: '操作', key: 'action', width: 170, align: 'center' },
]

// 获取列表数据
const getList = async () => {
    try {
        const res = await get4GCardList({
            iccid: searchForm.iccid,
            merchantGroupId: searchForm.merchantGroupId,
            status: searchForm.status,
            sourceCompanyId: searchForm.sourceCompanyId,
            page: page.value,
            pageSize: pageSize.value
        })

        if (res.code === 0) {
            tableData.value = res.data.list
            total.value = res.data.page.totalCount
        }
    } catch (error) {
        console.error('获取列表失败:', error)
        message.error('获取列表失败')
    }
}

// 查询
const handleSearch = () => {
    page.value = 1
    getList()
}

// 重置
const handleReset = () => {
    searchForm.iccid = ''
    searchForm.merchantGroupId = ''
    searchForm.status = ''
    searchForm.sourceCompanyId = ''
    page.value = 1
    getList()
}
const getStatusText = (status) => {
    const kv = {
        0: "待激活",
        1: "已激活",
        2: "已停机",
        3: "已销户",
    }
    return kv[status] || '-'
}

// 初始流量额度展示：无限流量 / X G（每月）/ X G（一次定义）
const formatInitialQuota = (record) => {
    if (record.initialQuotaType === 1) return '无限流量'
    if (record.initialQuotaType !== 2) return '-'
    const gb = Number((Number(record.initialQuotaMb || 0) / 1024).toFixed(2))
    const cycle = record.quotaCycle === 2 ? '一次定义' : '每月'
    return `${gb}G（${cycle}）`
}

const formatterTime = (e) => {
    const time = dayjs(e * 1000).format('YYYY-MM-DD HH:mm:ss')
    return e ? time : '-'
}
// 导入4G卡
const handleImport = () => {
    showImportDrawer.value = true
}

// 导入成功回调
const handleImportSuccess = () => {
    getList()
}

// 用量查询
const openUsage = (record) => {
    usageRecord.value = record
    showUsageDrawer.value = true
}

// 刷新数据：触发 FlowCardMerchant 重新识别与用量刷新，结果经 HTTP 同步返回并落库；
// 单卡刷新直接用返回数据更新当前行，避免再拉一次整页列表拖慢响应
const handleRefresh = async (record) => {
    if (refreshingId.value !== null) return
    refreshingId.value = record.id
    try {
        const res = await refreshFlowCard(record.id)
        if (res.code === 0) {
            message.success(res.data?.message || '刷新成功')
            const updated = res.data || {}
            const row = tableData.value.find(item => item.id === record.id)
            if (row) {
                if (updated.status !== undefined) row.status = updated.status
                if (updated.remainingData !== undefined) row.remainingData = updated.remainingData
                if (updated.unlimited !== undefined) row.unlimited = updated.unlimited
                if (updated.totalData !== undefined) row.totalData = updated.totalData
            }
        }
    } catch (e) {
        // 错误提示统一由 request 拦截器处理
        console.error('刷新数据失败', e)
    } finally {
        refreshingId.value = null
    }
}
const router = useRouter();
// 查看调拨记录
const handleViewAllocation = () => {
    router.push({
        path: "/4g/allocation/history"
    })

}

// 加载卡商分组选项
const loadMerchantOptions = async () => {
    try {
        const res = await getFlowMerchantGroupBox()
        if (res.code === 0) {
            merchantOptions.value = (res.data.list || []).map(item => ({
                label: item.name,
                value: item.id,
                poolNames: item.poolNames || [],
            }))
        }
    } catch (e) {
        console.error('加载卡商分组选项失败', e)
    }
}

// 初始化
loadMerchantOptions()
if (appStore.isPlatform) loadAllCompanies()
getList()
</script>
