<template>
    <a-drawer
        v-model:open="visible"
        :title="editData ? '编辑配网单元' : '新增配网单元'"
        :size="640"
        destroy-on-hidden
    >
        <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
            <a-divider title-placement="left">基本信息</a-divider>
            <a-form-item label="语言" name="language">
                <a-select v-model:value="form.language" placeholder="请选择语言" style="width: 100%"
                    :options="languageOptions" />
            </a-form-item>
            <a-form-item label="标题" name="title">
                <a-input v-model:value="form.title" placeholder="请输入标题" :maxlength="256" />
            </a-form-item>
            <a-form-item label="描述">
                <a-input v-model:value="form.remark" placeholder="请输入描述" :maxlength="256" />
            </a-form-item>
            <a-form-item label="图标">
                <uploadOnceImage v-model="form.icon" />
            </a-form-item>

            <a-divider title-placement="left">配网模式</a-divider>
            <a-form-item label="配网方式" name="setModes">
                <a-select
                    v-model:value="form.setModes"
                    mode="multiple"
                    placeholder="请选择配网方式"
                    style="width: 100%"
                    :options="modeOptions"
                />
            </a-form-item>
            <a-form-item label="优先配网模式">
                <a-select v-model:value="form.priorMode" placeholder="从已选模式中选择" allow-clear style="width: 100%"
                    :options="priorModeOptions" />
            </a-form-item>

            <a-divider title-placement="left">引导页配置</a-divider>
            <a-form-item label="引导页图标">
                <uploadOnceImage v-model="form.guideIcon" />
            </a-form-item>
            <a-form-item label="安装说明链接">
                <a-input v-model:value="form.guideInstallUrl" placeholder="请输入安装说明链接" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import {
    addProductNetworkConfig,
    updateProductNetworkConfig,
    getProductNetworkConfig,
} from '@/api/productManage/networkUnit'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import languageList from '@/components/multilingual/language.json'

const { message } = App.useApp()

const props = defineProps({
    editData: { type: Object, default: null },
})
const emit = defineEmits(['refresh'])
const visible = defineModel('visible', { type: Boolean, default: false })

const langMap = Object.fromEntries(languageList.map(item => [Number(item.value), item.label]))
const languageOptions = Object.entries(langMap).map(([value, label]) => ({ value: Number(value), label }))

const modeMap = {
    1: 'AP', 2: '声音', 4: 'SmartLink', 8: '摄像机识别二维码',
    16: '局域网', 32: 'App扫码', 256: '蓝牙',
}
const modeOptions = Object.entries(modeMap).map(([value, label]) => ({ value: Number(value), label }))

const formRef = ref(null)
const submitting = ref(false)

const form = reactive({
    language: null,
    title: '',
    remark: '',
    icon: '',
    setModes: [],
    priorMode: null,
    guideIcon: '',
    guideInstallUrl: '',
    stepList: '',
})

const rules = {
    language: [{ required: true, message: '请选择语言', trigger: 'change' }],
    title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
    setModes: [{ type: 'array', required: true, min: 1, message: '请选择至少一种配网方式', trigger: 'change' }],
}

const priorModeOptions = computed(() => {
    return form.setModes.map(m => ({ value: m, label: modeMap[m] || m }))
})

watch(() => form.setModes, (newModes) => {
    if (form.priorMode > 0 && !newModes.includes(form.priorMode)) {
        form.priorMode = null
    }
})

watch(visible, async (val) => {
    if (val) {
        if (props.editData) {
            const detail = await getProductNetworkConfig(props.editData.id)
            if (detail.code === 0) {
                const d = detail.data
                form.language = d.language
                form.title = d.title
                form.remark = d.remark
                form.icon = d.icon
                form.setModes = d.setModes || []
                form.priorMode = d.priorMode || null
                form.guideIcon = d.guideIcon
                form.guideInstallUrl = d.guideInstallUrl
                form.stepList = d.stepList || ''
            }
        } else {
            formRef.value?.resetFields()
            Object.assign(form, {
                language: null, title: '', remark: '', icon: '',
                setModes: [], priorMode: null, guideIcon: '', guideInstallUrl: '', stepList: '',
            })
        }
    }
})

const handleSave = async () => {
    await formRef.value.validate()
    submitting.value = true
    try {
        const payload = { ...form }
        if (props.editData) {
            payload.id = props.editData.id
            await updateProductNetworkConfig(payload)
            message.success('已更新')
        } else {
            await addProductNetworkConfig(payload)
            message.success('已创建')
        }
        visible.value = false
        emit('refresh')
    } catch { } finally {
        submitting.value = false
    }
}
</script>
