<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import companyAllSelect from '@/components/select/companyAllSelect.vue'
import { savePool } from '@/api/flowPool/pool.js'

const props = defineProps({
    record: { type: Object, default: null },
})
const visible = defineModel('open', { default: false })
const emit = defineEmits(['success'])

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const formRef = ref()
const saving = ref(false)

const form = reactive({
    id: undefined,
    poolType: 'platform',
    companyId: undefined,
    providerType: 1,
    platformName: '',
    appKey: '',
    secretKey: '',
    domainName: '',
})

// 编辑态不允许修改流量池类型 / 所属企业
const isEdit = computed(() => !!form.id)

const poolTypeOptions = [
    { label: '平台流量池', value: 'platform' },
    { label: '企业流量池', value: 'enterprise' },
]

// 当前仅接入电信国内 5GCMP；后续新增供应商时在此追加选项。
const providerOptions = [
    { label: '电信国内 5GCMP', value: 1 },
]

const rules = {
    poolType: [{ required: true, message: '请选择流量池类型', trigger: 'change' }],
    companyId: [
        {
            validator: (_rule, value) => {
                if (!isPlatform.value || form.poolType !== 'enterprise') return Promise.resolve()
                if (!value) return Promise.reject(new Error('请选择所属企业'))
                return Promise.resolve()
            },
            trigger: 'change',
        },
    ],
    platformName: [
        { required: true, message: '请输入流量平台名称', trigger: 'blur' },
        { max: 64, message: '流量平台名称不能超过 64 个字符', trigger: 'blur' },
    ],
    appKey: [{ required: true, message: '请输入 AppKey', trigger: 'blur' }],
    secretKey: [{ required: true, message: '请输入 SecretKey', trigger: 'blur' }],
    domainName: [
        { required: true, message: '请输入接入域名', trigger: 'blur' },
        {
            validator: (_rule, value) => {
                if (!value) return Promise.resolve()
                if (!/^https:\/\//i.test(value)) return Promise.reject(new Error('接入域名需以 https:// 开头'))
                return Promise.resolve()
            },
            trigger: 'blur',
        },
    ],
}

function onOpen() {
    const recordCompanyId = props.record?.companyId || ''
    form.id = props.record?.id
    form.poolType = isPlatform.value
        ? (recordCompanyId && recordCompanyId !== '0' ? 'enterprise' : 'platform')
        : 'enterprise'
    if (!isPlatform.value) {
        form.companyId = appStore.companyId
    } else {
        form.companyId = form.poolType === 'enterprise' ? recordCompanyId : undefined
    }
    form.providerType = props.record?.providerType ?? 1
    form.platformName = props.record?.platformName || ''
    form.appKey = props.record?.appKey || ''
    form.secretKey = props.record?.secretKey || ''
    form.domainName = props.record?.domainName || ''
    formRef.value?.clearValidate?.()
}

// 切换流量池类型：平台流量池清空所属企业
function handlePoolTypeChange() {
    if (form.poolType === 'platform') {
        form.companyId = undefined
    }
    formRef.value?.clearValidate?.(['companyId'])
}

watch(visible, (val) => {
    if (val) {
        onOpen()
    }
})

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    if (!isPlatform.value) form.companyId = appStore.companyId
    let companyId = form.companyId
    if (isPlatform.value) {
        companyId = form.poolType === 'platform' ? '0' : form.companyId
    }
    saving.value = true
    try {
        const res = await savePool({
            id: form.id,
            companyId,
            providerType: form.providerType,
            platformName: form.platformName.trim(),
            appKey: form.appKey.trim(),
            secretKey: form.secretKey,
            domainName: form.domainName.trim(),
        })
        if (res.code === 0) {
            message.success(form.id ? '保存成功' : '新增成功')
            visible.value = false
            emit('success')
        }
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <a-drawer v-model:open="visible" :size="760" :title="form.id ? '编辑流量池' : '新增流量池'" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item v-if="isPlatform" label="流量池类型" name="poolType"
                :extra="isEdit ? '流量池创建后不可修改' : ''">
                <a-radio-group v-model:value="form.poolType" :options="poolTypeOptions" :disabled="isEdit"
                    @change="handlePoolTypeChange" />
            </a-form-item>
            <a-form-item v-if="isPlatform && form.poolType === 'enterprise'" label="所属企业" name="companyId">
                <company-all-select v-model="form.companyId" placeholder="可输入企业名称或企业ID查询" :disabled="isEdit"
                    style="width: 100%" />
            </a-form-item>
            <a-form-item label="供应商" name="providerType" :extra="isEdit ? '供应商创建后不可修改' : ''">
                <a-select v-model:value="form.providerType" :options="providerOptions" :disabled="isEdit"
                    style="width: 100%" />
            </a-form-item>
            <a-form-item label="流量平台名称" name="platformName">
                <a-input v-model:value="form.platformName" placeholder="请输入流量平台名称" :maxlength="64" show-count />
            </a-form-item>
            <a-form-item label="AppKey" name="appKey">
                <a-input v-model:value="form.appKey" placeholder="请输入 AppKey" />
            </a-form-item>
            <a-form-item label="SecretKey" name="secretKey">
                <a-input v-model:value="form.secretKey" placeholder="请输入 SecretKey（明文保存）" />
            </a-form-item>
            <a-form-item label="接入域名（DomainName）" name="domainName">
                <a-input v-model:value="form.domainName" placeholder="https://" />
            </a-form-item>
        </a-form>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="visible = false">
                    <template #icon>
                        <CloseOutlined />
                    </template>取消
                </a-button>
                <a-button type="primary" :loading="saving" @click="handleSubmit">
                    <template #icon>
                        <CheckOutlined />
                    </template>确定
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>
