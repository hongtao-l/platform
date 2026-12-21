<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, CopyOutlined, CloseOutlined, PlayCircleOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import { fmtUnix } from '@/utils/index.js'
import companySelect from '@/components/searchSelect/companySelect.vue'
import productSelect from '@/components/searchSelect/productSelect.vue'
import dialogCompanySelect from '@/components/select/companySelect.vue'
import dialogProductSelect from '@/components/select/productSelect.vue'
import { getServiceRegionList } from '@/api/dispatch/serviceRegion.js'
import {
    getProductDispatchList,
    createProductDispatch,
    getProductCurrentSubDomain,
} from '@/api/dispatch/product.js'

const { message } = App.useApp()
const { copy: clipboardCopy } = useClipboard()
function copy(text) {
    if (!text) return
    clipboardCopy(text)
    message.success('已复制')
}

const regionTagMap = { 1: 'blue', 2: 'red', 3: 'gold' }
function regionTagType(r) { return regionTagMap[r] || 'default' }

// status: 1-调度中, 2-调度失败, 3-调度成功
const statusLabelMap = { 1: '调度中', 2: '调度失败', 3: '调度成功' }
const statusClassMap = { 1: 'color-#e6a23c', 2: 'color-#f56c6c', 3: 'color-#67c23a' }
function statusLabel(s) { return statusLabelMap[s] || '-' }
function statusClass(s) { return statusClassMap[s] || '' }

// ── 搜索 ──
const queryForm = ref({ companyId: '', productId: '', status: undefined })
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

const statusOptions = [
    { label: '调度中', value: 1 },
    { label: '调度失败', value: 2 },
    { label: '调度成功', value: 3 },
]

function handleSearch() { page.value = 1; getList() }
function handleReset() {
    queryForm.value = { companyId: '', productId: '', status: undefined }
    page.value = 1
    getList()
}

