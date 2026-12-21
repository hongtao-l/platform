<template>
    <a-drawer v-model:open="visible" :size="760" title="用量查询" destroy-on-hidden>
        <a-spin :spinning="loading">
            <div class="usage-iccid">
                <span class="usage-iccid-label">ICCID：</span>
                <span>{{ detail?.iccid || record?.iccid || '-' }}</span>
            </div>

            <a-row :gutter="12" class="mb-16">
                <a-col :span="8">
                    <div class="stat-card">
                        <div class="stat-label">总消耗</div>
                        <div class="stat-value">{{ formatMb(detail?.usedTotalMb) }}</div>
                    </div>
                </a-col>
                <a-col :span="8">
                    <div class="stat-card">
                        <div class="stat-label">流量余额</div>
                        <div class="stat-value">{{ formatBalanceMb(detail?.balanceMb, detail?.unlimited) }}</div>
                    </div>
                </a-col>
                <a-col :span="8">
                    <div class="stat-card">
                        <div class="stat-label">最后更新时间</div>
                        <div class="stat-value stat-value--time">{{ formatTime(detail?.lastQueryAt) }}</div>
                    </div>
                </a-col>
            </a-row>

            <a-divider title-placement="start">每日用量</a-divider>
            <a-table :data-source="dailyList" :columns="dailyColumns" bordered row-key="date" :pagination="false"
                :scroll="{ x: 320 }">
                <template #bodyCell="{ column, record: row }">
                    <template v-if="column.key === 'usedMb'">
                        {{ formatMb(row.usedMb) }}
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无用量数据" />
                </template>
            </a-table>
        </a-spin>

        <template #footer>
            <div class="flex justify-end">
                <a-button @click="visible = false">
                    <template #icon>
                        <CloseOutlined />
                    </template>关闭
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { CloseOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getFlowCardUsage } from '@/api/4G/index.js'
import { formatBalanceMb } from './remainingDisplay.js'

const props = defineProps({
    record: { type: Object, default: null },
})
const visible = defineModel('open', { type: Boolean, default: false })

const loading = ref(false)
const detail = ref(null)

const dailyColumns = [
    { title: '日期', dataIndex: 'date', key: 'date', width: 160 },
    { title: '当日消耗', key: 'usedMb', width: 160 },
]

const dailyList = computed(() => detail.value?.daily || [])

// MB → GB；每日用量恒为非负，余额展示统一走 remainingDisplay.formatBalanceMb
function formatMb(mb) {
    if (mb === null || mb === undefined || mb === '') return '-'
    const value = Number(mb)
    if (!Number.isFinite(value)) return '-'
    return `${(value / 1024).toFixed(2)} GB`
}

function formatTime(ts) {
    const value = Number(ts)
    if (!Number.isFinite(value) || value <= 0) return '-'
    return dayjs(value * 1000).format('YYYY-MM-DD HH:mm:ss')
}

async function getDetail() {
    if (!props.record?.id) return
    loading.value = true
    try {
        const res = await getFlowCardUsage(props.record.id)
        if (res.code === 0) detail.value = res.data || null
    } finally {
        loading.value = false
    }
}

watch(visible, (val) => {
    if (!val) return
    detail.value = null
    getDetail()
})
</script>

<style scoped>
.usage-iccid {
    margin-bottom: 16px;
    padding: 12px 16px;
    border: 1px solid #eef0f4;
    border-radius: 6px;
    background: #fafbfc;
    font-size: 14px;
    color: #303133;
}

.usage-iccid-label {
    color: #909399;
}

.stat-card {
    padding: 16px;
    border: 1px solid #eef0f4;
    border-radius: 6px;
    background: #fafbfc;
}

.stat-label {
    font-size: 13px;
    color: #909399;
}

.stat-value {
    margin-top: 6px;
    font-size: 20px;
    font-weight: 600;
    color: #303133;
}

.stat-value--time {
    font-size: 14px;
    font-weight: 500;
}
</style>
