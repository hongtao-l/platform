<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'
import companyDoubleCascader from '@/components/searchSelect/companyDoubleCascader.vue'
import productSelect from '@/components/searchSelect/productSelect.vue'
import productionOrder from '@/components/searchSelect/productionOrder.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { getMyDistributionList } from '@/api/distribution/my.js'
import { useAppStore } from '@/stores/app.js'
import DetailDrawer from './components/DetailDrawer.vue'
import CreateDrawer from './components/CreateDrawer.vue'
import { CopyOutlined, SearchOutlined, ReloadOutlined, PlusOutlined, EyeOutlined } from '@antdv-next/icons'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 平台企业作用域 ──
const scopeCompanyId = ref('')
// 企业下拉数据（含企业名称），用于「发起分销」展示设备企业
const companyStatsList = ref([])
const selectedCompany = computed(
    () => companyStatsList.value.find(item => item.companyId === scopeCompanyId.value) || null
)
watch(scopeCompanyId, () => {
    // 切企业后清空上一家企业的筛选条件，避免残留条件导致空列表
    queryForm.value = {
        batchNo: '',
        license: '',
        subCompanyId: '',
        productId: '',
        produceOrderId: '',
    }
    page.value = 1
    getList()
})

// ── 搜索 ──
const queryForm = ref({
    batchNo: '',
    license: '',
    subCompanyId: '',
    productId: '',
    produceOrderId: '',
})

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (t) => `共 ${t} 条`,
}))

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    queryForm.value = {
        batchNo: '',
        license: '',
        subCompanyId: '',
        productId: '',
        produceOrderId: '',
    }
    page.value = 1
    getList()
}

