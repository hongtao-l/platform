<script setup>
import PackageDrawer from './components/PackageDrawer.vue'
import RegionalPriceTemplateManageModal from './components/RegionalPriceTemplateManageModal.vue'
import ReleaseAppSelect from './components/releaseAppSelect.vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, SettingOutlined, DownloadOutlined } from '@antdv-next/icons'
import { getPackageList, deletePackage, updatePackageStatus, getRegionalPriceTemplateList, exportPackageList } from '@/api/packages/package.js'
import { saveAs } from '@/utils/download.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const exporting = ref(false)

function parseOps(val) {
    if (!val) return []
    if (Array.isArray(val)) return val
    try { return JSON.parse(val) || [] } catch { return [] }
}

// 搜索表单
const searchName = ref('')
const searchPackageId = ref('')
const searchApplicationDirection = ref('')
const searchReleaseArea = ref('')
const searchReleaseOpsPosition = ref('')
const searchLaunchAppId = ref('')

// 表格
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 创建/编辑套餐抽屉
const drawerVisible = ref(false)
const drawerEditData = ref(null)

// 区域定价模板库（页面级共享状态，统一传给抽屉与管理弹窗）
const regionalTemplateList = ref([])
const templateManageVisible = ref(false)

async function loadRegionalTemplates() {
    try {
        const res = await getRegionalPriceTemplateList()
        if (res.code === 0) regionalTemplateList.value = res.data?.list || []
    } catch { /* ignore */ }
}

function openTemplateManage() {
    templateManageVisible.value = true
}

// 查询
function handleSearch() {
    currentPage.value = 1
    getList()
}

// 重置
function handleReset() {
    searchName.value = ''
    searchPackageId.value = ''
    searchApplicationDirection.value = ''
    searchReleaseArea.value = ''
    searchReleaseOpsPosition.value = ''
    searchLaunchAppId.value = ''
    handleSearch()
}

