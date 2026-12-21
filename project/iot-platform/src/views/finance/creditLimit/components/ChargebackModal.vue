<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { createChargeback } from '@/api/finance/index.js'
import { fen2yuan } from '@/utils/index.js'

const visible = defineModel({ default: false })
const props = defineProps({
    companyId: { type: String, default: '' },
    companyName: { type: String, default: '' },
    currentBalance: { type: Number, default: 0 },
})
const emit = defineEmits(['success'])

const { message, modal } = App.useApp()

const formRef = ref(null)
const submitting = ref(false)
const form = ref({
    direction: 1,
    amount: null,
    reason: '',
})

const directionOptions = [
    { label: '冲入正数', value: 1 },
    { label: '冲入负数', value: 2 },
]

const rules = {
    amount: [{ required: true, message: '请输入冲账金额', trigger: 'blur' }],
    reason: [{ required: true, message: '请输入冲账原因', trigger: 'blur' }],
}

watch(visible, (val) => {
    if (val) {
        form.value = { direction: 1, amount: null, reason: '' }
        formRef.value?.clearValidate()
    }
})

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }

    modal.confirm({
        title: '确认冲账',
        content: `确认对 ${props.companyName || ''} 进行冲账操作？\n方向：${form.value.direction === 1 ? '冲入正数' : '冲入负数'}\n金额：¥${form.value.amount}`,
        okText: '确认',
        cancelText: '取消',
        onOk: async () => {
            submitting.value = true
            try {
                const res = await createChargeback({
                    companyId: props.companyId,
                    direction: form.value.direction,
                    amount: Math.round(form.value.amount * 100),
                    reason: form.value.reason,
                })
                if (res.code === 0) {
                    message.success('冲账成功')
                    emit('success')
                }
            } finally {
                submitting.value = false
            }
        },
    })
}
</script>

<template>
    <a-modal v-model:open="visible" title="发起冲账" width="500px" :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '80px' }">
            <a-form-item label="企业名称">
                <a-input :value="companyName" disabled />
            </a-form-item>
            <a-form-item label="当前余额">
                <a-input :value="'¥' + fen2yuan(currentBalance)" disabled />
            </a-form-item>
            <a-form-item label="方向" name="direction">
                <a-radio-group v-model:value="form.direction" :options="directionOptions" option-type="button" />
            </a-form-item>
            <a-form-item label="金额" name="amount">
                <a-input-number v-model:value="form.amount" :min="0.01" :precision="2" :controls="false"
                    style="width: 100%" placeholder="请输入冲账金额">
                    <template #prefix>¥</template>
                </a-input-number>
            </a-form-item>
            <a-form-item label="原因" name="reason">
                <a-textarea v-model:value="form.reason" :rows="3" placeholder="请输入冲账原因" :maxlength="500"
                    show-count />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit">
                <template #icon><CheckOutlined /></template>确认冲账
            </a-button>
        </template>
    </a-modal>
</template>