async function getList() {
    // 平台账号：我的设备分销必须按顶部所选企业查看；未选企业时展示空列表（不做全量查询）
    if (isPlatform.value && !scopeCompanyId.value) {
        tableData.value = []
        total.value = 0
        return
    }
    loading.value = true
    try {
        const params = { page: page.value, pageSize: pageSize.value }
        // 平台账号：按所选企业（分销发起方）查询，等同于该企业账号入参
        if (isPlatform.value) params.parentCompanyId = scopeCompanyId.value
        if (queryForm.value.batchNo) params.batchNo = queryForm.value.batchNo
        if (queryForm.value.license) params.license = queryForm.value.license
        if (queryForm.value.subCompanyId) params.subCompanyId = queryForm.value.subCompanyId
        if (queryForm.value.productId) params.productId = queryForm.value.productId
        if (queryForm.value.produceOrderId) params.produceOrderId = queryForm.value.produceOrderId
        const res = await getMyDistributionList(params)
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

// 分页变化回调（script 中定义，避免模板内联赋值解包后的值不生效）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

// ── 复制 ──
const { copy: clipboardCopy } = useClipboard()
function copyText(text) {
    clipboardCopy(text).then(() => {
        message.success('已复制')
    })
}

// ── 分销方式：1-导入, 2-按生产订单 ──
const distributionTypeMap = { 1: '导入分销', 2: '按生产分销' }

// ── 格式化时间戳（秒） ──
function formatTime(ts) {
    if (!ts) return '—'
    return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
}

// ── 发起分销 ──
const createDrawerVisible = ref(false)

function handleCreate() {
    createDrawerVisible.value = true
}

// ── 查看明细 ──
const detailDrawerVisible = ref(false)
const detailDrawerRow = ref(null)

function handleDetail(row) {
    detailDrawerRow.value = row
    detailDrawerVisible.value = true
}

// 表格列
// 平台账号额外展示「分销上级」（分销发起方），便于区分不选企业时的记录归属
const columns = computed(() => {
    const list = [
        {
            title: '分销批次', key: 'distributionBatchNo', width: 180,
        },
        {
            title: '分销方式', key: 'distributionType', width: 180,
        },
        {
            title: '产品信息', key: 'product', width: 160,
        },
        {
            title: '分销下级', key: 'subCompany', width: 200,
        },
        {
            title: '设备数量', key: 'deviceCount', width: 100, align: 'center',
        },
        {
            title: '分销时间', key: 'createdAt', width: 170, align: 'center',
        },
        {
            title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center',
        },
    ]
    if (isPlatform.value) {
        list.splice(3, 0, { title: '分销上级', key: 'parentCompany', width: 200 })
    }
    return list
})

getList()
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <!-- 说明提示 -->
            <a-alert type="info" show-icon :closable="false" class="mb-16"
                title="将您的设备分配给合作伙伴进行销售。一台设备（License）只能分销给一个分销下级。" />

            <!-- 平台账号：企业作用域 -->
            <div v-if="isPlatform" class="mb-16">
                <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="my" type="distribution"
                    placeholder="请选择企业查看设备分销" @loaded="companyStatsList = $event" />
            </div>

            <!-- 搜索表单（平台账号必须先选择企业，查询条件跟随所选企业） -->
            <a-form layout="inline" class="mb-16" @submit.prevent>
                <template v-if="!isPlatform || scopeCompanyId">
                    <a-form-item>
                        <a-input v-model:value="queryForm.batchNo" placeholder="分销批次号" allow-clear style="width: 140px" />
                    </a-form-item>
                    <a-form-item>
                        <a-input v-model:value="queryForm.license" placeholder="License" allow-clear style="width: 140px" />
                    </a-form-item>
                    <a-form-item>
                        <companyDoubleCascader v-model="queryForm.subCompanyId" :company-id="scopeCompanyId"
                            placeholder="请选择分销下级" type1-label="分销下级" type2-label="企业Id" />
                    </a-form-item>
                    <a-form-item>
                        <productSelect v-model="queryForm.productId" :company-id="scopeCompanyId" type1-label="产品名称"
                            type2-label="产品Id" />
                    </a-form-item>
                    <a-form-item>
                        <productionOrder v-model="queryForm.produceOrderId" :product-id="queryForm.productId"
                            :company-id="scopeCompanyId" :disabled="!queryForm.productId" />
                    </a-form-item>
                    <a-form-item>
                        <a-space size="small">
                            <a-button type="primary" @click="handleSearch">
                                <template #icon><SearchOutlined /></template>查询
                            </a-button>
                            <a-button @click="handleReset">
                                <template #icon><ReloadOutlined /></template>重置
                            </a-button>
                        </a-space>
                    </a-form-item>
                </template>
                <a-form-item class="ml-auto">
                    <a-button v-hasPermi="'distribution:my:add'" type="primary" :disabled="isPlatform && !scopeCompanyId" @click="handleCreate">
                        <template #icon><PlusOutlined /></template>发起分销
                    </a-button>
                </a-form-item>
            </a-form>

            <!-- 数据表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
                :scroll="{ x: 1400 }" @change="handlePageChange"
                :pagination="tablePagination">
                <template #bodyCell="{ column, record }">
                    <!-- 分销批次 -->
                    <template v-if="column.key === 'distributionBatchNo'">
                        <div class="flex items-center gap-4">
                            <span>{{ record.distributionBatchNo || '—' }}</span>
                            <CopyOutlined v-if="record.distributionBatchNo" class="cursor-pointer color-#409eff"
                                @click="copyText(record.distributionBatchNo)" />
                        </div>
                    </template>

                    <!-- 分销方式 -->
                    <template v-else-if="column.key === 'distributionType'">
                        <div>
                            <a-tag :color="record.distributionType === 1 ? 'warning' : 'blue'">
                                {{ distributionTypeMap[record.distributionType] || '—' }}
                            </a-tag>
                        </div>
                        <template v-if="record.distributionType === 2">
                            <div v-if="record.produceOrderName" class="text-12 color-#999 mt-4">
                                {{ record.produceOrderName }}
                            </div>
                            <div v-if="record.produceOrderId" class="text-12 color-#999">
                                {{ record.produceOrderId }}
                            </div>
                        </template>
                    </template>

                    <!-- 产品信息 -->
                    <template v-else-if="column.key === 'product'">
                        <div class="font-600">{{ record.productName || '—' }}</div>
                        <div class="text-12 color-#999">{{ record.productId || '' }}</div>
                    </template>

                    <!-- 分销上级（平台账号：分销发起方） -->
                    <template v-else-if="column.key === 'parentCompany'">
                        <div class="font-600">{{ record.parentCompanyName || '—' }}</div>
                        <div class="text-12 color-#999">{{ record.parentCompanyId || '' }}</div>
                    </template>

                    <!-- 分销下级 -->
                    <template v-else-if="column.key === 'subCompany'">
                        <div class="font-600">{{ record.subCompanyName || '—' }}</div>
                        <div class="text-12 color-#999">
                            <span v-if="record.subCompanyId">ID: {{ record.subCompanyId }}</span>
                        </div>
                    </template>

                    <!-- 设备数量 -->
                    <template v-else-if="column.key === 'deviceCount'">
                        <span class="font-600">
                            {{ record.totalLicenseLimit != null ? `${record.totalLicenseLimit} 台` : '—' }}
                        </span>
                    </template>

                    <!-- 分销时间 -->
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatTime(record.createdAt) }}
                    </template>

                    <!-- 操作 -->
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" @click="handleDetail(record)">
                            <template #icon><EyeOutlined /></template>明细
                        </a-button>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 分销明细抽屉 -->
        <DetailDrawer v-model="detailDrawerVisible" :row="detailDrawerRow" />

        <!-- 发起分销抽屉 -->
        <CreateDrawer v-model="createDrawerVisible" :parent-company-id="isPlatform ? scopeCompanyId : ''"
            :parent-company-name="isPlatform ? (selectedCompany?.companyName || '') : ''" @success="getList" />
    </hmContainer>
</template>
