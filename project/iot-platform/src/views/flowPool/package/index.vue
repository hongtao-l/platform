<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import {
    DeleteOutlined,
    EyeOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
    VerticalAlignBottomOutlined,
    VerticalAlignTopOutlined,
} from '@antdv-next/icons'
import TipContent from '@/components/TipContent/index.vue'
import { useAppStore } from '@/stores/app.js'
import {
    deletePackage,
    getPackageCompanies,
    getPackageList,
    updatePackageStatus,
} from '@/api/flowPool/package.js'
import {
    PACKAGE_STATUS,
    PACKAGE_STATUS_OPTIONS,
    formatMoney,
    formatTime,
} from '../constants.js'
import CategoryPanel from './components/CategoryPanel.vue'
import PackageFormDrawer from './components/PackageFormDrawer.vue'

const { message, modal } = App.useApp()
const appStore = useAppStore()

const isPlatform = computed(() => appStore.isPlatform)
const panelCompanyId = computed(() => (isPlatform.value ? selectedCompany.value : appStore.companyId))

const loading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const companies = ref([])
const selectedCompany = ref('0')
const categoryId = ref(undefined)

const formDrawerVisible = ref(false)
const formPackageId = ref(undefined)
const formCompanyId = ref('0')
const formCategoryId = ref(undefined)

const query = ref({
    packageName: '',
    status: undefined,
})

const companyOptions = computed(() =>
    companies.value.map((item) => ({
        label: item.isPlatform ? item.companyName : `${item.companyName}（${item.companyId}）`,
        value: item.companyId,
    })),
)

const columns = computed(() => {
    const cols = [
        { title: '套餐信息', key: 'package', width: 210 },
        { title: '分类', dataIndex: 'categoryName', key: 'categoryName', width: 120 },
        { title: '卡商', dataIndex: 'merchantName', key: 'merchantName', width: 140 },
        { title: '流量额度', key: 'quota', width: 140 },
        { title: '人民币售价', key: 'priceCny', width: 110 },
        { title: '美元售价', key: 'priceUsd', width: 110 },
        { title: '所属企业', key: 'company', width: 180 },
        { title: '投放 App', key: 'appNames', width: 180 },
        { title: '支付方式', key: 'paymentMethods', width: 150 },
        { title: '状态', key: 'status', width: 90, align: 'center' },
        { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
        { title: '操作', key: 'action', width: 200, fixed: 'right', align: 'center' },
    ]
    return cols
})

const scrollX = computed(() => columns.value.reduce((sum, col) => sum + (col.width || 0), 0))

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
    onChange: (cur, size) => {
        page.value = cur
        pageSize.value = size
        getList()
    },
}))

function buildParams() {
    return {
        companyId: isPlatform.value ? selectedCompany.value : undefined,
        packageName: query.value.packageName || undefined,
        categoryId: categoryId.value === undefined ? undefined : categoryId.value,
        status: query.value.status ?? undefined,
        page: page.value,
        pageSize: pageSize.value,
    }
}

