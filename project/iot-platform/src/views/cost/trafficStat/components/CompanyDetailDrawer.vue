<script setup>
import { DownloadOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import {
    exportTrafficStatProduct,
    getTrafficStatCompanySummary,
    getTrafficStatProductList,
} from '@/api/finance/trafficStat.js'
import { saveAs } from '@/utils/download.js'
import { chargeConfigText, fmtGB3, rangeText } from '../gbFormat.js'
import ProductExportModal from './ProductExportModal.vue'

const { message } = App.useApp()

const props = defineProps({
    companyId: { type: String, default: '' },
    // 一级列表的生效时间范围（继承给抽屉顶部汇总与产品汇总的默认查询条件，PRD RULE-006）
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
})

const open = defineModel('open', { default: false })

// Drawer.size 只支持 'default' | 'large' | number，按视口换算成像素（70%）
const viewportWidth = ref(window.innerWidth)
const drawerSize = computed(() => Math.round((viewportWidth.value * 70) / 100))

function onResize() {
    viewportWidth.value = window.innerWidth
}
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

const summaryLoading = ref(false)
const summary = ref(null)

const productLoading = ref(false)
const exportingAll = ref(false)
const productList = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 产品汇总查询条件：时间范围**默认继承**一级列表，重置也恢复到该继承值（不是清空）
const productQuery = ref({
    productName: '',
    productId: '',
    dateRange: [],
})

const exportOpen = ref(false)
const exportProduct = ref(null)

const summaryItems = computed(() => {
    const data = summary.value || {}
    return [
        { key: 'companyName', label: '企业名称', content: data.companyName || '—' },
        { key: 'companyId', label: '企业ID', content: data.companyId || '—' },
        { key: 'chargeConfig', label: '扣费商务' },
        { key: 'range', label: '时间范围', content: rangeText(data.startDate, data.endDate) },
        { key: 'domesticTraffic', label: '中国大陆(CN) 流量消耗(G)', content: fmtGB3(data.domesticTraffic) },
        { key: 'overseaTraffic', label: '海外(EN) 消耗流量(G)', content: fmtGB3(data.overseaTraffic) },
    ]
})

const productColumns = [
    { title: '产品信息', key: 'product', width: 260 },
    { title: '国内流量(G)', key: 'domestic', width: 160 },
    { title: '海外流量(G)', key: 'oversea', width: 160 },
    { title: '操作', key: 'action', width: 100, fixed: 'right' },
]

const productScrollX = computed(() => productColumns.reduce((sum, col) => sum + (col.width || 0), 0))

const productPagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: t => `共 ${t} 条`,
    pageSizeOptions: ['20', '50', '100'],
}))

function inheritedRange() {
    return [props.startDate || '', props.endDate || '']
}

function buildProductParams() {
    const [startDate, endDate] = productQuery.value.dateRange || []
    return {
        productId: (productQuery.value.productId || '').trim() || undefined,
        productName: (productQuery.value.productName || '').trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
    }
}

async function loadSummary() {
    if (!props.companyId) return
    summaryLoading.value = true
    try {
        const res = await getTrafficStatCompanySummary({
            companyId: props.companyId,
            startDate: props.startDate || undefined,
            endDate: props.endDate || undefined,
        })
        if (res.code === 0) summary.value = res.data?.summary || null
    } finally {
        summaryLoading.value = false
    }
}

