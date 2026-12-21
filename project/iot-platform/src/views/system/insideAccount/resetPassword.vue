<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { updateSubAccount } from '@/api/system/insideAccount.js'

const { message } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    userId: { type: [Number, String], default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const loading = ref(false)
const form = reactive({ password: '' })

const rules = {
    password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
    ],
}

// 打开时初始化
watch(show, (val) => { if (val) { form.password = '' } })

async function handleSubmit() {
    await formRef.value?.validate()
    loading.value = true
    try {
        const res = await updateSubAccount({
            id: props.userId,
            password: form.password,
        })
        if (res?.code === 0) {
            message.success('密码修改成功')
            show.value = false
            emit('success')
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="show" title="修改密码" width="450px" :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 5 }" :disabled="loading">
            <a-form-item label="新密码" name="password">
                <a-input-password v-model:value="form.password" placeholder="请输入新密码" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="show = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" @click="handleSubmit" :loading="loading"><template #icon><CheckOutlined /></template>确定</a-button>
        </template>
    </a-modal>
</template>
