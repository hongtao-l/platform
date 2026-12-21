<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { onlinePayAdd, onlinePayUpdate } from '@/api/finance/index.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({ editData: { type: Object, default: null } })
const emit = defineEmits(['success'])

const isEdit = computed(() => !!props.editData?.id)
const formRef = ref()
const submitting = ref(false)

const channelOptions = [
    { label: '支付宝', value: 1 },
    { label: '微信', value: 2 },
]

const defaultForm = () => ({
    payChannel: 1,
    title: '',
    // 支付宝
    appId: '',
    publicKey: '',
    privateKey: '',
    // 微信
    merchantId: '',
    appid: '',
    clientSecret: '',
    planId: '',
})

const form = ref(defaultForm())

const rules = {
    payChannel: [{ required: true, message: '请选择支付渠道', trigger: 'change' }],
    title: [{ required: true, message: '请输入账户名称', trigger: 'blur' }],
}

function parseEditData(data) {
    const f = defaultForm()
    f.payChannel = data.payChannel || 1
    f.title = data.title || ''
    if (data.payChannelConfig) {
        try {
            const config = typeof data.payChannelConfig === 'string'
                ? JSON.parse(data.payChannelConfig)
                : data.payChannelConfig
            if (f.payChannel === 1) {
                f.appId = config.appId || ''
                f.publicKey = config.publicKey || ''
                f.privateKey = config.privateKey || ''
            } else if (f.payChannel === 2) {
                f.merchantId = config.merchantId || ''
                f.appid = config.appid || ''
                f.clientSecret = config.clientSecret || ''
                f.planId = config.planId || ''
            }
        } catch { /* ignore */ }
    }
    return f
}

watch(visible, (val) => {
    if (val) {
        form.value = props.editData ? parseEditData(props.editData) : defaultForm()
    }
})

function buildPayload() {
    const { payChannel, title } = form.value
    let configObj = {}
    if (payChannel === 1) {
        configObj = { appId: form.value.appId, publicKey: form.value.publicKey, privateKey: form.value.privateKey }
    } else {
        configObj = { merchantId: form.value.merchantId, appid: form.value.appid, clientSecret: form.value.clientSecret, planId: form.value.planId }
    }
    const payload = { title, payChannel, payChannelConfig: JSON.stringify(configObj) }
    if (isEdit.value) payload.id = props.editData.id
    return payload
}

async function handleSubmit() {
    if (!formRef.value) return
    try {
        await formRef.value.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const payload = buildPayload()
        const fn = isEdit.value ? onlinePayUpdate : onlinePayAdd
        const res = await fn(payload)
        if (res.code === 0) {
            message.success(isEdit.value ? '编辑成功' : '新增成功')
            visible.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="visible" :title="isEdit ? '编辑收款账户' : '新增收款账户'" :width="520"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="支付渠道" name="payChannel">
                <a-select v-model:value="form.payChannel" class="w-full" :disabled="isEdit"
                    :options="channelOptions" />
            </a-form-item>
            <a-form-item label="账户名称" name="title">
                <a-input v-model:value="form.title" placeholder="请输入账户名称" />
            </a-form-item>

            <!-- 支付宝 -->
            <template v-if="form.payChannel === 1">
                <a-form-item label="APP ID" name="appId"
                    :rules="[{ required: true, message: '请输入AppID', trigger: 'blur' }]">
                    <a-input v-model:value="form.appId" placeholder="请输入支付宝 AppID" />
                </a-form-item>
                <a-form-item label="公钥" name="publicKey"
                    :rules="[{ required: true, message: '请输入公钥', trigger: 'blur' }]">
                    <a-textarea v-model:value="form.publicKey" :rows="3" placeholder="请输入支付宝公钥" />
                </a-form-item>
                <a-form-item label="私钥" name="privateKey"
                    :rules="[{ required: true, message: '请输入私钥', trigger: 'blur' }]">
                    <a-textarea v-model:value="form.privateKey" :rows="3" placeholder="请输入支付宝私钥" />
                </a-form-item>
            </template>

            <!-- 微信 -->
            <template v-if="form.payChannel === 2">
                <a-form-item label="商户ID" name="merchantId"
                    :rules="[{ required: true, message: '请输入商户ID', trigger: 'blur' }]">
                    <a-input v-model:value="form.merchantId" placeholder="请输入微信支付商户ID" />
                </a-form-item>
                <a-form-item label="AppID" name="appid"
                    :rules="[{ required: true, message: '请输入AppID', trigger: 'blur' }]">
                    <a-input v-model:value="form.appid" placeholder="请输入微信支付 AppID" />
                </a-form-item>
                <a-form-item label="apiV2Key" name="clientSecret"
                    :rules="[{ required: true, message: '请输入apiV2Key', trigger: 'blur' }]">
                    <a-textarea v-model:value="form.clientSecret" :rows="3"
                        placeholder="请输入微信支付 API 密钥" />
                </a-form-item>
                <a-form-item label="订阅计划ID" name="planId">
                    <a-input v-model:value="form.planId" placeholder="请输入订阅计划ID" />
                </a-form-item>
            </template>
        </a-form>

        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>
                取消
            </a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit">
                <template #icon><CheckOutlined /></template>
                保存账户
            </a-button>
        </template>
    </a-modal>
</template>
