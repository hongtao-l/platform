<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, WarningOutlined, StopOutlined } from '@antdv-next/icons'
import { getGiftDetailList, getGiftDetail } from '@/api/packages/packageGift.js'
import { cancelPackageOpen } from '@/api/packages/packageAdmin.js'

const show = defineModel('show', { default: false })
const props = defineProps({ row: { type: Object, default: null } })
// 撤回成功后通知父页面刷新外层列表（页面设计 §5.3.5 与 §10 验收项「撤回后列表/详情/明细自动刷新」）
const emit = defineEmits(['success'])

const { message, modal } = App.useApp()

const loading = ref(false)
const detailInfo = ref(null)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchKey = ref('')

// 取消开通选中项
const selectedRowKeys = ref([])
const canceling = ref(false)

async function loadDetail() {
    if (!props.row?.id) return
    try {
        const res = await getGiftDetail(props.row.id)
        if (res.code === 0) detailInfo.value = res.data || null
    } catch { /* ignore */ }
}

async function getList() {
    loading.value = true
    try {
        const res = await getGiftDetailList({
            serialNumber: props.row?.serialNumber,
            target: searchKey.value,
            page: currentPage.value, pageSize: pageSize.value,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

function handleSearch() {
    currentPage.value = 1
    getList()
}

function handleReset() {
    searchKey.value = ''
    handleSearch()
}

function handleOpen() {
    searchKey.value = ''
    currentPage.value = 1
    selectedRowKeys.value = []
    detailInfo.value = null
    loadDetail()
    getList()
}

// 打开初始化（统一 watch，勿用 @open/@after-open-change）
watch(show, (val) => { if (val) handleOpen() })

const statusMap = {
    0: { text: '待开通', color: '#409eff' },
    1: { text: '已开通', color: '#67c23a' },
    2: { text: '开通失败', color: '#909399' },
    4: { text: '已取消', color: '#d46b08' },
}
const closeStatusMap = {
    0: { text: '待关闭', color: '#409eff' },
    1: { text: '已关闭', color: '#67c23a' },
    2: { text: '关闭失败', color: '#909399' },
}
const activeStatusMap = computed(() => props.row?.type === 2 ? closeStatusMap : statusMap)
function statusText(val) { return activeStatusMap.value[val]?.text || '-' }
function statusColor(val) { return activeStatusMap.value[val]?.color || '#909399' }
function errorMsgText(raw) {
    if (!raw) return ''
    try {
        const obj = JSON.parse(raw)
        return obj.Message || raw
    } catch {
        return raw
    }
}

// 枚举映射
const applicationDirectionMap = { 1: '设备方向', 2: '用户方向' }
const targetTypeMap = { 1: 'LICENSE', 2: 'DID', 3: 'UID', 4: '账号' }
const effectTypeMap = { 1: '立即生效', 2: '后生效(用户绑定后)' }
const typeMap = { 1: '开通', 2: '关闭' }

// 生效UID列展示条件：用户方向 + targetType为license(1)/did(2)
const isClose = computed(() => props.row?.type === 2)
// 生效UID列展示条件：用户方向 + targetType为license(1)/did(2)
const showUidColumn = computed(() => {
    return props.row?.applicationDirection === 2 && (props.row?.targetType === 1 || props.row?.targetType === 2)
})

// 仅后生效批次支持取消开通
const cancellable = computed(() => !isClose.value && detailInfo.value?.effectType === 2)

// 状态分布文案（关闭类型不拆分）
const statusCountText = computed(() => {
    const info = detailInfo.value
    if (!info || isClose.value) return '-'
    return `已开通 ${info.activeCount ?? 0} / 待开通 ${info.pendingCount ?? 0} / 开通失败 ${info.failedCount ?? 0} / 已取消 ${info.cancelledCount ?? 0}`
})

// 明细行勾选（仅待开通可勾选）
const rowSelection = computed(() => {
    if (!cancellable.value) return undefined
    return {
        selectedRowKeys: selectedRowKeys.value,
        onChange: (keys) => { selectedRowKeys.value = keys },
        getCheckboxProps: (record) => ({ disabled: record.status !== 0 }),
    }
})

// 无待开通明细或未勾选时禁用取消开通按钮
const pendingDisabled = computed(() => (detailInfo.value?.pendingCount ?? 0) === 0)
const noSelectionDisabled = computed(() => selectedRowKeys.value.length === 0)

// 执行取消开通（仅撤回选中的待开通明细）
function handleCancel() {
    const ids = selectedRowKeys.value
    if (ids.length === 0) return

    modal.confirm({
        title: '取消开通确认',
        content: `将撤回选中的 ${ids.length} 个「待开通」明细，撤回后不可恢复，是否继续？`,
        okText: '确定取消',
        okType: 'danger',
        cancelText: '返回',
        onOk: async () => {
            canceling.value = true
            try {
                const res = await cancelPackageOpen({
                    serialNumber: props.row?.serialNumber,
                    ids,
                })
                if (res.code === 0) {
                    const opened = res.data?.openedLicenses || []
                    if (opened.length > 0) {
                        modal.info({
                            title: '部分明细未撤回',
                            content: `以下 License 在取消前已开通套餐，未撤回：${opened.join('、')}`,
                        })
                    } else {
                        message.success(`已取消开通 ${res.data?.cancelledCount ?? 0} 个目标`)
                    }
                    selectedRowKeys.value = []
                    handleOpen()        // 刷新详情 + 明细
                    emit('success')     // 刷新外层列表（四态计数 + 操作列）
                }
            } finally {
                canceling.value = false
            }
        },
    })
}

const detailItems = computed(() => {
    const items = [
        { key: 'serialNumber', label: '操作批次号', span: 2, content: detailInfo.value?.serialNumber || '-' },
    ]
    if (!isClose.value) {
        items.push(
            { key: 'deviceCompany', label: detailInfo.value?.applicationDirection === 2 ? '用户企业' : '设备企业', content: detailInfo.value?.deviceCompanyName || '-' },
            { key: 'deviceCompanyId', label: detailInfo.value?.applicationDirection === 2 ? '用户企业ID' : '设备企业ID', content: detailInfo.value?.deviceCompanyId || '-' },
            { key: 'packageCompany', label: '套餐企业', content: detailInfo.value?.packageCompanyId === '0' ? '平台套餐' : (detailInfo.value?.packageCompanyName || '-') },
            { key: 'packageCompanyId', label: '企业ID', content: detailInfo.value?.packageCompanyId === '0' ? '0（平台）' : (detailInfo.value?.packageCompanyId || '-') },
            { key: 'deductCompany', label: '扣底价企业', content: detailInfo.value?.companyId === '0' ? '平台承担底价' : (detailInfo.value?.companyName || '-') },
            { key: 'deductCompanyId', label: '扣底价企业ID', content: detailInfo.value?.companyId === '0' ? '0（平台）' : (detailInfo.value?.companyId || '-') },
        )
    }
    items.push(
        { key: 'applicationDirection', label: '应用方向', content: `${applicationDirectionMap[detailInfo.value?.applicationDirection] || '-'} — ${targetTypeMap[detailInfo.value?.targetType] || '-'}` },
        { key: 'targetCount', label: '设备/用户数', content: detailInfo.value?.targetCount ?? '-' },
        { key: 'statusCount', label: '状态分布', content: statusCountText.value },
        { key: 'type', label: '操作类型', content: detailInfo.value?.type ? typeMap[detailInfo.value?.type] || '-' : '-' },
        { key: 'effectType', label: '生效方式', content: effectTypeMap[detailInfo.value?.effectType] || '-' },
        { key: 'operateUser', label: '操作人', content: detailInfo.value?.operateUser || '-' },
        { key: 'createdAt', label: '操作时间', content: detailInfo.value?.createdAt ? new Date(detailInfo.value.createdAt * 1000).toLocaleString() : '-' },
    )
    return items
})

const tableColumns = computed(() => {
    const columns = [
        { title: '序号', key: 'index', width: 60, align: 'center' },
        { title: targetTypeMap[props.row?.targetType], key: 'target', dataIndex: 'target', width: 150 },
        { title: '状态', key: 'status', width: 100 },
    ]
    if (isClose.value) {
        columns.push(
            { title: '套餐信息', key: 'packageInfo', width: 140 },
            { title: '套餐企业', key: 'packageCompany', width: 150 },
            { title: '设备/用户企业', key: 'deviceCompany', width: 150 },
        )
    }
    columns.push(
        { title: '订单号', key: 'orderId', dataIndex: 'orderId', width: 200 },
    )
    if (showUidColumn.value) {
        columns.push({ title: '生效UID', key: 'uid', dataIndex: 'uid', width: 150 })
    }
    return columns
})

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
</script>

<template>
    <a-drawer v-model:open="show" :size="'60%'" placement="right"
        :mask="{ closable: false }" destroy-on-hidden>
        <template #title>
            <span class="text-16 font-600">{{ props.row?.type === 2 ? '关闭详情' : '开通详情' }}</span>
        </template>
        <!-- 基本信息 -->
        <a-descriptions :column="2" bordered class="mb-16" :items="detailItems">
            <template #contentRender="{ item }">
                <template v-if="item.key === 'deductCompany'">
                    <div>{{ item.content }}</div>
                    <a-tag v-if="detailInfo && detailInfo.companyId !== '0' && !detailInfo.isDeductBasePrice" color="red" class="mt-4">商务配置不扣除</a-tag>
                </template>
                <template v-else>{{ item.content }}</template>
            </template>
        </a-descriptions>

        <!-- 搜索 -->
        <div class="flex items-center gap-8 mb-12">
            <a-input v-model:value="searchKey" placeholder="请输入License/DID/UID/账号" allow-clear
                style="width: 280px" @keyup.enter="handleSearch" />
            <a-button type="primary" @click="handleSearch">
                <template #icon><SearchOutlined /></template>查询
            </a-button>
            <a-button @click="handleReset">
                <template #icon><ReloadOutlined /></template>重置
            </a-button>
        </div>

        <!-- 明细列表 -->
        <div class="flex items-center justify-between mb-8">
            <span class="font-600">明细列表</span>
            <a-button v-if="cancellable" danger :loading="canceling" :disabled="pendingDisabled || noSelectionDisabled"
                @click="handleCancel">
                <template #icon><StopOutlined /></template>取消开通
            </a-button>
        </div>
        <a-table :data-source="tableData" :columns="tableColumns" :loading="loading" bordered
            style="width: 100%" row-key="id" :row-selection="rowSelection" :scroll="{ x: 1200 }"
            :pagination="tablePagination" @change="handlePageChange">
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">
                    {{ index + 1 }}
                </template>
                <template v-else-if="column.key === 'status'">
                    <span :style="{ color: statusColor(record.status) }">● {{ statusText(record.status) }}</span>
                    <a-tooltip v-if="record.status === 2 && record.errorMsg" :title="errorMsgText(record.errorMsg)">
                        <WarningOutlined class="ml-4" style="color: #ff4d4f; cursor: pointer;" />
                    </a-tooltip>
                </template>
                <template v-else-if="column.key === 'packageInfo'">
                    <div class="font-500">{{ record.packageName || '-' }}</div>
                    <div class="text-gray-400 text-12">ID: {{ record.packageId }}</div>
                </template>
                <template v-else-if="column.key === 'packageCompany'">
                    <div>{{ record.packageCompanyId === '0' ? '平台套餐' : (record.packageCompanyName || '-') }}</div>
                    <div class="text-gray-400 text-12" v-if="record.packageCompanyId !== '0'">ID: {{ record.packageCompanyId }}</div>
                </template>
                <template v-else-if="column.key === 'deviceCompany'">
                    <div>{{ record.deviceCompanyName || '-' }}</div>
                    <div class="text-gray-400 text-12" v-if="record.deviceCompanyId">ID: {{ record.deviceCompanyId }}</div>
                </template>
            </template>
        </a-table>
    </a-drawer>
</template>
