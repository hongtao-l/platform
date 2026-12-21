<script setup>
import { ref, computed } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, StopOutlined, EyeOutlined } from '@antdv-next/icons'
import { getGiftList, cancelPackageOpen } from '@/api/packages/packageGift.js'
import PackageSelect from '@/components/searchSelect/packageSelect.vue'
import { useAppStore } from '@/stores/app.js'
import GiftDialog from './components/GiftDialog.vue'
import GiftCloseDrawer from './components/GiftCloseDrawer.vue'
import GiftDetailDialog from './components/GiftDetailDialog.vue'
import ProduceOrderSelect from '@/components/produceOrderSelect/produceOrderForGift.vue'

const route = useRoute()
const { message, modal } = App.useApp()
const appStore = useAppStore()

const loading = ref(false)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 搜索
const target = ref('')
const packageId = ref('')
const produceOrderId = ref('')
const searchDateRange = ref([])

// 赠送弹窗
const giftDialogShow = ref(false)

// 关闭套餐抽屉
const closeDrawerShow = ref(false)

// 开通详情弹窗
const detailShow = ref(false)
const detailRow = ref(null)

const giftOrder = ref({ orderId: '', orderName: '', licenseCount: 0, companyId: '' })

const SESSION_KEY = 'GIFT_FROM_ORDER'

onMounted(() => {
  if (route.query.openGift === '1') {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (raw) {
      try {
        const data = JSON.parse(raw)
        giftOrder.value = {
          orderId: data.orderId || '',
          orderName: data.orderName || '',
          licenseCount: data.licenseCount || 0,
          companyId: data.companyId || '',
        }
        giftDialogShow.value = true
      } catch { /* ignore */ }
    }
  }
})

watch(giftDialogShow, (val) => {
  if (!val) {
    sessionStorage.removeItem(SESSION_KEY)
    giftOrder.value = { orderId: '', orderName: '', licenseCount: 0, companyId: '' }
  }
})

