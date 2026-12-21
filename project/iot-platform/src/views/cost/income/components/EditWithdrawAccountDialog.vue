<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { updateAccountWithdraw } from '@/api/fund/index.js'

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
    account: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['success'])

const formRef = ref()
const saving = ref(false)
const form = ref({ accountTitle: '', bankTitle: '', bankCode: '', bankAccount: '' })

const rules = {
    accountTitle: [{ required: true, message: '请输入账户名', trigger: 'blur' }],
    bankTitle: [{ required: true, message: '请输入开户银行名称', trigger: 'blur' }],
    bankCode: [{ required: true, message: '请输入开户银行行号', trigger: 'blur' }],
    bankAccount: [{ required: true, message: '请输入开户银行账号', trigger: 'blur' }],
}

watch(visible, (val) => {
    if (val) {
        form.value = {
            accountTitle: props.account.accountTitle || '',
            bankTitle: props.account.bankTitle || '',
            bankCode: props.account.bankCode || '',
            bankAccount: props.account.bankAccount || '',
        }
    }
})

async function handleSave() {
    try {
        await formRef.value.validate()
    } catch { return }
    saving.value = true
    try {
        const res = await updateAccountWithdraw(form.value)
        if (res.code === 0) {
            message.success('提现账户修改成功')
            visible.value = false
            emit('success')
        }
    } catch (e) { /* 拦截器已弹错误 */ } finally { saving.value = false }
}
</script>

<template>
    <a-modal v-model:open="visible" title="修改提现账户" :width="480" :mask="{ closable: false }" destroy-on-hidden>
        <a-form :model="form" :rules="rules" ref="formRef" layout="vertical">
            <a-form-item label="账户名" name="accountTitle">
                <a-input v-model:value="form.accountTitle" placeholder="请输入银行账户户名" />
            </a-form-item>
            <a-form-item label="开户银行名称" name="bankTitle">
                <a-input v-model:value="form.bankTitle" placeholder="请输入开户银行名称" />
            </a-form-item>
            <a-form-item label="开户银行行号" name="bankCode">
                <a-input v-model:value="form.bankCode" placeholder="请输入开户银行行号" />
            </a-form-item>
            <a-form-item label="开户银行账号" name="bankAccount">
                <a-input v-model:value="form.bankAccount" placeholder="请输入银行账号" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="saving" @click="handleSave">
                <template #icon><CheckOutlined /></template>保存
            </a-button>
        </template>
    </a-modal>
</template>
