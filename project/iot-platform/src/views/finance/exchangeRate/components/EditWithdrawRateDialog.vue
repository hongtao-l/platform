<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { updateWithdrawExchangeRate } from '@/api/finance/index.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({ currentRate: { type: [Number, String], default: '' } })
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const form = ref({ exchangeRate: '' })

const rules = {
    exchangeRate: [
        { required: true, message: '请输入新汇率', trigger: 'blur' },
        { validator: (_, v) => (Number(v) > 0 ? Promise.resolve() : Promise.reject(new Error('汇率必须大于0'))), trigger: 'blur' },
    ],
}

watch(visible, (val) => {
    if (val) form.value.exchangeRate = props.currentRate || ''
})

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const res = await updateWithdrawExchangeRate({ exchangeRate: Number(form.value.exchangeRate) })
        if (res.code === 0) {
            message.success('汇率调整成功')
            visible.value = false
            emit('success')
        }
    } finally { submitting.value = false }
}
</script>

<template>
    <a-modal v-model:open="visible" title="调整提现结算汇率" :width="460" :mask="{ closable: false }" destroy-on-hidden>
        <p class="text-13 mb-16" style="color: #606266;">用于企业收益账户提现时，将美元收益折算为人民币。</p>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="新汇率 (1 USD = ? CNY)" name="exchangeRate">
                <a-input-number v-model:value="form.exchangeRate" :min="0" :precision="4" class="w-full" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="success" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认调整</a-button>
        </template>
    </a-modal>
</template>
