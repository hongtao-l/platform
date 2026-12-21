<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, CopyOutlined, DownloadOutlined, ProfileOutlined, CloseOutlined, PlayCircleOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import { fmtUnix } from '@/utils/index.js'
import companySelect from '@/components/searchSelect/companySelect.vue'
import dialogCompanySelect from '@/components/select/companySelect.vue'
import UploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import { getServiceRegionList } from '@/api/dispatch/serviceRegion.js'
import {
    getDeviceDispatchList,
    createDeviceDispatch,
    getDeviceDispatchDetail,
    getLicenseDispatchInfo,
} from '@/api/dispatch/device.js'

const { message } = App.useApp()
const { copy: clipboardCopy } = useClipboard()
function copy(text) {
    if (!text) return
    clipboardCopy(text)
    message.success('已复制')
}
// 任务状态: 1-执行中, 2-已完成, 3-部分完成, 4-失败
const statusLabelMap = { 1: '执行中', 2: '已完成', 3: '部分完成', 4: '失败' }
const statusClassMap = { 1: 'color-#e6a23c', 2: 'color-#67c23a', 3: 'color-#409eff', 4: 'color-#f56c6c' }
function statusLabel(s) { return statusLabelMap[s] || '-' }
function statusClass(s) { return statusClassMap[s] || '' }

// 设备调度状态: 1-调度中, 2-调度失败, 3-调度成功
const dispatchStatusLabel = { 1: '调度中', 2: '调度失败', 3: '调度成功' }
const dispatchStatusClass = { 1: 'color-#e6a23c', 2: 'color-#f56c6c', 3: 'color-#67c23a' }


const deviceStatusLabel = { 1: '已激活', 2: '未激活', }
const deviceStatusClass = { 1: 'primary', 2: 'info', }

// ── 搜索 ──
const queryForm = ref({ companyId: '', status: undefined, license: '' })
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
    { label: '执行中', value: 1 },
    { label: '已完成', value: 2 },
    { label: '部分完成', value: 3 },
    { label: '失败', value: 4 },
]

function handleSearch() { page.value = 1; getList() }
function handleReset() {
    queryForm.value = { companyId: '', status: undefined, license: '' }
    page.value = 1
    getList()
}

