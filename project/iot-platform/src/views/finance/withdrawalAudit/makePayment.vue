<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { withdrawAudit } from '@/api/finance/index.js'
import { fen2yuan } from '@/utils/index.js'
import uploadImage from '@/components/upload/uploadImage.vue'

const { message } = App.useApp()

const show = defineModel()
const props = defineProps({ tableRow: { type: Object, default: () => ({}) } })
const emit = defineEmits(['success'])

const formRef = ref()
const uploadImageRef = ref()
const submitting = ref(false)

function formatCurrency(currency) {
    if (currency === 'CNY') return '¥'
    if (currency === 'USD') return '$'
    return currency || ''
}

const rules = {
    certificate: {
        required: true,
        validator: (_, __) => {
            const fileList = uploadImageRef.value?.getFileListValue()
            if (fileList && fileList.length > 0) return Promise.resolve()
            else return Promise.reject(new Error('请上传结算凭证'))
        },
        trigger: 'change',
    },
}

async function handleSubmit() {
    try {
        await formRef.value.validate()
    } catch {
        return
    }
    const fileList = uploadImageRef.value.getFileListValue()
    submitting.value = true
    try {
        const res = await withdrawAudit({
            serialNumber: props.tableRow.serialNumber,
            status: 3,
            remittanceVoucher: JSON.stringify(fileList),
        })
        if (res.code === 0) {
            message.success('打款凭证提交成功')
            show.value = false
            emit('success')
        }
    } finally { submitting.value = false }
}
</script>

<template>
    <a-modal v-model:open="show" title="确认打款" :width="500" :mask="{ closable: false }" destroy-on-hidden>
        <div class="mb-16 text-14" style="line-height: 2;">
            <div>提现编号：{{ tableRow?.serialNumber }}</div>
            <div>打款金额：{{ formatCurrency(tableRow?.settleCurrency) }} {{ fen2yuan(tableRow?.settleAmount) }}</div>
            <div>收款账户：{{ tableRow?.withdrawAccount?.accountTitle }} / {{ tableRow?.withdrawAccount?.bankAccount }}</div>
        </div>

        <a-form :model="{ certificate: [] }" :rules="rules" ref="formRef" layout="vertical">
            <a-form-item label="上传结算凭证" name="certificate" required>
                <upload-image :limit="4" ref="uploadImageRef" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认打款</a-button>
        </template>
    </a-modal>
</template>