// 获取列表
async function getList() {
    loading.value = true
    try {
        const res = await getPackageList({
            page: currentPage.value,
            pageSize: pageSize.value,
            name: searchName.value || undefined,
            packageId: searchPackageId.value || undefined,
            applicationDirection: searchApplicationDirection.value || undefined,
            releaseArea: searchReleaseArea.value || undefined,
            releaseOpsPosition: searchReleaseOpsPosition.value || undefined,
            appCode: searchLaunchAppId.value || undefined,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

// 导出（按当前筛选条件导出全量，不受分页影响）
async function handleExport() {
    exporting.value = true
    try {
        const result = await exportPackageList({
            name: searchName.value || undefined,
            packageId: searchPackageId.value || undefined,
            applicationDirection: searchApplicationDirection.value || undefined,
            releaseArea: searchReleaseArea.value || undefined,
            releaseOpsPosition: searchReleaseOpsPosition.value || undefined,
            appCode: searchLaunchAppId.value || undefined,
        })
        if (result instanceof Blob) {
            const today = new Date().toISOString().slice(0, 10)
            saveAs(result, `套餐列表-${today}.csv`)
        }
    } catch { /* ignore */ } finally {
        exporting.value = false
    }
}

function handleCreatePackage() {
    drawerEditData.value = null
    drawerVisible.value = true
}function handleEditPackage(row) {
    drawerEditData.value = { packageId: row.packageId }
    drawerVisible.value = true
}

function handleDrawerSuccess() {
    getList()
}

function handleToggleStatus(row) {
    const newStatus = row.status === 1 ? 2 : 1
    const label = newStatus === 1 ? '上架' : '下架'
    modal.confirm({
        title: '提示',
        content: `确定${label}该套餐？`,
        okText: '确定',
        cancelText: '取消',
        onOk: async () => {
            const res = await updatePackageStatus({ ...row, status: newStatus })
            if (res.code === 0) {
                message.success(`${label}成功`)
                getList()
            }
        },
    })
}

function handleDelete(row) {
    modal.confirm({
        title: '提示',
        content: '确定删除该套餐？删除后不可恢复。',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deletePackage(row.packageId)
            if (res.code === 0) {
                message.success('删除成功')
                getList()
            }
        },
    })
}

getList()
loadRegionalTemplates()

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

// 分 → 元（空值返回 '-'）
function fmtYuan(v) {
    return (v === undefined || v === null) ? '-' : (v / 100).toFixed(2)
}

// 区域定价（海外）：单套配置是否有内容（与后端「零值落 NULL」口径一致）
function hasRegionalPricing(cfg) {
    return !!cfg && (Number(cfg.defaultPriceUsd) > 0 || (cfg.overrides || []).length > 0)
}

// 区域定价摘要：默认价 + 覆盖国数量
function regionalSummary(cfg) {
    if (!hasRegionalPricing(cfg)) return ''
    const overrideCount = (cfg.overrides || []).length
    return `${Number(cfg.defaultPriceUsd) > 0 ? `$${fmtYuan(cfg.defaultPriceUsd)}` : '无默认价'} · ${overrideCount} 国`
}

const columns = [
    { title: '套餐信息', key: 'package', width: 220 },
    { title: '应用方向', key: 'applicationDirection', width: 90, align: 'center' },
    { title: '投放区域', key: 'releaseArea', width: 140 },
    { title: '投放应用', key: 'releaseApp', dataIndex: 'releaseAppList', width: 220 },
    { title: '投放运营位', key: 'releaseOpsPosition', width: 140, align: 'center' },
    { title: '订阅类型', key: 'subscriptionType', width: 140, align: 'center' },
    { title: '套餐底价', key: 'platformCost', width: 120 },
    { title: '售价（国内）', key: 'salePrice', width: 200 },
    { title: '区域定价（海外）', key: 'regionalPrice', width: 220 },
    { title: '创建时间', key: 'createdAt', width: 170 },
    { title: '操作', key: 'action', width: 160, align: 'center', fixed: 'right' },
]
</script>

<template>
    <hmContainer>
        <a-card :styles="{ body: { padding: '20px' } }">
            <!-- 搜索区 -->
            <a-form layout="inline" class="mb-16 search-form">
                <a-form-item>
                    <a-input v-model:value="searchName" placeholder="搜索套餐名称" allow-clear style="width: 160px" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="searchPackageId" placeholder="搜索套餐ID" allow-clear style="width: 160px" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchApplicationDirection" placeholder="请选择应用方向" allow-clear style="width: 120px"
                        :options="[{ label: '设备', value: 1 }, { label: '用户', value: 2 }]" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchReleaseArea" placeholder="请选择投放区域" allow-clear style="width: 120px"
                        :options="[{ label: '国内', value: 1 }, { label: '海外', value: 2 }]" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchReleaseOpsPosition" placeholder="请选择投放运营位" allow-clear style="width: 120px"
                        :options="[{ label: '商城位', value: '商城位' }, { label: '推荐位', value: '推荐位' }]" />
                </a-form-item>
                <a-form-item>
                    <ReleaseAppSelect v-model="searchLaunchAppId" placeholder="请选择投放应用" style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-button type="primary" @click="handleSearch" class="mr-8">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon><ReloadOutlined /></template>重置
                    </a-button>
                </a-form-item>
            </a-form>

            <!-- 操作按钮 -->
            <div class="mb-16">
                <a-button v-hasPermi="'package:config:add'" type="primary" @click="handleCreatePackage" class="mr-8">
                    <template #icon><PlusOutlined /></template>创建套餐
                </a-button>
                <a-button @click="openTemplateManage">
                    <template #icon><SettingOutlined /></template>区域定价模板管理
                </a-button>
                <a-button v-hasPermi="'package:config:export'" class="ml-8" :loading="exporting" @click="handleExport">
                    <template #icon><DownloadOutlined /></template>导出
                </a-button>
            </div>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered
                style="width: 100%" row-key="packageId" :scroll="{ x: 1820 }" :pagination="tablePagination"
                @change="handlePageChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'package'">
                        <div class="font-500">{{ record.name }}</div>
                        <div class="flex flex-wrap items-center gap-4 mt-4">
                            <span class="text-gray-400 text-12">{{ record.packageId }}</span>
                            <a-tag v-for="label in (record.packageLabel || [])" :key="label">
                                {{ label }}
                            </a-tag>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'applicationDirection'">
                        {{ record.applicationDirection === 1 ? '设备' : '用户' }}
                    </template>
                    <template v-else-if="column.key === 'releaseArea'">
                        <template v-if="parseOps(record.releaseArea).length">
                            <a-tag v-for="item in parseOps(record.releaseArea)" :key="item"
                                class="mr-4 mb-2">
                                {{ { '1': '国内', '2': '海外' }[String(item)] || item }}
                            </a-tag>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'releaseApp'">
                        <a-tooltip v-if="(record.releaseAppList || []).length">
                            <template #title>
                                {{ (record.releaseAppList || []).map(a => `${a.appName}(${a.appCount})`).join('、') }}
                            </template>
                            <span class="release-app-text">
                                {{ (record.releaseAppList || []).map(a => `${a.appName}(${a.appCount})`).join('、') }}
                            </span>
                        </a-tooltip>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'releaseOpsPosition'">
                        <template v-if="parseOps(record.releaseOpsPosition).length">
                            <a-tag v-for="item in parseOps(record.releaseOpsPosition)" :key="item"
                                color="warning" class="mr-4 mb-2">
                                {{ item }}
                            </a-tag>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'subscriptionType'">
                        <a-tag v-if="record.isFree === 1" color="success" class="mr-4">免费套餐</a-tag>
                        <template v-else>
                            <a-tag v-if="record.isSubscription === 1" color="blue" class="mr-4">订阅制</a-tag>
                            <a-tag v-if="record.isNoSubscription === 1" color="warning">非订阅</a-tag>
                            <span v-if="record.isSubscription !== 1 && record.isNoSubscription !== 1">-</span>
                        </template>
                    </template>
                    <template v-else-if="column.key === 'platformCost'">
                        <div v-if="record.platformCostCny != null">¥ {{ (record.platformCostCny / 100).toFixed(2) }}</div>
                        <div v-if="record.platformCostUsd != null" class="text-gray-400">$ {{ (record.platformCostUsd /
                            100).toFixed(2) }}</div>
                        <span v-if="record.platformCostCny == null && record.platformCostUsd == null">-</span>
                    </template>
                    <template v-else-if="column.key === 'salePrice'">
                        <div v-if="record.isFree === 1" class="text-12 text-gray-400">免费</div>
                        <template v-else>
                            <div v-if="record.isSubscription === 1" class="mb-4">
                                <div class="text-12 text-gray-400 mb-2">订阅制</div>
                                <div v-if="record.salePriceCny != null"><span class="text-red-500">¥ {{
                                    fmtYuan(record.salePriceCny) }}</span></div>
                            </div>
                            <div v-if="record.isNoSubscription === 1">
                                <div class="text-12 text-gray-400 mb-2">非订阅</div>
                                <div v-if="record.noSubscriptionPriceCny != null"><span class="text-red-500">¥ {{
                                    fmtYuan(record.noSubscriptionPriceCny) }}</span></div>
                            </div>
                            <span v-if="record.isSubscription !== 1 && record.isNoSubscription !== 1">-</span>
                        </template>
                    </template>
                    <template v-else-if="column.key === 'regionalPrice'">
                        <div v-if="record.isSubscription === 1" class="mb-4">
                            <div class="text-12 text-gray-400 mb-2">订阅制</div>
                            <a-tooltip v-if="hasRegionalPricing(record.regionalPricingSub)">
                                <span>{{ regionalSummary(record.regionalPricingSub) }}</span>
                                <template #title>
                                    <div v-for="o in (record.regionalPricingSub.overrides || [])" :key="o.countryCode">
                                        {{ o.countryCode }} · ${{ fmtYuan(o.priceUsd) }}
                                    </div>
                                </template>
                            </a-tooltip>
                            <span v-else class="text-gray-400">未配置</span>
                        </div>
                        <div v-if="record.isNoSubscription === 1">
                            <div class="text-12 text-gray-400 mb-2">非订阅</div>
                            <a-tooltip v-if="hasRegionalPricing(record.regionalPricingNonSub)">
                                <span>{{ regionalSummary(record.regionalPricingNonSub) }}</span>
                                <template #title>
                                    <div v-for="o in (record.regionalPricingNonSub.overrides || [])" :key="o.countryCode">
                                        {{ o.countryCode }} · ${{ fmtYuan(o.priceUsd) }}
                                    </div>
                                </template>
                            </a-tooltip>
                            <span v-else class="text-gray-400">未配置</span>
                        </div>
                        <span v-if="record.isSubscription !== 1 && record.isNoSubscription !== 1">-</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ record.createdAt ? new Date(record.createdAt * 1000).toLocaleString() : '-' }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="8">
                            <a-button v-hasPermi="'package:config:edit'" type="link" size="small" class="p-0" @click="handleEditPackage(record)">
                                <template #icon><EditOutlined /></template>编辑
                            </a-button>
                            <a-button v-hasPermi="'package:config:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)">
                                <template #icon><DeleteOutlined /></template>删除
                            </a-button>
                        </a-space>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无套餐，点击上方创建套餐" />
                </template>
            </a-table>
        </a-card>

        <!-- 创建/编辑套餐抽屉 -->
        <PackageDrawer v-model:show="drawerVisible" :edit-data="drawerEditData"
            :regional-templates="regionalTemplateList" :reload-regional-templates="loadRegionalTemplates"
            @success="handleDrawerSuccess" @manage-templates="openTemplateManage" />

        <!-- 区域定价模板管理弹窗（与抽屉共用同一份模板库） -->
        <RegionalPriceTemplateManageModal v-model:show="templateManageVisible"
            :templates="regionalTemplateList" @changed="loadRegionalTemplates" />
    </hmContainer>
</template>

<style scoped>
.search-form {
    display: flex;
    flex-wrap: wrap;
    row-gap: 8px;
}
.search-form :deep(.ant-form-item) {
    margin-bottom: 0;
}
.release-app-text {
    display: inline-block;
    max-width: 210px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
}
</style>
