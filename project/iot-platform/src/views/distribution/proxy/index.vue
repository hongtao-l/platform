<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'
import companyDoubleCascader from '@/components/searchSelect/companyDoubleCascader.vue'
import parentCompanySelect from './components/parentCompanySelect.vue'
import productSelect from './components/productSelect.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { getProxyDistributionList } from '@/api/distribution/proxy.js'
import { useAppStore } from '@/stores/app.js'
import DeviceDrawer from './components/DeviceDrawer.vue'
import ReDistributeDrawer from './components/ReDistributeDrawer.vue'
import { CopyOutlined, SearchOutlined, ReloadOutlined, SettingOutlined, ShareAltOutlined } from '@antdv-next/icons'
const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 平台企业作用域 ──
const scopeCompanyId = ref('')
watch(scopeCompanyId, () => {
    // 切企业后清空依赖企业范围的筛选，避免沿用上一家企业的条件
    queryForm.value = {
        batchNo: '',
        subBatchNo: '',
        license: '',
        parentCompanyId: '',
        subCompanyId: '',
        productId: '',
    }
    page.value = 1
    getList()
})

// ── 搜索 ──
const queryForm = ref({
    batchNo: '',
    subBatchNo: '',
    license: '',
    parentCompanyId: '',
    subCompanyId: '',
    productId: '',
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
        subBatchNo: '',
        license: '',
        parentCompanyId: '',
        subCompanyId: '',
        productId: '',
    }
    page.value = 1
    getList()
}

