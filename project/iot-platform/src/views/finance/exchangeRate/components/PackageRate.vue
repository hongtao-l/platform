<script setup>
import { ref, computed } from 'vue'
import { ClockCircleOutlined, EditOutlined } from '@antdv-next/icons'
import { getPackageExchangeRate, getPackageExchangeRateLogList } from '@/api/finance/index.js'
import { fmtUnix } from '@/utils/index.js'
import EditPackageRateDialog from './EditPackageRateDialog.vue'

const rate = ref('')
const rateLoading = ref(false)
async function loadRate() {
    rateLoading.value = true
    try {
        const res = await getPackageExchangeRate()
        if (res.code === 0) rate.value = res.data?.exchangeRate ?? ''
    } finally { rateLoading.value = false }
}

const logLoading = ref(false)
const logList = ref([])
const logPage = ref(1)
const logPageSize = ref(10)
const logTotal = ref(0)
async function loadLog() {
    logLoading.value = true
    try {
        const res = await getPackageExchangeRateLogList({ page: logPage.value, pageSize: logPageSize.value })
        if (res.code === 0) {
            logList.value = res.data?.list || []
            logTotal.value = res.data?.page?.totalCount || 0
        }
    } finally { logLoading.value = false }
}

const editVisible = ref(false)
function onSuccess() { loadRate(); loadLog() }

const tablePagination = computed(() => ({
    current: logPage.value,
    pageSize: logPageSize.value,
    total: logTotal.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
}))

function handleTableChange(pager) {
    logPage.value = pager.current
    logPageSize.value = pager.pageSize
    loadLog()
}

const logColumns = [
    { title: '生效时间', key: 'createdAt', width: 160 },
    { title: '汇率值', key: 'exchangeRate', width: 80, align: 'center' },
    { title: '操作人', dataIndex: 'operateUser', key: 'operateUser', width: 80, align: 'center' },
]

loadRate(); loadLog()
</script>

<template>
    <a-card variant="borderless">
        <div class="flex gap-24 items-start">
            <div class="flex-1">
                <div class="font-600 text-16 mb-12">套餐底价汇率</div>
                <a-alert type="info" show-icon :closable="false" class="mb-20">
                    <template #description>
                        <div class="text-13" style="line-height: 1.8; color: #606266;">
                            企业创建套餐对用户进行售卖或赠送，需向平台支付套餐底价。海外套餐（美元）需此汇率转化为人民币结算。
                            <div style="color: #409eff; margin-top: 4px;">此汇率值越大意味着企业向平台支付的人民币越多（平台盈利越大），反之企业支出小。</div>
                        </div>
                    </template>
                </a-alert>
                <a-spin :spinning="rateLoading">
                    <div class="rate-display">
                        <div class="rate-item"><div class="rate-label">美元 (USD)</div><div class="rate-value">1</div></div>
                        <div class="rate-arrow">⇌</div>
                        <div class="rate-item"><div class="rate-label">人民币 (CNY)</div><div class="rate-value color-blue">{{ rate || '-' }}</div></div>
                    </div>
                </a-spin>
                <a-button type="primary" @click="editVisible = true"><template #icon><EditOutlined /></template>调整当前汇率</a-button>
            </div>
            <div style="width: 420px; flex-shrink: 0;">
                <div class="flex items-center gap-6 mb-12">
                    <ClockCircleOutlined />
                    <span class="font-600 text-15">底价汇率变更记录</span>
                </div>
                <a-table :data-source="logList" bordered :loading="logLoading" size="small" :columns="logColumns"
                    row-key="id" :pagination="tablePagination" @change="handleTableChange">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'createdAt'">{{ fmtUnix(record.createdAt) }}</template>
                        <template v-else-if="column.key === 'exchangeRate'">
                            <span class="color-blue">{{ record.exchangeRate }}</span>
                        </template>
                    </template>
                </a-table>
            </div>
        </div>
        <EditPackageRateDialog v-model="editVisible" :current-rate="rate" @success="onSuccess" />
    </a-card>
</template>

<style scoped>
.rate-display { display: flex; align-items: center; justify-content: center; gap: 32px; padding: 32px 0; }
.rate-item { text-align: center; }
.rate-label { font-size: 13px; color: #909399; margin-bottom: 8px; }
.rate-value { font-size: 36px; font-weight: 700; color: #303133; }
.color-blue { color: #409eff; }
.rate-arrow { font-size: 24px; color: #c0c4cc; }
</style>
