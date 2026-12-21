<script setup>
import { CloseOutlined, EditOutlined, SaveOutlined } from '@antdv-next/icons'

import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { getBusinessRuleDetail, updateBusinessRule, savePaymentFee } from '@/api/share/businessRule.js'

const { message } = App.useApp()

const props = defineProps({
    ruleId: { type: Number, required: true },
    // 平台管理账号所选企业；企业账号为空
    companyId: { type: String, default: '' },
    readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['updated'])

const loading = ref(false)
const rule = ref({})
const feeList = ref([])
const modalShow = ref(false)
const modalSubmitting = ref(false)
const modalFormRef = ref()

// Modal form
const form = reactive({
    ruleName: '',
    isDeductPackageBase: 1,
    isPackageBaseDiscount: 1,
    packageBaseDiscountRate: 100,
    fees: [],
})

// 支付通道费率表格列（bodyCell 由模板 #bodyCell slot 渲染）
const feeColumns = [
    { key: 'channelName', title: '支付通道', dataIndex: 'channelName', width: 180 },
    { key: 'feeRate', title: '手续费比例', width: 140 },
    { key: 'fixedFeeCny', title: '额外扣除CNY', width: 150, align: 'center' },
    { key: 'fixedFeeUsd', title: '额外扣除USD', width: 150, align: 'center' },
]

async function loadData() {
    loading.value = true
    try {
        const res = await getBusinessRuleDetail(props.ruleId)
        if (res.code === 0) {
            rule.value = res.data
            // Parse payment channel fees
            try {
                feeList.value = (JSON.parse(res.data.paymentChannelFees || '[]') || [])
                    .map(f => ({ fixedFeeCny: 0, fixedFeeUsd: 0, ...f }))
            } catch {
                feeList.value = []
            }
        }
    } finally {
        loading.value = false
    }
}

// ---- Display mode text helpers ----

const floorPriceText = computed(() => {
    if (!rule.value.isDeductPackageBase) return '不扣除'
    if (rule.value.isPackageBaseDiscount && rule.value.packageBaseDiscountRate < 100) {
        return `扣除，打折${rule.value.packageBaseDiscountRate}%`
    }
    return '扣除，不打折'
})

const paymentFeeText = computed(() => {
    if (!feeList.value.length) return '未配置'
    return feeList.value.map(f => {
        let text = `${f.channelName}: ${f.feeRate}%`
        const fixedParts = []
        if (f.fixedFeeUsd > 0) fixedParts.push(`${(f.fixedFeeUsd / 100).toFixed(2)}USD`)
        if (f.fixedFeeCny > 0) fixedParts.push(`${(f.fixedFeeCny / 100).toFixed(2)}CNY`)
        if (fixedParts.length > 0) text += ` + ${fixedParts.join('/')}`
        return text
    }).join('，')
})

// ---- Edit Modal ----

function openModal() {
    form.ruleName = rule.value.ruleName || ''
    form.isDeductPackageBase = rule.value.isDeductPackageBase
    form.isPackageBaseDiscount = rule.value.isPackageBaseDiscount
    form.packageBaseDiscountRate = rule.value.packageBaseDiscountRate
    // Deep copy fee list for editing
    form.fees = feeList.value.map(f => ({ fixedFeeCny: 0, fixedFeeUsd: 0, ...f }))
    modalShow.value = true
}

async function onModalSave() {
    if (!form.ruleName.trim()) {
        message.warning('请输入规则名称')
        return
    }
    if (form.isPackageBaseDiscount && form.packageBaseDiscountRate <= 0) {
        message.warning('折扣率必须大于0')
        return
    }
    // Validate fees
    for (const f of form.fees) {
        if (f.feeRate < 0) {
            message.warning(`${f.channelName} 手续费率不能为负数`)
            return
        }
    }

    modalSubmitting.value = true
    try {
        // Update rule name + floor price config
        await updateBusinessRule({
            id: props.ruleId,
            companyId: props.companyId || undefined,
            isDeductPackageBase: form.isDeductPackageBase,
            isPackageBaseDiscount: form.isPackageBaseDiscount,
            packageBaseDiscountRate: form.packageBaseDiscountRate,
        })

        // Save payment channel fees
        await savePaymentFee({
            ruleId: props.ruleId,
            companyId: props.companyId || undefined,
            fees: form.fees,
        })

        message.success('规则已保存')
        modalShow.value = false
        await loadData()
        emit('updated')
    } finally {
        modalSubmitting.value = false
    }
}

watch(() => props.ruleId, loadData, { immediate: true })
</script>

<template>
    <!-- 展示态 Card -->
    <a-card :loading="loading" variant="borderless" class="detail-card" :styles="{ body: { padding: '16px 20px' } }">
        <template #title>
            <div class="flex items-center justify-between">
                <span class="text-15 font-600">{{ rule.ruleName }}</span>
                <a-button v-if="!readonly" size="small" @click="openModal"><template #icon><EditOutlined /></template>修改</a-button>
            </div>
        </template>

        <div class="text-lines">
            <div class="text-line">
                <span class="text-label">扣除套餐服务底价：</span>
                <span>{{ floorPriceText }}</span>
            </div>
            <div class="text-line">
                <span class="text-label">支付通道费率：</span>
                <span>{{ paymentFeeText }}</span>
            </div>
        </div>
    </a-card>

    <!-- 编辑 Modal -->
    <a-modal v-model:open="modalShow" title="修改商务规则" :width="900" :closable="false" destroy-on-hidden>
        <a-form ref="modalFormRef" :model="form" :label-col="{ flex: '130px' }">
            <!-- 规则名称 -->
            <a-form-item label="规则名称" name="ruleName" required>
                <a-input v-model:value="form.ruleName" placeholder="请输入规则名称" :maxlength="100" />
            </a-form-item>

            <!-- 扣除套餐服务底价 -->
            <a-form-item label="扣除套餐服务底价">
                <a-switch v-model:checked="form.isDeductPackageBase" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
            <a-form-item v-if="form.isDeductPackageBase" label="设置底价折扣">
                <a-switch v-model:checked="form.isPackageBaseDiscount" :checked-value="1" :un-checked-value="0" />
                <template v-if="form.isPackageBaseDiscount">
                    <a-input-number v-model:value="form.packageBaseDiscountRate" :min="0.01" :max="100" :precision="2"
                        class="ml-12" style="width: 120px" />
                    <span class="ml-4 text-gray-500">%</span>
                </template>
            </a-form-item>

            <!-- 支付通道费率 -->
            <a-divider title-placement="start">
                <span class="text-13 font-600 text-gray-600">支付通道费率</span>
            </a-divider>
            <a-table :data-source="form.fees" :columns="feeColumns" bordered size="small" :pagination="false"
                :scroll="{ y: 300 }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'feeRate'">
                        <a-input-number v-model:value="record.feeRate" :min="0" :max="100" :precision="2" size="small"
                            style="width: 100px" />
                        <span class="ml-4 text-gray-500">%</span>
                    </template>
                    <template v-else-if="column.key === 'fixedFeeCny'">
                        <a-input-number :value="record.fixedFeeCny / 100"
                            @update:value="val => record.fixedFeeCny = Math.round((val || 0) * 100)"
                            :min="0" :precision="2" size="small" style="width: 100px" placeholder="0.00" />
                        <span class="ml-4 text-gray-500">元</span>
                    </template>
                    <template v-else-if="column.key === 'fixedFeeUsd'">
                        <a-input-number :value="record.fixedFeeUsd / 100"
                            @update:value="val => record.fixedFeeUsd = Math.round((val || 0) * 100)"
                            :min="0" :precision="2" size="small" style="width: 100px" placeholder="0.00" />
                        <span class="ml-4 text-gray-500">美元</span>
                    </template>
                </template>
            </a-table>
        </a-form>

        <template #footer>
            <a-space size="small">
                <a-button @click="modalShow = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="modalSubmitting" @click="onModalSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<style scoped>
.detail-card {
    flex-shrink: 0;
}

.text-lines {
    font-size: 14px;
    line-height: 2;
}

.text-line {
    display: flex;
}

.text-label {
    color: #909399;
    flex-shrink: 0;
}
</style>