async function getProductList() {
    if (!props.companyId) return
    productLoading.value = true
    try {
        const res = await getTrafficStatProductList({
            companyId: props.companyId,
            ...buildProductParams(),
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code === 0) {
            productList.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        productLoading.value = false
    }
}

// 打开时初始化：统一在 watch(open) 内做，勿改用抽屉/弹窗的打开事件回调（见前端组件规范）
watch(open, val => {
    if (val) onOpen()
})

function onOpen() {
    summary.value = null
    productList.value = []
    total.value = 0
    page.value = 1
    productQuery.value = {
        productName: '',
        productId: '',
        dateRange: inheritedRange(),
    }
    loadSummary()
    getProductList()
}

function handleProductTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getProductList()
}

function handleProductSearch() {
    page.value = 1
    getProductList()
}

// 重置：产品名称/ID 清空，时间范围**恢复为继承一级列表的值**（不是清空为全部时间）
function handleProductReset() {
    productQuery.value = {
        productName: '',
        productId: '',
        dateRange: inheritedRange(),
    }
    handleProductSearch()
}

async function handleExportAll() {
    if (!props.companyId) return
    exportingAll.value = true
    try {
        const result = await exportTrafficStatProduct({
            companyId: props.companyId,
            ...buildProductParams(),
        })
        if (result instanceof Blob) {
            saveAs(result, `设备流量统计_产品流量_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
            message.success('导出成功')
        }
    } finally {
        exportingAll.value = false
    }
}

function openExportModal(record) {
    exportProduct.value = record
    exportOpen.value = true
}
</script>

<template>
    <a-drawer v-model:open="open" title="流量明细" :size="drawerSize" :mask="{ closable: false }" destroy-on-hidden>
        <!-- 顶部：企业信息 + 国内外汇总（时间继承一级列表筛选） -->
        <a-spin :spinning="summaryLoading">
            <a-descriptions :items="summaryItems" :column="2" bordered size="small">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'chargeConfig'">
                        <a-tag :color="summary?.chargeConfig ? 'green' : 'default'">
                            {{ chargeConfigText(summary?.chargeConfig) }}
                        </a-tag>
                    </template>
                    <template v-else>{{ item.content }}</template>
                </template>
            </a-descriptions>
        </a-spin>

        <!-- 产品汇总 -->
        <div class="section-title">产品汇总</div>

        <a-form layout="inline" class="mb-16">
            <a-form-item>
                <a-input v-model:value="productQuery.productName" placeholder="请输入产品名称" allow-clear
                    style="width: 200px" @press-enter="handleProductSearch" />
            </a-form-item>
            <a-form-item>
                <a-input v-model:value="productQuery.productId" placeholder="请输入产品ID" allow-clear
                    style="width: 200px" @press-enter="handleProductSearch" />
            </a-form-item>
            <a-form-item>
                <a-range-picker v-model:value="productQuery.dateRange" value-format="YYYY-MM-DD" format="YYYY-MM-DD"
                    :placeholder="['开始日期', '结束日期']" />
            </a-form-item>
            <a-form-item>
                <a-button type="primary" @click="handleProductSearch">
                    <template #icon>
                        <SearchOutlined />
                    </template>查询
                </a-button>
                <a-button class="ml-8" @click="handleProductReset">
                    <template #icon>
                        <ReloadOutlined />
                    </template>重置
                </a-button>
                <a-button class="ml-8" :loading="exportingAll" @click="handleExportAll">
                    <template #icon>
                        <DownloadOutlined />
                    </template>导出
                </a-button>
            </a-form-item>
        </a-form>

        <a-table :data-source="productList" :columns="productColumns" :loading="productLoading" bordered
            row-key="productId" :scroll="{ x: productScrollX }" :pagination="productPagination"
            @change="handleProductTableChange">
            <template #bodyCell="{ column, record }">
                <!-- 产品信息：名称（主）+ 产品ID（次）两行 -->
                <template v-if="column.key === 'product'">
                    <div>{{ record.productName || '—' }}</div>
                    <div v-if="record.productId" class="product-id">{{ record.productId }}</div>
                </template>
                <template v-else-if="column.key === 'domestic'">{{ fmtGB3(record.domesticTraffic) }}</template>
                <template v-else-if="column.key === 'oversea'">{{ fmtGB3(record.overseaTraffic) }}</template>
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" size="small" class="p-0" @click="openExportModal(record)">导出</a-button>
                </template>
            </template>
            <template #emptyText>
                <a-empty description="暂无产品流量数据" />
            </template>
        </a-table>

        <!-- 单产品导出：选择导出范围（全部 / 按月选择） -->
        <ProductExportModal v-model:open="exportOpen" :company-id="companyId"
            :product-id="exportProduct?.productId || ''" :product-name="exportProduct?.productName || ''" />
    </a-drawer>
</template>

<style scoped>
.section-title {
    margin: 20px 0 16px;
    padding-left: 8px;
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    border-left: 3px solid #1677ff;
}

/* 产品信息列第二行：产品ID，小号灰字 */
.product-id {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}
</style>