async function getList() {
    // 平台账号：代理分润必须按顶部所选企业查看；未选企业时展示空列表（不做全量查询）
    if (isPlatform.value && !scopeCompanyId.value) {
        tableData.value = []
        total.value = 0
        return
    }
    loading.value = true
    try {
        const params = { page: page.value, pageSize: pageSize.value }
        // 平台账号：按所选企业查询（等同于该企业的登录账号入参）
        if (isPlatform.value) params.companyId = scopeCompanyId.value
        if (queryForm.value.batchNo) params.batchNo = queryForm.value.batchNo
        if (queryForm.value.subBatchNo) params.subBatchNo = queryForm.value.subBatchNo
        if (queryForm.value.license) params.license = queryForm.value.license
        if (queryForm.value.parentCompanyId) params.parentCompanyId = queryForm.value.parentCompanyId
        if (queryForm.value.subCompanyId) params.subCompanyId = queryForm.value.subCompanyId
        if (queryForm.value.productId) params.productId = queryForm.value.productId
        const res = await getProxyDistributionList(params)
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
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

// ── 格式化时间戳（秒） ──
function formatTime(ts) {
    if (!ts) return '—'
    return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
}

// ── 分销设备数 Drawer ──
const deviceDrawerVisible = ref(false)
const deviceDrawerRow = ref(null)

function openDeviceDrawer(row) {
    deviceDrawerRow.value = row
    deviceDrawerVisible.value = true
}

// ── 再分销 Drawer ──
const reDistDrawerVisible = ref(false)
const reDistDrawerRow = ref(null)

function openReDistDrawer(row) {
    reDistDrawerRow.value = row
    reDistDrawerVisible.value = true
}

// 主表列定义
// 平台账号额外展示「代理企业」（接收方/该记录的归属企业），放在「分销上级」右侧
const columns = computed(() => {
    const list = [
        { title: '上级分销批次', key: 'distributionBatchNo', width: 170 },
        { title: '上级分销', key: 'parentCompany', width: 200 },
        { title: '产品信息', key: 'product', width: 160 },
        { title: '分销设备数', key: 'deviceCount', width: 110, align: 'center' },
        { title: '再分销总数', key: 'usedCount', width: 110, align: 'center' },
        { title: '分销时间', key: 'createdAt', width: 170, align: 'center' },
        { title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center' },
    ]
    if (isPlatform.value) {
        list.splice(2, 0, { title: '代理企业', key: 'agentCompany', width: 200 })
    }
    return list
})

// 展开行内子表列定义
const subColumns = [
    { title: '#', key: 'index', width: 50, align: 'center' },
    { title: '再分销批次', key: 'distributionBatchNo', width: 160 },
    { title: '分销下级', key: 'subCompany', width: 200 },
    { title: '再分销设备', key: 'deviceCount', width: 100, align: 'center' },
    { title: '再分销时间', key: 'createdAt', width: 170, align: 'center' },
]

getList()
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <!-- 说明提示 -->
            <a-alert type="info" show-icon :closable="false" class="mb-16"
                title="你的可将你经销的设备继续分配给你的下级进行销售，一台设备（License）只能分销给一个分销下级企业。" />

            <!-- 平台账号：企业作用域 -->
            <div v-if="isPlatform" class="mb-16">
                <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="proxy" type="distribution"
                    placeholder="请选择企业查看代理设备分销" />
            </div>

            <!-- 搜索表单（平台账号必须先选择企业，查询条件跟随所选企业） -->
            <a-form v-if="!isPlatform || scopeCompanyId" layout="inline" class="mb-16" @submit.prevent>
                <a-form-item>
                    <a-input v-model:value="queryForm.batchNo" placeholder="上级分销批次号" allow-clear
                        style="width: 140px" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="queryForm.subBatchNo" placeholder="再分销批次号" allow-clear
                        style="width: 140px" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="queryForm.license" placeholder="License" allow-clear style="width: 140px" />
                </a-form-item>
                <a-form-item>
                    <parentCompanySelect v-model="queryForm.parentCompanyId" :company-id="scopeCompanyId"
                        placeholder="请选择上级分销" type1-label="上级分销" type2-label="企业Id" />
                </a-form-item>
                <a-form-item>
                    <companyDoubleCascader v-model="queryForm.subCompanyId" :company-id="scopeCompanyId"
                        placeholder="请选择分销下级企业" type1-label="分销下级" type2-label="企业Id" />
                </a-form-item>
                <a-form-item>
                    <productSelect v-model="queryForm.productId" :company-id="scopeCompanyId" type1-label="产品名称"
                        type2-label="产品Id" />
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
            </a-form>

            <!-- 数据表格（带展开行） -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
                :scroll="{ x: 1300 }"
                :expandable="{ rowExpandable: record => record.subDistributions && record.subDistributions.length > 0 }"
                @change="handlePageChange"
                :pagination="tablePagination">
                <template #expandedRowRender="{ record }">
                    <div class="p-16">
                        <a-table v-if="record.subDistributions && record.subDistributions.length"
                            :data-source="record.subDistributions" :columns="subColumns" bordered size="small"
                            :pagination="false">
                            <template #bodyCell="{ column, record: subRecord, index }">
                                <!-- 序号 -->
                                <template v-if="column.key === 'index'">
                                    {{ index + 1 }}
                                </template>
                                <!-- 再分销批次 -->
                                <template v-else-if="column.key === 'distributionBatchNo'">
                                    <div class="flex items-center gap-4">
                                        <span>{{ subRecord.distributionBatchNo || '—' }}</span>
                                        <CopyOutlined v-if="subRecord.distributionBatchNo"
                                            class="cursor-pointer color-#409eff"
                                            @click="copyText(subRecord.distributionBatchNo)" />
                                    </div>
                                </template>
                                <!-- 分销下级 -->
                                <template v-else-if="column.key === 'subCompany'">
                                    <div class="font-600">{{ subRecord.subCompanyName || '—' }}</div>
                                    <div class="text-12 color-#999">{{ subRecord.subCompanyId || '' }}</div>
                                </template>
                                <!-- 再分销设备 -->
                                <template v-else-if="column.key === 'deviceCount'">
                                    <a class="color-primary cursor-pointer" @click="openDeviceDrawer(subRecord)">
                                        {{ subRecord.totalLicenseLimit != null ? `${subRecord.totalLicenseLimit} 台` : '—' }}
                                    </a>
                                </template>
                                <!-- 再分销时间 -->
                                <template v-else-if="column.key === 'createdAt'">
                                    {{ formatTime(subRecord.createdAt) }}
                                </template>
                            </template>
                        </a-table>
                        <a-empty v-else description="暂无再分销记录" :styles="{ image: { height: '60px' } }" />
                    </div>
                </template>
                <template #bodyCell="{ column, record }">
                    <!-- 上级分销批次 -->
                    <template v-if="column.key === 'distributionBatchNo'">
                        <div class="flex items-center gap-4">
                            <span>{{ record.distributionBatchNo || '—' }}</span>
                            <CopyOutlined v-if="record.distributionBatchNo" class="cursor-pointer color-#409eff"
                                @click="copyText(record.distributionBatchNo)" />
                        </div>
                    </template>

                    <!-- 上级分销 -->
                    <template v-else-if="column.key === 'parentCompany'">
                        <div class="font-600">{{ record.parentCompanyName || '—' }}</div>
                        <div class="text-12 color-#999">{{ record.parentCompanyId || '' }}</div>
                    </template>

                    <!-- 代理企业（平台账号：接收方/该记录归属企业） -->
                    <template v-else-if="column.key === 'agentCompany'">
                        <div class="font-600">{{ record.subCompanyName || '—' }}</div>
                        <div class="text-12 color-#999">{{ record.subCompanyId || '' }}</div>
                    </template>

                    <!-- 产品信息 -->
                    <template v-else-if="column.key === 'product'">
                        <div class="font-600">{{ record.productName || '—' }}</div>
                        <div class="text-12 color-#999">{{ record.productId || '' }}</div>
                    </template>

                    <!-- 分销设备数 -->
                    <template v-else-if="column.key === 'deviceCount'">
                        <a-button type="link" size="small" @click="openDeviceDrawer(record)">
                            <template #icon><SettingOutlined /></template>{{ record.totalLicenseLimit != null ? `${record.totalLicenseLimit} 台` : '—' }}
                        </a-button>
                    </template>

                    <!-- 再分销总数 -->
                    <template v-else-if="column.key === 'usedCount'">
                        <span class="font-600">
                            {{ record.usedLicenseCount != null ? `${record.usedLicenseCount} 台` : '—' }}
                        </span>
                    </template>

                    <!-- 分销时间 -->
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatTime(record.createdAt) }}
                    </template>

                    <!-- 操作 -->
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" @click="openReDistDrawer(record)"><template #icon><ShareAltOutlined /></template>再分销</a-button>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 分销设备数抽屉 -->
        <DeviceDrawer v-model="deviceDrawerVisible" :row="deviceDrawerRow" />

        <!-- 再分销抽屉 -->
        <ReDistributeDrawer v-model="reDistDrawerVisible" :row="reDistDrawerRow"
            :parent-company-id="isPlatform ? scopeCompanyId : ''" @success="getList" />
    </hmContainer>
</template>
