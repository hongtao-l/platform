<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CheckCircleFilled, ReloadOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { confirmCommissionBill } from '@/api/finance/index.js'

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
    row: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)

// 1=确认出账, 2=重新出账
const action = ref(1)
const reason = ref('')

const settleHint = computed(() => {
    const r = props.row
    if (!r) return ''
    return r.paymentMethod === 2
        ? '本期结算为《企业收益账户》余额增加！'
        : '本期结算为《企业消费账户》余额支出！'
})

const rules = computed(() => ({
    action: [{ required: true, message: '请选择确认操作', trigger: 'change' }],
    reason: action.value === 2
        ? [{ required: true, message: '请输入重新出账原因', trigger: 'blur' }]
        : [],
}))

const actionOptions = [
    { value: 1, label: '确认出账', icon: CheckCircleFilled, color: '#67c23a' },
    { value: 2, label: '重新出账', icon: ReloadOutlined, color: '#e6a23c' },
]

const billItems = computed(() => [
    { key: 'serialNumber', label: '账单编号', span: 2, content: props.row.serialNumber },
    { key: 'companyName', label: '企业', content: props.row.companyName },
    { key: 'date', label: '账单周期', content: props.row.date },
    { key: 'orderCount', label: '订单笔数', content: `${props.row.orderCount ?? 0} 笔` },
])

watch(visible, (val) => {
    if (val && props.row) {
        action.value = 1
        reason.value = ''
    }
})

async function handleSubmit() {
    try {
        await formRef.value.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const payload = {
            id: props.row.billId || props.row.id,
            status: action.value === 1 ? 3 : 2,
            againBillReason: "",
        }
        if (action.value === 2) {
            payload.againBillReason = reason.value
        }
        const res = await confirmCommissionBill(payload)
        if (res.code === 0) {
            message.success(action.value === 1 ? '确认出账成功' : '重新出账已发起')
            visible.value = false
            emit('success')
        }
    } finally { submitting.value = false }
}
</script>

<template>
    <a-modal v-model:open="visible" title="确认出账" :width="560" :mask="{ closable: false }" destroy-on-hidden>
        <a-alert :title="settleHint" type="success" :closable="false" show-icon class="mb-20" />

        <a-descriptions :column="2" bordered class="mb-20" :items="billItems" />

        <a-form ref="formRef" :model="{ action, reason }" :rules="rules" layout="vertical">
            <a-form-item label="确认操作" name="action" required>
                <a-select v-model:value="action" style="width: 100%" :options="actionOptions">
                    <template #optionRender="{ option }">
                        <span class="inline-flex items-center gap-4">
                            <component :is="option.data.icon" :style="{ color: option.data.color }" />
                            <span>{{ option.data.label }}</span>
                        </span>
                    </template>
                </a-select>
            </a-form-item>

            <!-- 重新出账：原因 -->
            <template v-if="action === 2">
                <a-form-item label="重新出账原因" name="reason" required>
                    <a-textarea v-model:value="reason" :rows="4" maxlength="200" show-count placeholder="请输入重新出账原因" />
                </a-form-item>
            </template>
        </a-form>

        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认出账</a-button>
        </template>
    </a-modal>
</template>
