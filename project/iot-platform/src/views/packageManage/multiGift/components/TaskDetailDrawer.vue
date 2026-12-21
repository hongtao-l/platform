<template>
    <a-drawer v-model:open="open" :size="'62%'" placement="right" :mask="{ closable: false }" destroy-on-hidden
        @close="handleClose">
        <template #title>
            <span class="text-16 font-600">任务详情</span>
        </template>

        <a-spin :spinning="loading">
            <template v-if="detail">
                <a-card variant="borderless" class="mb-16">
                    <a-descriptions :column="2" size="small" bordered>
                        <a-descriptions-item label="任务号">
                            <a-typography-text copyable>{{ detail.taskNo }}</a-typography-text>
                        </a-descriptions-item>
                        <a-descriptions-item label="用户标识">
                            <a-tag>{{ IDENTITY_TYPE[detail.userIdentityType] || '-' }}</a-tag>
                            {{ formatUserIdentity(detail) }}
                        </a-descriptions-item>
                        <a-descriptions-item label="用户UID">{{ detail.userUid || '-' }}</a-descriptions-item>
                        <a-descriptions-item label="用户账号">{{ detail.userAccount || '-' }}</a-descriptions-item>
                        <a-descriptions-item label="区域">{{ REGION[detail.userRegion] || '未知' }}</a-descriptions-item>
                        <a-descriptions-item label="套餐信息">
                            <div>{{ detail.packageName }}</div>
                            <div class="text-gray-400 text-12">ID: {{ detail.packageId }}</div>
                        </a-descriptions-item>
                        <a-descriptions-item label="订单号">
                            <a-typography-text copyable>{{ detail.orderId }}</a-typography-text>
                        </a-descriptions-item>
                        <a-descriptions-item label="订单金额">0 元（赠送）</a-descriptions-item>
                        <a-descriptions-item label="服务类型">{{ detail.serviceName || '-' }}</a-descriptions-item>
                        <a-descriptions-item label="服务时长">
                            {{ detail.serviceDuration }}{{ DURATION_UNIT[detail.serviceDurationUnit] || '' }}
                        </a-descriptions-item>
                        <a-descriptions-item label="生效方式">设备开通即生效</a-descriptions-item>
                        <a-descriptions-item label="创建人">
                            {{ detail.creatorName || '-' }}
                            <span class="text-gray-400">（{{ detail.creatorAccount || '-' }}）</span>
                        </a-descriptions-item>
                        <a-descriptions-item label="创建时间">{{ fmtCST(detail.createdAt) }}</a-descriptions-item>
                        <a-descriptions-item v-if="isPlatform" label="套餐企业">
                            <div>{{ detail.packageCompanyName || '-' }}</div>
                            <div class="text-gray-400 text-12">企业ID: {{ detail.packageCompanyId }}</div>
                        </a-descriptions-item>
                        <a-descriptions-item v-if="isPlatform" label="操作企业">
                            <div>{{ detail.operateCompanyName || '-' }}</div>
                            <div class="text-gray-400 text-12">企业ID: {{ detail.operateCompanyId }}</div>
                        </a-descriptions-item>
                        <a-descriptions-item label="备注" :span="2">{{ detail.remark || '-' }}</a-descriptions-item>
                    </a-descriptions>
                </a-card>

                <a-row :gutter="12" class="mb-16">
                    <a-col :span="6">
                        <a-card variant="borderless" class="count-card">
                            <div class="count-label">可绑定总数</div>
                            <div class="count-value">{{ detail.totalCount }}</div>
                        </a-card>
                    </a-col>
                    <a-col :span="6">
                        <a-card variant="borderless" class="count-card">
                            <div class="count-label">待绑定</div>
                            <div class="count-value" style="color: #409eff">{{ detail.pendingCount }}</div>
                        </a-card>
                    </a-col>
                    <a-col :span="6">
                        <a-card variant="borderless" class="count-card">
                            <div class="count-label">已开通</div>
                            <div class="count-value" style="color: #67c23a">{{ detail.openedCount }}</div>
                        </a-card>
                    </a-col>
                    <a-col :span="6">
                        <a-card variant="borderless" class="count-card">
                            <div class="count-label">开通失败</div>
                            <div class="count-value" style="color: #f56c6c">{{ detail.failedCount }}</div>
                        </a-card>
                    </a-col>
                </a-row>

                <a-alert type="warning" show-icon :closable="false" class="mb-16"
                    title="每台设备开通成功时将扣除对应套餐底价（扣除UID归属企业余额），开通失败不扣费且释放额度。" />

                <div class="flex items-center gap-8 mb-12 flex-wrap">
                    <a-input v-model:value="keyword" placeholder="开通ID/设备标识" allow-clear style="width: 220px"
                        @press-enter="handleSearch" />
                    <a-select v-model:value="status" style="width: 140px" :options="statusOptions" />
                    <a-button type="primary" @click="handleSearch">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon><ReloadOutlined /></template>重置
                    </a-button>
                    <a-button @click="handleExport" :loading="exporting">
                        <template #icon><DownloadOutlined /></template>导出记录
                    </a-button>
                    <a-tooltip :title="detail.pendingCount <= 0 ? '额度已用尽' : ''">
                        <a-button type="primary" :disabled="detail.pendingCount <= 0" @click="handleOpenDevice">
                            <template #icon><PlusOutlined /></template>指定设备开通
                        </a-button>
                    </a-tooltip>
                </div>

                <a-table :data-source="records" :columns="recordColumns" :loading="recordLoading" bordered
                    row-key="id" :scroll="{ x: 1000 }" :pagination="recordPagination"
                    @change="handlePageChange">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'openId'">
                            <a-typography-text copyable>{{ record.openId }}</a-typography-text>
                        </template>
                        <template v-else-if="column.key === 'target'">
                            <a-tag>{{ TARGET_TYPE[record.targetType] || '-' }}</a-tag>
                            <span>{{ record.target }}</span>
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-tag :color="RECORD_STATUS[record.status]?.color">
                                {{ RECORD_STATUS[record.status]?.text || '-' }}
                            </a-tag>
                        </template>
                        <template v-else-if="column.key === 'startTime'">
                            {{ fmtCST(record.startTime) }}
                        </template>
                        <template v-else-if="column.key === 'finishTime'">
                            {{ record.finishTime ? fmtCST(record.finishTime) : '-' }}
                        </template>
                        <template v-else-if="column.key === 'errorMsg'">
                            <span :title="record.errorMsg">{{ record.errorMsg || '-' }}</span>
                        </template>
                    </template>
                    <template #emptyText>
                        <a-empty description="暂无开通记录" />
                    </template>
                </a-table>
            </template>
        </a-spin>

        <OpenDeviceModal v-model:open="openDeviceVisible" :task="detail" @success="handleOpenSuccess" />
    </a-drawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined, PlusOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { saveAs } from '@/utils/download.js'