async function getList() {
    loading.value = true
    try {
        const res = await getProductDispatchList({ page: page.value, pageSize: pageSize.value, ...queryForm.value })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally { loading.value = false }
}

// ── 发起调度弹窗 ──
const dialogVisible = ref(false)
const submitting = ref(false)
const dispatchFormRef = ref()
const dispatchForm = ref({ companyId: '', productId: '', targetCloudId: '' })
const dispatchRules = {
    companyId: [{ required: true, message: '请选择企业', trigger: 'change' }],
    productId: [{ required: true, message: '请选择产品', trigger: 'change' }],
    targetCloudId: [{ required: true, message: '请选择调度目标', trigger: 'change' }],
}

const selectedCompany = ref(null)
const selectedProduct = ref(null)
const currentSubDomain = ref(null)
const selectedCloudRegion = ref('')
const cloudOptions = ref([])
// 扁平化的 cloud 列表，用于根据 cloudId 查找完整信息
let flatCloudList = []

function showDispatchDialog() {
    dispatchForm.value = { companyId: '', productId: '', targetCloudId: '' }
    selectedCompany.value = null
    selectedProduct.value = null
    currentSubDomain.value = null
    selectedCloudRegion.value = ''
    dialogVisible.value = true
    loadCloudOptions()
}

async function loadCloudOptions() {
    const res = await getServiceRegionList()
    if (res.code === 0 && res.data) {
        const groups = Array.isArray(res.data) ? res.data : []
        flatCloudList = groups.flatMap(g => (g.list || []).map(i => ({ ...i, classify: g.classify })))
        cloudOptions.value = groups
            .filter(g => g.list?.length)
            .map(g => ({
                value: g.classify || '未分类',
                label: g.classify || '未分类',
                children: g.list.map(i => ({ value: i.cloudId, label: `${i.cloudName || i.cloudId} (${i.cloudId})` })),
            }))
    }
}

function handleDialogCompanyChange(enterprise) {
    selectedCompany.value = enterprise || null
    dispatchForm.value.productId = ''
    selectedProduct.value = null
    currentSubDomain.value = null
}

function handleDialogProductChange(productId, product) {
    selectedProduct.value = product || null
    if (productId && dispatchForm.value.companyId) {
        loadCurrentSubDomain(dispatchForm.value.companyId, productId)
    } else {
        currentSubDomain.value = null
    }
}

async function loadCurrentSubDomain(companyId, productId) {
    currentSubDomain.value = null
    const res = await getProductCurrentSubDomain({ companyId, productId })
    if (res.code === 0 && res.data) {
        currentSubDomain.value = res.data
    }
}

function onCloudChange() {
    const target = flatCloudList.find(c => c.cloudId === dispatchForm.value.targetCloudId)
    selectedCloudRegion.value = target?.region || ''
}

async function handleDispatch() {
    await dispatchFormRef.value.validate()
    const target = flatCloudList.find(c => c.cloudId === dispatchForm.value.targetCloudId)
    if (!target) {
        message.warning('未找到目标云信息')
        return
    }
    submitting.value = true
    try {
        const src = currentSubDomain.value
        const res = await createProductDispatch({
            companyId: dispatchForm.value.companyId,
            productId: dispatchForm.value.productId,
            sourceClassify: src.classify ?? '',
            sourceCloudId: src.cloudId ?? '',
            sourceCloudName: src.cloudName ?? '',
            sourceRegion: src.region ?? 0,
            targetClassify: target.classify ?? '',
            targetCloudId: target.cloudId ?? '',
            targetCloudName: target.cloudName ?? '',
            targetRegion: target.region ?? 0,
        })
        if (res.code === 0) {
            message.success('调度已发起')
            dialogVisible.value = false
            getList()
        }
    } finally { submitting.value = false }
}

getList()

const columns = [
    { title: '企业信息', key: 'company', width: 180 },
    { title: '调度产品', key: 'product', width: 160 },
    { title: '调度目标', key: 'target', width: 180 },
    { title: '调度后区域', key: 'targetRegion', width: 120 },
    { title: '状态', key: 'status', width: 100 },
    { title: '操作人', dataIndex: 'createdBy', key: 'createdBy', width: 100 },
    { title: '操作时间', key: 'createdAt', width: 160 },
]
</script>

<template>
    <hmContainer>
        <a-card>
            <a-form :model="queryForm" layout="inline" class="mb-16">
                <a-form-item>
                    <companySelect v-model="queryForm.companyId" />
                </a-form-item>
                <a-form-item>
                    <productSelect v-model="queryForm.productId" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="queryForm.status" placeholder="状态" allow-clear style="width: 120px"
                        :options="statusOptions" />
                </a-form-item>
                <a-form-item>
                    <a-button type="primary" @click="handleSearch">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button class="ml-8" @click="handleReset">
                        <template #icon><ReloadOutlined /></template>重置
                    </a-button>
                </a-form-item>
                <a-form-item class="ml-auto">
                    <a-button v-hasPermi="'dispatch:product:dispatch'" type="primary" @click="showDispatchDialog">
                        <template #icon><PlusOutlined /></template>发起产品调度
                    </a-button>
                </a-form-item>
            </a-form>

            <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" row-key="id"
                :scroll="{ x: 1000 }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'company'">
                        <div>{{ record.companyName }}</div>
                        <div class="text-12 color-#999">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'product'">
                        <div>{{ record.productName }}</div>
                        <div class="text-12 color-#999">{{ record.productId }}</div>
                    </template>
                    <template v-else-if="column.key === 'target'">
                        <div>{{ record.targetClassify }}</div>
                        <div>{{ record.targetCloudName }}</div>
                        <div class="text-12 color-#999">{{ record.targetCloudId }}</div>
                    </template>
                    <template v-else-if="column.key === 'targetRegion'">
                        <a-tag :color="'blue'">{{ record.targetRegion }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <span :class="statusClass(record.status)">● {{ statusLabel(record.status) }}</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">{{ fmtUnix(record.createdAt) }}</template>
                </template>
            </a-table>
        </a-card>

        <!-- 发起产品调度弹窗 -->
        <a-modal v-model:open="dialogVisible" title="发起产品调度" :width="600" :mask="{ closable: false }"
            destroy-on-hidden>
            <a-alert type="warning" :closable="false" show-icon class="mb-16">
                <template #description>
                    切换调度目标可能会导致短暂的服务中断，请在业务低峰期操作调度。
                </template>
            </a-alert>
            <a-form :model="dispatchForm" :rules="dispatchRules" ref="dispatchFormRef" layout="vertical">
                <a-form-item label="选择企业" name="companyId">
                    <dialogCompanySelect v-model="dispatchForm.companyId" @change="handleDialogCompanyChange"
                        style="width: 100%" />
                    <div v-if="selectedCompany" class="mt-8 text-13 color-#666">
                        企业ID: {{ selectedCompany.companyId }}
                        <CopyOutlined class="ml-4 cursor-pointer" @click="copy(selectedCompany.companyId)" />
                    </div>
                </a-form-item>

                <a-form-item label="选择调度产品" name="productId">
                    <dialogProductSelect v-model="dispatchForm.productId" :disabled="!dispatchForm.companyId"
                        :company-id="dispatchForm.companyId" @change="handleDialogProductChange" style="width: 100%" />
                    <div v-if="selectedProduct" class="mt-8 text-13 color-#666">
                        产品ID: {{ selectedProduct.productId }}
                        <CopyOutlined class="ml-4 cursor-pointer" @click="copy(selectedProduct.productId)" />
                    </div>
                </a-form-item>
                <div v-if="currentSubDomain" class="dispatch-info mb-16">
                    <span class="dispatch-info-label">调度前信息</span>
                    <div class="dispatch-info-content">
                        <span>{{ currentSubDomain.classify }}</span>
                        <span class="mx-4">—</span>
                        <span class="text-13 color-#999">{{ currentSubDomain.cloudName }}</span>
                        <span class="mx-4">—</span>
                        <span class="text-13 color-#999">{{ currentSubDomain.cloudId }}</span>
                        <a-tag v-if="currentSubDomain.region" :color="regionTagType(currentSubDomain.region)"
                            class="ml-8">
                            {{ currentSubDomain.region }}
                        </a-tag>
                    </div>
                </div>

                <a-form-item label="调度目标" name="targetCloudId">
                    <a-cascader v-model:value="dispatchForm.targetCloudId" :options="cloudOptions"
                        :field-names="{ label: 'label', value: 'value', children: 'children' }" :change-on-select="false"
                        placeholder="请选择分类 → Cloud" style="width: 100%" @change="onCloudChange" />
                    <template v-if="selectedCloudRegion">
                        <div class="text-12 color-#999 mt-4">所属区域：{{ selectedCloudRegion }}</div>
                        <a-alert type="warning" show-icon :closable="false">
                            <template #description>
                                切换调度目标可能会导致短暂的服务中断，请在业务低峰期操作调度。
                            </template>
                        </a-alert>
                    </template>
                </a-form-item>
            </a-form>

            <template #footer>
                <div class="flex justify-end gap-8">
                    <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" :loading="submitting" :disabled="!currentSubDomain"
                        @click="handleDispatch"><template #icon><PlayCircleOutlined /></template>立即执行</a-button>
                </div>
            </template>
        </a-modal>
    </hmContainer>
</template>

<style scoped>
.dispatch-info {
    background: #f5f7fa;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 12px 16px;
    display: flex;
    align-items: center;
    gap: 12px;
}

.dispatch-info-label {
    color: #909399;
    white-space: nowrap;
}

.dispatch-info-content {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
}
</style>