async function getList() {
    loading.value = true
    try {
        const res = await getPackageList(buildParams())
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

async function loadCompanies() {
    if (!isPlatform.value) return
    const res = await getPackageCompanies()
    if (res.code === 0) {
        companies.value = res.data?.list || []
        if (companies.value.length && !companies.value.some((item) => item.companyId === selectedCompany.value)) {
            selectedCompany.value = companies.value[0].companyId
        }
    }
}

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    query.value = { packageName: '', status: undefined }
    categoryId.value = undefined
    handleSearch()
}

function handleCategoryChange(value) {
    categoryId.value = value
    handleSearch()
}

function handleCompanyChange() {
    categoryId.value = undefined
    page.value = 1
    getList()
}

function goCreate() {
    formPackageId.value = undefined
    formCompanyId.value = panelCompanyId.value
    formCategoryId.value = categoryId.value !== undefined && Number(categoryId.value) > 0
        ? Number(categoryId.value)
        : undefined
    formDrawerVisible.value = true
}

async function handleFormSuccess() {
    await loadCompanies()
    getList()
}

function goDetail(record) {
    formPackageId.value = Number(record.id)
    formCompanyId.value = record.companyId || '0'
    formCategoryId.value = undefined
    formDrawerVisible.value = true
}

function handleToggleStatus(record) {
    const nextStatus = Number(record.status) === 1 ? 2 : 1
    modal.confirm({
        title: nextStatus === 1 ? '上架套餐' : '下架套餐',
        content: `确定${nextStatus === 1 ? '上架' : '下架'}套餐「${record.packageName}」吗？`,
        okText: '确定',
        cancelText: '取消',
        onOk: async () => {
            const res = await updatePackageStatus({ id: record.id, status: nextStatus })
            if (res.code === 0) {
                message.success(nextStatus === 1 ? '上架成功' : '下架成功')
                await getList()
            }
        },
    })
}

function handleDelete(record) {
    modal.confirm({
        title: '删除套餐',
        content: `确定删除套餐「${record.packageName}」吗？`,
        okText: '删除',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: async () => {
            const res = await deletePackage(record.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (list.value.length === 1 && page.value > 1) page.value -= 1
                await getList()
            }
        },
    })
}

function formatQuota(record) {
    if (Number(record.packageType) === 2) return '无限（有效期内）'
    return `${record.quotaGb ?? 0} G`
}

function formatList(values) {
    return Array.isArray(values) && values.length ? values.join('、') : '-'
}

onMounted(async () => {
    await loadCompanies()
    if (isPlatform.value) selectedCompany.value = '0'
    getList()
})
</script>

<template>
    <hmContainer>
        <TipContent>
            <span>仅支持流量池卡商创建套餐！</span>
        </TipContent>

        <a-card variant="borderless" :styles="{ body: { padding: 0, display: 'flex', height: '100%' } }">
            <div class="package-layout">
                <div class="left-panel">
                    <div v-if="isPlatform" class="company-switch">
                        <a-select v-model:value="selectedCompany" :options="companyOptions" show-search
                            option-filter-prop="label" style="width: 100%" @change="handleCompanyChange" />
                    </div>
                    <CategoryPanel v-model="categoryId" :company-id="panelCompanyId" @change="handleCategoryChange" />
                </div>

                <div class="right-panel">
                    <a-form layout="inline" class="filter-bar">
                        <a-form-item>
                            <a-input v-model:value="query.packageName" placeholder="请输入套餐名称" allow-clear
                                style="width: 200px" @press-enter="handleSearch" />
                        </a-form-item>
                        <a-form-item>
                            <a-select v-model:value="query.status" :options="PACKAGE_STATUS_OPTIONS" placeholder="请选择状态"
                                allow-clear style="width: 130px" />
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
                    <div class="toolbar">
                        <a-button v-hasPermi="'traffic:package:add'" type="primary" @click="goCreate">
                            <template #icon><PlusOutlined /></template>创建套餐
                        </a-button>
                    </div>

                    <a-table :data-source="list" :columns="columns" :loading="loading" bordered row-key="id"
                        :scroll="{ x: scrollX }" :pagination="tablePagination">
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'package'">
                                <div>{{ record.packageName || '-' }}</div>
                                <div class="sub-text">{{ record.packageId || record.id }}</div>
                            </template>
                            <template v-else-if="column.key === 'categoryName'">
                                {{ record.categoryName || '未分类' }}
                            </template>
                            <template v-else-if="column.key === 'merchantName'">
                                <div>{{ record.merchantName || '-' }}</div>
                                <div v-if="record.poolName" class="sub-text pool-name">流量池：{{ record.poolName }}</div>
                            </template>
                            <template v-else-if="column.key === 'quota'">
                                {{ formatQuota(record) }}
                            </template>
                            <template v-else-if="column.key === 'priceCny'">
                                ¥{{ formatMoney(record.priceCny) }}
                            </template>
                            <template v-else-if="column.key === 'priceUsd'">
                                ${{ formatMoney(record.priceUsd) }}
                            </template>
                            <template v-else-if="column.key === 'company'">
                                <div>{{ record.companyName || '-' }}</div>
                                <div v-if="record.companyId" class="sub-text">{{ record.companyId }}</div>
                            </template>
                            <template v-else-if="column.key === 'appNames'">
                                {{ formatList(record.appNames) }}
                            </template>
                            <template v-else-if="column.key === 'paymentMethods'">
                                {{ formatList(record.paymentMethods) }}
                            </template>
                            <template v-else-if="column.key === 'status'">
                                <a-tag :color="(PACKAGE_STATUS[record.status] || {}).color || 'default'">
                                    {{ (PACKAGE_STATUS[record.status] || {}).label || '-' }}
                                </a-tag>
                            </template>
                            <template v-else-if="column.key === 'createdAt'">
                                {{ formatTime(record.createdAt) }}
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-button type="link" size="small" class="p-0" @click="goDetail(record)">
                                    <template #icon><EyeOutlined /></template>详情
                                </a-button>
                                <a-button v-hasPermi="'traffic:package:status'" v-if="Number(record.status) === 1" color="orange" variant="link" size="small"
                                    class="p-0 ml-8 action-toggle" @click="handleToggleStatus(record)">
                                    <template #icon><VerticalAlignBottomOutlined /></template>下架
                                </a-button>
                                <a-button v-hasPermi="'traffic:package:status'" v-else color="green" variant="link" size="small" class="p-0 ml-8 action-toggle"
                                    @click="handleToggleStatus(record)">
                                    <template #icon><VerticalAlignTopOutlined /></template>上架
                                </a-button>
                                <a-button v-hasPermi="'traffic:package:delete'" v-if="Number(record.status) === 2" type="link" size="small" class="p-0 ml-8"
                                    danger @click="handleDelete(record)">
                                    <template #icon><DeleteOutlined /></template>删除
                                </a-button>
                            </template>
                        </template>
                        <template #emptyText>
                            <a-empty description="暂无流量套餐" />
                        </template>
                    </a-table>
                </div>
            </div>
        </a-card>

        <PackageFormDrawer v-model:show="formDrawerVisible" :package-id="formPackageId"
            :company-id="formCompanyId" :default-category-id="formCategoryId" @success="handleFormSuccess" />
    </hmContainer>
</template>

<style scoped>
.package-layout {
    display: flex;
    width: 100%;
    min-height: 600px;
}

.left-panel {
    display: flex;
    flex-direction: column;
    width: 220px;
    min-width: 220px;
    border-right: 1px solid #e5e6eb;
}

.company-switch {
    padding: 12px;
    border-bottom: 1px solid #f0f0f0;
}

.right-panel {
    flex: 1;
    min-width: 0;
    padding: 16px;
}

.filter-bar {
    margin-bottom: 12px;
}

.toolbar {
    margin-bottom: 12px;
}

.sub-text {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}

.pool-name {
    color: #1677ff;
}

.ml-8 {
    margin-left: 8px;
}

.action-toggle {
    font-weight: 500;
}
</style>
