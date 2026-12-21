<script setup>
/**
 * 重置账号密码弹窗
 *
 * 注意：失败分支必须显式提示，不得静默吞掉错误。
 */
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { resetSubAccountPassword } from '@/api/system/insideAccount.js'

const { message } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
    account: { type: Object, default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const loading = ref(false)
const form = reactive({
    password: '',
    confirmPassword: '',
})

const accountLabel = computed(() => props.account?.name || props.account?.username || '')

function validateConfirmPassword(rule, value) {
    if (!value) return Promise.reject('请再次输入新密码')
    if (value !== form.password) return Promise.reject('两次输入的密码不一致')
    return Promise.resolve()
}

const rules = {
    password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
    ],
    confirmPassword: [{ validator: validateConfirmPassword, trigger: 'blur' }],
}

function resetForm() {
    form.password = ''
    form.confirmPassword = ''
    formRef.value?.clearValidate()
}

// 打开时初始化：统一 watch(open)，不使用弹窗动画回调或 open 的 update 事件做初始化
watch(open, (val) => {
    if (val) handleOpen()
    else resetForm()
})

function handleOpen() {
    resetForm()
}

async function handleSubmit() {
    if (!props.account?.id) {
        message.warning('账号信息缺失，请关闭后重试')
        return
    }
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    loading.value = true
    try {
        const res = await resetSubAccountPassword({
            id: props.account.id,
            password: form.password,
        })
        if (res?.code === 0) {
            message.success('密码重置成功')
            open.value = false
            emit('success')
        } else {
            message.error(res?.msg || '重置密码失败')
        }
    } catch (err) {
        message.error(err?.msg || '重置密码失败')
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="open" :title="`重置密码${accountLabel ? ' - ' + accountLabel : ''}`" :width="450"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="loading">
            <a-form-item label="登录账号">
                <span>{{ account?.username || '-' }}</span>
            </a-form-item>
            <a-form-item label="新密码" name="password" required>
                <a-input-password v-model:value="form.password" placeholder="请输入新密码" />
            </a-form-item>
            <a-form-item label="确认密码" name="confirmPassword" required>
                <a-input-password v-model:value="form.confirmPassword" placeholder="请再次输入新密码" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="open = false" :disabled="loading">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="loading" @click="handleSubmit">
                <template #icon><CheckOutlined /></template>确定
            </a-button>
        </template>
    </a-modal>
</template>
