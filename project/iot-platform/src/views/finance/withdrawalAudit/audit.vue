<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { withdrawAudit } from '@/api/finance/index.js'
import { fen2yuan } from '@/utils/index.js'
import { CloseOutlined ,CheckOutlined} from '@antdv-next/icons'

const { message } = App.useApp()

const show = defineModel()
const props = defineProps({ row: { type: Object, default: () => ({}) } })
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const form = ref({ status: '2', remark: '' })

const rules = {
    remark: [{ required: true, message: '请输入审核未通过原因', trigger: 'blur' }],
}

const statusOptions = [
    { label: '审核通过', value: '2' },
    { label: '审核未通过', value: '1' },
]

watch(show, (val) => {
    if (val) {
        form.value = { status: '2', remark: '' }
    }
})

function formatCurrency(currency) {
    if (currency === 'CNY') return '¥'
    if (currency === 'USD') return '$'
    return currency || ''
}

async function handleSubmit() {
    if (form.value.status === '1') {
        try {
            await formRef.value.validate()
        } catch {
            return
        }
    }
    submitting.value = true
    try {
        const res = await withdrawAudit({
            serialNumber: props.row.serialNumber,
            status: Number(form.value.status),
            auditReason: form.value.remark || '',
            remittanceVoucher: JSON.stringify([]),
        })
        if (res.code === 0) {
            message.success('审核成功')
            show.value = false
            emit('success')
        }
    } finally { submitting.value = false }
}
</script>

<template>
    <a-modal title="提现审核" v-model:open="show" :width="500" :mask="{ closable: false }" destroy-on-hidden>
        <div class="mb-16 text-14" style="line-height: 2;">
            <div>提现编号：{{ row?.serialNumber }}</div>
            <div>申请企业：{{ row?.companyName }}</div>
            <div>提现金额：{{ formatCurrency(row?.settleCurrency) }} {{ fen2yuan(row?.settleAmount) }}</div>
        </div>

        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="审核结果" required>
                <a-select v-model:value="form.status" style="width: 100%" :options="statusOptions" />
            </a-form-item>

            <a-alert v-if="form.status === '2'" type="info" show-icon :closable="false" class="mb-16"
                title="审核通过后，请尽快完成打款并上传结算凭证。" />

            <a-form-item v-if="form.status === '1'" label="原因" name="remark" required>
                <a-textarea v-model:value="form.remark" :rows="3" placeholder="请认真填写审核未通过原因" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认</a-button>
        </template>
    </a-modal>
</template>