async function getList() {
    loading.value = true
    try {
        const res = await getGiftList({
            page: currentPage.value, pageSize: pageSize.value,
            target: target.value, packageId: packageId.value,
            produceOrderId: produceOrderId.value,
            startTime: searchDateRange.value?.[0] ? dayjs(searchDateRange.value[0]).unix() : '',
            endTime: searchDateRange.value?.[1] ? dayjs(searchDateRange.value[1]).unix() : '',
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } catch (err) {
        console.log(err)
        /* ignore */
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    currentPage.value = 1
    getList()
}

function handleReset() {
    target.value = ''
    packageId.value = ''
    produceOrderId.value = ''
    searchDateRange.value = []
    handleSearch()
}

function handleGift() {
    giftDialogShow.value = true
}

function handleGiftSuccess() {
    getList()
}

function handleClose() {
    closeDrawerShow.value = true
}

function handleCloseSuccess() {
    getList()
}

function handleDetail(row) {
    detailRow.value = row
    detailShow.value = true
}

// 详情内撤回成功后刷新外层列表（四态计数与「取消开通」按钮状态）
function handleDetailSuccess() {
    getList()
}

// 取消开通（列表入口，批次级撤回）
const cancelingId = ref(null)

function canCancel(row) {
    return row.type === 1 && row.effectType === 2 && (row.pendingCount ?? 0) > 0
}

function handleCancelOpen(row) {
    modal.confirm({
        title: '取消开通确认',
        content: `将撤回批次「${row.serialNumber}」全部「待开通」的明细，撤回后不可恢复，是否继续？`,
        okText: '确定取消',
        okType: 'danger',
        cancelText: '返回',
        onOk: async () => {
            cancelingId.value = row.id
            try {
                const res = await cancelPackageOpen({ serialNumber: row.serialNumber, ids: [] })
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
                    getList()
                }
            } finally {
                cancelingId.value = null
            }
        },
    })
}

function goOrderDetail(orderId) {
    window.open(`/production/productionOrderDetail?orderId=${orderId}`, '_blank')
}

getList()

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '套餐信息', key: 'packageInfo', width: 150 },
    { title: '应用方向', key: 'direction', width: 100 },
    { title: '生效方式', key: 'effectType', width: 130 },
    { title: '来源类型', key: 'sourceType', width: 120 },
    { title: '来源工单', key: 'produceOrder', width: 180, ellipsis: true },
    { title: '类型', key: 'type', width: 80, align: 'center' },
    { title: '设备/用户数', key: 'targetCount', width: 190, align: 'center' },
    { title: '备注说明', key: 'remark', dataIndex: 'remark', width: 160, ellipsis: true },
    { title: '操作人', key: 'operateUser', dataIndex: 'operateUser', width: 130 },
    { title: '操作时间', key: 'createdAt', width: 170 },
    { title: '操作', key: 'action', width: 100, align: 'center', fixed: 'right' },
]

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
    <hmContainer>
        <a-card :styles="{ body: { padding: '20px' } }">
            <!-- 警告提示 -->
            <a-alert type="warning" show-icon :closable="false" class="mb-16"
                title="警告提示">
                <template #description>
                    <div>1、此页面功能主要用于售后阶段（针对已出货设备）补开增值服务，并非用于常规套餐开通；</div>
                    <strong>2、该功能会产生费用，每次开通都会扣除对应的套餐底价（扣除企业余额），请务必确保您的企业余额充足，否则将会影响平台、APP和设备的相关服务使用；</strong>
                </template>
            </a-alert>

            <!-- 套餐开通/关闭按钮 -->
            <div class="mb-16 flex items-center gap-12">
                <a-button v-hasPermi="'package:gift:open'" type="primary" @click="handleGift">
                    <template #icon><PlusOutlined /></template>套餐开通
                </a-button>
                <a-button v-hasPermi="'package:gift:close'" danger @click="handleClose">
                    <template #icon><StopOutlined /></template>关闭套餐
                </a-button>
            </div>

            <!-- 搜索栏（inline 表单） -->
            <a-form layout="inline" class="mb-16 search-form">
                <a-form-item>
                    <a-input v-model:value="target" placeholder="请输入License/DID/UID/帐号" allow-clear
                        style="width: 220px" @keyup.enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <PackageSelect v-model="packageId" :company-id="appStore.companyId" />
                </a-form-item>
                <a-form-item>
                    <ProduceOrderSelect v-model="produceOrderId" style="width: 280px;" />
                </a-form-item>
                <a-form-item>
                    <a-range-picker v-model:value="searchDateRange" allow-clear
                        :placeholder="['开始时间', '结束时间']" />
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

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered
                style="width: 100%" row-key="id" :scroll="{ x: 1680 }" :pagination="tablePagination"
                @change="handlePageChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'packageInfo'">
                        <template v-if="record.type === 2">
                            <div>--</div>
                        </template>
                        <template v-else>
                            <div class="font-500">{{ record.packageName }}</div>
                            <div class="text-gray-400 text-12">ID: {{ record.packageId }}</div>
                        </template>
                    </template>
                    <template v-else-if="column.key === 'direction'">
                        <div>{{ { 1: '设备方向', 2: '用户方向' }[record.applicationDirection] || '-' }}</div>
                        <div class="text-gray-400 text-12">{{
                            { 1: 'License', 2: 'DID', 3: 'UID', 4: 'ACCOUNT' }[record.targetType] || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'effectType'">
                        {{ { 1: '立即生效', 2: '后生效(用户绑定后)' }[record.effectType] || '-' }}
                    </template>
                    <template v-else-if="column.key === 'sourceType'">
                        {{ { 1: '手动赠送', 2: '按工单赠送' }[record.sourceType] || '--' }}
                    </template>
                    <template v-else-if="column.key === 'produceOrder'">
                        <template v-if="record.sourceType === 2 && record.produceOrderId">
                            <a-button type="link" size="small" class="p-0 order-link"
                                @click="goOrderDetail(record.produceOrderId)">
                                <template #icon><EyeOutlined /></template>
                                <span class="order-name" :title="record.produceOrderName || record.produceOrderId">
                                    {{ record.produceOrderName || record.produceOrderId }}
                                </span>
                            </a-button>
                            <div class="text-gray-400 text-12 order-id" :title="record.produceOrderId">
                                {{ record.produceOrderId }}
                            </div>
                        </template>
                        <span v-else>--</span>
                    </template>
                    <template v-else-if="column.key === 'type'">
                        <a-tag :color="record.type === 1 ? 'success' : 'error'" v-if="record.type">
                            {{ record.type === 1 ? '开通' : '关闭' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'targetCount'">
                        <a-button type="link" size="small" class="p-0" @click="handleDetail(record)">
                            <template #icon><EyeOutlined /></template>{{ record.targetCount }}
                        </a-button>
                        <div v-if="record.type === 1" class="text-12 mt-2">
                            <div style="color: #67c23a">已开通 {{ record.activeCount ?? 0 }}</div>
                            <div style="color: #409eff">待开通 {{ record.pendingCount ?? 0 }}</div>
                            <div style="color: #909399">失败 {{ record.failedCount ?? 0 }}</div>
                            <div style="color: #d46b08">已取消 {{ record.cancelledCount ?? 0 }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button v-hasPermi="'package:gift:cancelOpen'" v-if="canCancel(record)" type="link" danger size="small" class="p-0"
                            :loading="cancelingId === record.id" @click="handleCancelOpen(record)">
                            取消开通
                        </a-button>
                        <span v-else>--</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ record.createdAt ? new Date(record.createdAt * 1000).toLocaleString() : '-' }}
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无赠送记录" />
                </template>
            </a-table>
        </a-card>

        <!-- 赠送套餐弹窗 -->
        <GiftDialog v-model:show="giftDialogShow"
          :default-order-id="giftOrder.orderId"
          :default-order-name="giftOrder.orderName"
          :default-license-count="giftOrder.licenseCount"
          :default-company-id="giftOrder.companyId"
          @success="handleGiftSuccess" />

        <!-- 关闭套餐抽屉 -->
        <GiftCloseDrawer v-model:show="closeDrawerShow" @success="handleCloseSuccess" />

        <!-- 开通详情弹窗 -->
        <GiftDetailDialog v-model:show="detailShow" :row="detailRow" @success="handleDetailSuccess" />
    </hmContainer>
</template>

<style scoped>
.search-form {
    display: flex;
    flex-wrap: wrap;
    row-gap: 12px;
    column-gap: 8px;
}

.search-form :deep(.ant-form-item) {
    margin-bottom: 0;
}

/* 来源工单名称过长时省略，避免撑破单元格 */
.order-link {
    display: flex;
    width: 100%;
    min-width: 0;
}

.order-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.order-id {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
</style>
