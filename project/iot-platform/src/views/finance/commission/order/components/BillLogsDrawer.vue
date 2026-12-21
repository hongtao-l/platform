<script setup>
import { ref, computed, watch } from 'vue'
import { fmtUnix } from '@/utils/index.js'
import { getCommissionBillLogs } from '@/api/finance/index.js'
import SystemBillStep from './stapComponent/SystemBillStep.vue'
import RebillStep from './stapComponent/RebillStep.vue'
import ManualConfirmStep from './stapComponent/ManualConfirmStep.vue'

const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
    row: { type: Object, default: () => ({}) },
})

const billId = computed(() => props.row?.id || '')
const paymentMethod = computed(() => props.row?.paymentMethod ?? 1)

// status → 组件映射
const stepComponentMap = { 1: SystemBillStep, 2: RebillStep, 3: ManualConfirmStep }
// status → 标题 & 圆点颜色
const stepMeta = {
    1: { title: '系统出账', color: '#409eff' },
    2: { title: '重新出账', color: '#f56c6c' },
    3: { title: '人工审核 - 确认出账', color: '#67c23a' },
}

const logs = ref([])
const loading = ref(false)

const settleHint = computed(() => {
    return paymentMethod.value === 2
        ? '本期结算为《企业收益账户》余额增加！'
        : '本期结算为《企业消费账户》余额支出！'
})

async function loadLogs() {
    if (!billId.value) return
    loading.value = true
    try {
        const res = await getCommissionBillLogs(billId.value)
        if (res.code === 0) logs.value = res.data?.list || res.data || []
    } finally { loading.value = false }
}

watch(visible, (val) => {
    if (val && billId.value) { logs.value = []; loadLogs() }
})
</script>

<template>
    <a-drawer v-model:open="visible" title="操作记录" :size="800" destroy-on-hidden>
        <a-spin :spinning="loading">
            <a-alert :title="settleHint" type="success" :closable="false" show-icon class="mb-20" />
            <div v-for="(log, index) in logs" :key="index" class="log-item">
                <div class="log-header">
                    <span class="log-dot" :style="{ background: stepMeta[log.status]?.color || '#409eff' }" />
                    <span class="log-title font-600" :style="{ color: stepMeta[log.status]?.color || '#409eff' }">
                        {{ stepMeta[log.status]?.title || log.status }}
                    </span>
                    <span class="text-12 color-#999 ml-12">{{ fmtUnix(log.createdAt) }}</span>
                </div>
                <div class="log-body">
                    <component :is="stepComponentMap[log.status]" :log="log" />
                </div>
            </div>
            <a-empty v-if="!loading && !logs.length" description="暂无操作记录" />
        </a-spin>
    </a-drawer>
</template>

<style scoped>
.log-item { position: relative; padding-left: 20px; margin-bottom: 24px; }
.log-item::before { content: ''; position: absolute; left: 5px; top: 14px; bottom: -24px; width: 1px; background: #dcdfe6; }
.log-item:last-child::before { display: none; }
.log-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 8px; vertical-align: middle; position: relative; left: -20px; margin-right: -12px; }
.log-header { margin-bottom: 12px; line-height: 20px; }
.log-body { padding-left: 4px; }
</style>
