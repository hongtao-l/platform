<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { corporateTransferUpdate } from '@/api/finance/index.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({ data: { type: Object, default: null } })
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const form = ref({ accountTitle: '', bankTitle: '', bankCode: '', bankAccount: '' })

const rules = {
    accountTitle: [{ required: true, message: '请输入收款户名', trigger: 'blur' }],
    bankTitle: [{ required: true, message: '请输入收款银行', trigger: 'blur' }],
    bankCode: [{ required: true, message: '请输入开户行号', trigger: 'blur' }],
    bankAccount: [{ required: true, message: '请输入银行账号', trigger: 'blur' }],
}

watch(visible, (val) => {
    if (val && props.data) {
        form.value = {
            accountTitle: props.data.accountTitle || '',
            bankTitle: props.data.bankTitle || '',
            bankCode: props.data.bankCode || '',
            bankAccount: props.data.bankAccount || '',
        }
    }
})

async function handleSubmit() {
    if (!formRef.value) return
    try {
        await formRef.value.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const res = await corporateTransferUpdate(form.value)
        if (res.code === 0) {
            message.success('保存成功')
            visible.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="visible" title="配置对公收款账户" :width="520" :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="收款户名" name="accountTitle">
                <a-input v-model:value="form.accountTitle" placeholder="请输入收款户名" />
            </a-form-item>
            <a-form-item label="收款银行" name="bankTitle">
                <a-input v-model:value="form.bankTitle" placeholder="请输入收款银行" />
            </a-form-item>
            <a-form-item label="开户行号" name="bankCode">
                <a-input v-model:value="form.bankCode" placeholder="请输入开户行号" />
            </a-form-item>
            <a-form-item label="银行账号" name="bankAccount">
                <a-input v-model:value="form.bankAccount" placeholder="请输入银行账号" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>保存</a-button>
        </template>
    </a-modal>
</template>