async function getList() {
    loading.value = true
    try {
        const res = await getDeviceDispatchList({ page: page.value, pageSize: pageSize.value, ...queryForm.value })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally { loading.value = false }
}

// ── 明细 Drawer ──
const detailVisible = ref(false)
const detailRow = ref(null)
const detailInfoLoading = ref(false)
const detailDevices = ref([])
const detailLoading = ref(false)
const detailPage = ref(1)
const detailPageSize = ref(10)
const detailTotal = ref(0)

// Drawer 明细表内置分页
const detailPagination = computed(() => ({
    current: detailPage.value,
    pageSize: detailPageSize.value,
    total: detailTotal.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleDetailPageChange(pager) {
    detailPage.value = pager.current
    detailPageSize.value = pager.pageSize
    fetchDetail()
}

async function showDetail(row) {
    detailRow.value = null
    detailDevices.value = []
    detailPage.value = 1
    detailVisible.value = true
    detailInfoLoading.value = true
    try {
        const res = await getLicenseDispatchInfo(row.id)
        if (res.code === 0 && res.data) {
            detailRow.value = res.data
        }
    } finally { detailInfoLoading.value = false }
    fetchDetail(row.id)
}

async function fetchDetail(id) {
    const dispatchId = id || detailRow.value?.id
    if (!dispatchId) return
    detailLoading.value = true
    try {
        const res = await getDeviceDispatchDetail({
            dispatchId,
            page: detailPage.value,
            pageSize: detailPageSize.value,
        })
        if (res.code === 0) {
            detailDevices.value = res.data?.list || []
            detailTotal.value = res.data?.page?.totalCount || 0
        }
    } finally { detailLoading.value = false }
}

// ── 发起调度 Dialog ──
const createVisible = ref(false)
const createSubmitting = ref(false)
const createFormRef = ref()
const createForm = ref({ companyId: '', inputMode: 'input', licenseText: '', fileUrl: '', targetCloudId: '' })
const selectedCompanyName = ref('')
const selectedCloudRegion = ref('')
const createRules = {
    companyId: [{ required: true, message: '请选择企业', trigger: 'change' }],
    targetCloudId: [{ required: true, message: '请选择调度目标', trigger: 'change' }],
}

const cloudOptions = ref([])
let flatCloudList = []

const inputModeOptions = [
    { label: '输入License', value: 'input' },
    { label: '导入License', value: 'import' },
]

function showCreateDialog() {
    createForm.value = { companyId: '', inputMode: 'input', licenseText: '', fileUrl: '', targetCloudId: '' }
    selectedCompanyName.value = ''
    selectedCloudRegion.value = ''
    createVisible.value = true
    loadCloudOptions()
}

function onCompanyChange(enterprise) {
    selectedCompanyName.value = enterprise?.name || ''
}

function onCloudChange() {
    const target = flatCloudList.find(c => c.cloudId === createForm.value.targetCloudId)
    selectedCloudRegion.value = target?.region || ''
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

async function handleCreate() {
    await createFormRef.value.validate()
    const target = flatCloudList.find(c => c.cloudId === createForm.value.targetCloudId)
    if (!target) { message.warning('未找到目标云信息'); return }

    const payload = {
        companyId: createForm.value.companyId,
        targetClassify: target.classify ?? '',
        targetCloudId: target.cloudId ?? '',
        targetCloudName: target.cloudName ?? '',
        targetRegion: target.region ?? 0,
    }

    if (createForm.value.inputMode === 'input') {
        const licenseList = createForm.value.licenseText
            .split(/[\n,;]+/)
            .map(s => s.trim())
            .filter(Boolean)
        if (!licenseList.length) { message.warning('请输入至少一个License'); return }
        payload.licenseList = licenseList
    } else {
        if (!createForm.value.fileUrl) { message.warning('请上传License文件'); return }
        payload.fileUrl = createForm.value.fileUrl
    }

    createSubmitting.value = true
    try {
        const res = await createDeviceDispatch(payload)
        if (res.code === 0) {
            message.success('调度已发起')
            createVisible.value = false
            getList()
        }
    } finally { createSubmitting.value = false }
}

function downloadTemplate() {
    window.open('/license模版.xlsx')
}

getList()

const columns = [
    { title: '企业信息', key: 'company', width: 160 },
    { title: '调度目标', key: 'target', width: 180 },
    { title: '调度后区域', key: 'targetRegion', width: 120 },
    { title: '任务状态', key: 'status', width: 100 },
    { title: '操作人', dataIndex: 'createdBy', key: 'createdBy', width: 100 },
    { title: '操作时间', key: 'createdAt', width: 160 },
    { title: '操作', key: 'action', width: 100, fixed: 'right' },
]

const detailColumns = [
    { title: 'License', key: 'license', width: 160 },
    { title: '产品信息', key: 'product', width: 180 },
    { title: '设备状态', key: 'deviceStatus', width: 100 },
    { title: '调度状态', key: 'status', width: 100 },
]

const detailItems = computed(() => {
    if (!detailRow.value) return []
    const row = detailRow.value
    const items = [
        { key: 'company', label: '企业信息' },
        { key: 'target', label: '调度目标' },
        { key: 'targetRegion', label: '调度后区域' },
        { key: 'status', label: '任务状态' },
        { key: 'createdBy', label: '操作人' },
        { key: 'createdAt', label: '操作时间' },
    ]
    if (row.description) items.push({ key: 'description', label: '描述' })
    return items
})
</script>

<template>
    <hmContainer>
        <a-card>
            <a-form :model="queryForm" layout="inline" class="mb-16">
                <a-form-item>
                    <companySelect v-model="queryForm.companyId" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="queryForm.status" placeholder="任务状态" allow-clear style="width: 120px"
                        :options="statusOptions" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="queryForm.license" placeholder="精确查询License" allow-clear
                        style="width: 200px" />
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
                    <a-button v-hasPermi="'dispatch:device:dispatch'" type="primary" @click="showCreateDialog">
                        <template #icon><PlusOutlined /></template>发起设备调度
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
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="showDetail(record)">
                            <template #icon><ProfileOutlined /></template>设备明细
                        </a-button>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 设备调度明细 Drawer -->
        <a-drawer v-model:open="detailVisible" title="设备调度明细" :size="960">
            <div class="mb-24">
                <a-spin :spinning="detailInfoLoading">
                    <a-descriptions v-if="detailRow" :items="detailItems" :column="2" bordered>
                        <template #contentRender="{ item }">
                            <template v-if="item.key === 'company'">
                                {{ detailRow.companyName }}
                                <div class="text-12 color-#999">{{ detailRow.companyId }}</div>
                            </template>
                            <template v-else-if="item.key === 'target'">
                                <div>{{ detailRow.targetClassify }}</div>
                                <div>{{ detailRow.targetCloudName }}</div>
                                <div class="text-12 color-#999">{{ detailRow.targetCloudId }}</div>
                            </template>
                            <template v-else-if="item.key === 'targetRegion'">
                                <a-tag :color="'blue'">{{ detailRow.targetRegion }}</a-tag>
                            </template>
                            <template v-else-if="item.key === 'status'">
                                <span :class="statusClass(detailRow.status)">● {{ statusLabel(detailRow.status) }}</span>
                            </template>
                            <template v-else-if="item.key === 'createdAt'">{{ fmtUnix(detailRow.createdAt) }}</template>
                            <template v-else>{{ detailRow[item.dataIndex] ?? detailRow[item.key] }}</template>
                        </template>
                    </a-descriptions>
                </a-spin>
            </div>

            <h4 class="mb-12 font-bold">设备明细</h4>
            <a-table :data-source="detailDevices" :columns="detailColumns" bordered :loading="detailLoading"
                row-key="license" :scroll="{ x: 700 }" :pagination="detailPagination"
                @change="handleDetailPageChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'license'">
                        {{ record.license }}
                        <CopyOutlined v-if="record.license" class="ml-4 cursor-pointer" @click="copy(record.license)" />
                    </template>
                    <template v-else-if="column.key === 'product'">
                        <div>{{ record.productName }}</div>
                        <div class="text-12 color-#999">{{ record.productId }}</div>
                    </template>
                    <template v-else-if="column.key === 'deviceStatus'">
                        <span :class="deviceStatusClass[record.deviceStatus] || ''">● {{
                            deviceStatusLabel[record.deviceStatus] || '-'
                        }}</span>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <span :class="dispatchStatusClass[record.status] || ''">● {{ dispatchStatusLabel[record.status] || '-'
                            }}</span>
                    </template>
                </template>
            </a-table>
        </a-drawer>

        <!-- 发起设备调度 Dialog -->
        <a-modal v-model:open="createVisible" title="发起设备调度" :width="650" :mask="{ closable: false }"
            destroy-on-hidden>
            <a-alert type="error" :closable="false" show-icon class="mb-12">
                <template #description>
                    设备跨分类调度时，若目标分类没有创建调度设备的「产品配置」，则调度后设备将会变砖！
                </template>
            </a-alert>
            <a-alert type="info" :closable="false" show-icon class="mb-12">
                <template #description>
                    执行调度规则：若设备未激活，则一次调度成功。否则，将对设备逐台下发执行调度。
                </template>
            </a-alert>
            <a-alert type="warning" :closable="false" show-icon class="mb-16">
                <template #description>
                    切换调度目标可能会导致短暂的服务中断，请在业务低峰期操作调度。
                </template>
            </a-alert>

            <a-form :model="createForm" :rules="createRules" ref="createFormRef" layout="vertical">
                <a-form-item label="选择企业" name="companyId">
                    <dialogCompanySelect v-model="createForm.companyId" style="width: 100%" @change="onCompanyChange" />
                    <div v-if="createForm.companyId" class="text-12 color-#999 mt-4">企业ID：{{ createForm.companyId }}
                        <CopyOutlined class="ml-4 cursor-pointer" @click="copy(createForm.companyId)" />
                    </div>
                </a-form-item>

                <a-form-item label="输入方式">
                    <a-radio-group v-model:value="createForm.inputMode" :options="inputModeOptions"
                        option-type="button" />
                </a-form-item>

                <a-form-item v-if="createForm.inputMode === 'input'" label="输入License（每行一个）" name="licenseText">
                    <a-textarea v-model:value="createForm.licenseText" :rows="6"
                        placeholder="请输入License，例如：&#10;LIC_001&#10;LIC_002" />
                </a-form-item>

                <a-form-item v-else label="导入License文件">
                    <div>
                        <UploadOnceFile v-model="createForm.fileUrl" accept=".xlsx" label="选择文件" />
                        <div class="text-12 color-#999 mt-4">支持.xlsx，每行一个License</div>
                        <a-button type="link" class="p-0 mr-12" @click="downloadTemplate">
                            <template #icon><DownloadOutlined /></template>下载导入模板
                        </a-button>
                    </div>
                </a-form-item>

                <a-form-item label="调度目标" name="targetCloudId">
                    <a-cascader v-model:value="createForm.targetCloudId" :options="cloudOptions"
                        :field-names="{ label: 'label', value: 'value', children: 'children' }" :change-on-select="false"
                        placeholder="请选择分类 → Cloud" style="width: 100%" @change="onCloudChange" />
                    <div v-if="selectedCloudRegion" class="text-12 color-#999 mt-4">所属区域：{{ selectedCloudRegion }}</div>
                </a-form-item>
            </a-form>

            <template #footer>
                <div class="flex justify-end gap-8">
                    <a-button @click="createVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" :loading="createSubmitting" @click="handleCreate"><template #icon><PlayCircleOutlined /></template>立即执行</a-button>
                </div>
            </template>
        </a-modal>
    </hmContainer>
</template>