import { getMultiGiftTaskDetail, getMultiGiftRecordList, exportMultiGiftRecords } from '@/api/packages/multiGift.js'
import OpenDeviceModal from './OpenDeviceModal.vue'
import { RECORD_STATUS, IDENTITY_TYPE, TARGET_TYPE, REGION, DURATION_UNIT, fmtCST, formatUserIdentity } from './statusMaps.js'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const open = defineModel('open', { default: false })
const props = defineProps({
    taskId: { type: [Number, String], default: null },
})
const emit = defineEmits(['success'])

const loading = ref(false)
const detail = ref(null)

const records = ref([])
const recordLoading = ref(false)
const recordPage = ref(1)
const recordPageSize = ref(10)
const recordTotal = ref(0)
const keyword = ref('')
const status = ref(-1)
const exporting = ref(false)
const openDeviceVisible = ref(false)

const statusOptions = [
    { label: '全部', value: -1 },
    { label: '开通成功', value: 1 },
    { label: '开通失败', value: 2 },
]

const recordColumns = [
    { title: '开通ID', key: 'openId', width: 180 },
    { title: '设备标识', key: 'target', width: 220 },
    { title: '开通状态', key: 'status', width: 100 },
    { title: '开通发起时间', key: 'startTime', width: 170 },
    { title: '开通完成时间', key: 'finishTime', width: 170 },
    { title: '失败原因', key: 'errorMsg', width: 200, ellipsis: true },
]

const recordPagination = computed(() => ({
    current: recordPage.value,
    pageSize: recordPageSize.value,
    total: recordTotal.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

watch(open, (visible) => {
    if (visible) init()
})

function init() {
    keyword.value = ''
    status.value = -1
    recordPage.value = 1
    records.value = []
    detail.value = null
    if (props.taskId) {
        loadDetail()
        loadRecords()
    }
}

async function loadDetail() {
    loading.value = true
    try {
        const res = await getMultiGiftTaskDetail(props.taskId)
        if (res.code === 0) {
            detail.value = res.data || null
        }
    } catch {
        /* 拦截器已提示 */
    } finally {
        loading.value = false
    }
}

async function loadRecords() {
    recordLoading.value = true
    try {
        const res = await getMultiGiftRecordList(props.taskId, {
            page: recordPage.value,
            pageSize: recordPageSize.value,
            keyword: keyword.value,
            status: status.value,
        })
        if (res.code === 0) {
            records.value = res.data?.list || []
            recordTotal.value = res.data?.page?.totalCount || 0
        }
    } catch {
        /* 拦截器已提示 */
    } finally {
        recordLoading.value = false
    }
}

function handleSearch() {
    recordPage.value = 1
    loadRecords()
}

function handleReset() {
    keyword.value = ''
    status.value = -1
    handleSearch()
}

function handlePageChange(pager) {
    recordPage.value = pager.current
    recordPageSize.value = pager.pageSize
    loadRecords()
}

async function handleExport() {
    if (recordTotal.value <= 0) {
        message.warning('暂无可导出记录')
        return
    }
    exporting.value = true
    try {
        const blob = await exportMultiGiftRecords(props.taskId, {
            keyword: keyword.value,
            status: status.value,
        })
        // 后端异常时会返回 JSON（拦截器已提示），此时不写文件，避免把对象存成 CSV
        if (!(blob instanceof Blob)) return
        saveAs(blob, `多设备开通记录-${detail.value?.taskNo || props.taskId}.csv`)
        message.success('导出成功')
    } catch {
        /* 拦截器已提示 */
    } finally {
        exporting.value = false
    }
}

function handleOpenDevice() {
    if ((detail.value?.pendingCount ?? 0) <= 0) {
        message.warning('额度已用尽')
        return
    }
    openDeviceVisible.value = true
}

function handleOpenSuccess() {
    loadDetail()
    recordPage.value = 1
    loadRecords()
    // 通知外层任务列表刷新「待绑定/已开通/开通失败」数量
    emit('success')
}

function handleClose() {
    open.value = false
}
</script>

<style scoped>
.count-card {
    text-align: center;
    background: #f7f8fa;
}

.count-label {
    color: #8c8c8c;
    font-size: 12px;
}

.count-value {
    font-size: 22px;
    font-weight: 600;
    margin-top: 4px;
}
</style>
