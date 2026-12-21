<template>
    <a-modal
        v-model:open="visible"
        :title="stepData ? '编辑步骤' : '添加步骤'"
        :width="640"
        destroy-on-hidden
    >
        <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
            <a-divider title-placement="center">步骤主体</a-divider>
            <a-form-item label="步骤标题" name="title">
                <a-input v-model:value="form.title" placeholder="请输入步骤标题" />
            </a-form-item>
            <a-form-item label="描述" name="desc">
                <a-textarea v-model:value="form.desc" placeholder="请输入步骤描述" :rows="3" />
            </a-form-item>
            <a-form-item label="媒体类型" name="mediaType">
                <a-select v-model:value="form.mediaType" placeholder="请选择媒体类型" style="width: 100%"
                    :options="mediaTypeOptions" />
            </a-form-item>
            <a-form-item label="媒体文件" name="mediaUrl">
                <uploadOnceFile v-model="form.mediaUrl" accept=".gif,.png,.jpg,.jpeg" label="上传媒体文件" />
            </a-form-item>
            <a-form-item label="确认按钮">
                <a-radio-group v-model:value="form.confirmButtonSwitch" :options="confirmButtonOptions" />
            </a-form-item>

            <a-divider title-placement="center">帮助/故障排查</a-divider>
            <a-form-item label="帮助入口">
                <a-radio-group v-model:value="form.helpSwitch" :options="helpSwitchOptions" />
            </a-form-item>

            <template v-if="form.helpSwitch === 1">
                <a-form-item label="帮助标题" :name="['help', 'title']" :rules="[{ required: true, message: '请输入帮助标题', trigger: 'blur' }]">
                    <a-input v-model:value="form.help.title" placeholder="请输入帮助标题" />
                </a-form-item>
                <a-form-item label="帮助类型">
                    <a-select v-model:value="form.help.type" placeholder="请选择帮助类型" style="width: 100%"
                        :options="[{ label: '内嵌步骤', value: 1 }]" />
                </a-form-item>
                <a-form-item label="外部帮助链接">
                    <a-input v-model:value="form.help.url" placeholder="请输入外部帮助链接" />
                </a-form-item>

                <a-divider title-placement="center">帮助子步骤</a-divider>
                <a-form-item label="排查描述" :name="['help', 'stepList', 0, 'desc']" :rules="[{ required: true, message: '请输入排查描述', trigger: 'blur' }]">
                    <a-textarea
                        v-model:value="form.help.stepList[0].desc"
                        placeholder="请输入排查描述"
                        :rows="2"
                    />
                </a-form-item>
                <a-form-item label="帮助媒体类型">
                    <a-select v-model:value="form.help.stepList[0].mediaType" placeholder="请选择媒体类型" style="width: 100%"
                        :options="mediaTypeOptions" />
                </a-form-item>
                <a-form-item label="帮助媒体">
                    <uploadOnceFile v-model="form.help.stepList[0].mediaUrl" accept=".gif,.png,.jpg,.jpeg" label="上传媒体文件" />
                </a-form-item>
            </template>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定</a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { ref, reactive, watch } from 'vue'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'

const props = defineProps({
    stepData: { type: Object, default: null },
})
const emit = defineEmits(['confirm'])
const visible = defineModel('visible', { type: Boolean, default: false })

const formRef = ref(null)
const submitting = ref(false)

const mediaTypeOptions = [
    { label: 'GIF动图', value: 1 },
    { label: '图片', value: 2 },
]
const confirmButtonOptions = [
    { label: '不显示', value: 0 },
    { label: '显示', value: 1 },
]
const helpSwitchOptions = [
    { label: '关闭', value: 0 },
    { label: '开启', value: 1 },
]

const defaultForm = () => ({
    title: '',
    desc: '',
    mediaType: 1,
    mediaUrl: '',
    confirmButtonSwitch: 0,
    helpSwitch: 0,
    help: {
        title: '',
        type: 1,
        url: '',
        stepList: [{ step: 1, desc: '', mediaType: 1, mediaUrl: '' }],
    },
})

const form = reactive(defaultForm())

const rules = {
    title: [{ required: true, message: '请输入步骤标题', trigger: 'blur' }],
    desc: [{ required: true, message: '请输入步骤描述', trigger: 'blur' }],
    mediaUrl: [{ required: true, message: '请上传媒体文件', trigger: 'change' }],
}

function toInt(val) {
    return val ? Number(val) : 0
}

function toString(val) {
    return val != null ? String(val) : ''
}

function jsonToForm(raw) {
    const item = {
        title: raw.Title || '',
        desc: raw.desc || '',
        mediaType: raw.Media ? toInt(raw.Media.Type) : 1,
        mediaUrl: raw.Media?.Url || '',
        confirmButtonSwitch: raw.ConfirmButtonSwitch ?? 0,
        helpSwitch: raw.HelpSwitch ?? 0,
        help: {
            title: raw.Help?.title || '',
            type: raw.Help?.Type ? toInt(raw.Help.Type) : 1,
            url: raw.Help?.Url || '',
            stepList: [],
        },
    }
    if (raw.Help?.StepList?.length) {
        item.help.stepList = raw.Help.StepList.map(s => ({
            step: s.Step || 1,
            desc: s.desc || '',
            mediaType: s.Media ? toInt(s.Media.Type) : 1,
            mediaUrl: s.Media?.Url || '',
        }))
    } else {
        item.help.stepList = [{ step: 1, desc: '', mediaType: 1, mediaUrl: '' }]
    }
    return item
}

function formToJson(data) {
    const item = {
        ConfirmButtonSwitch: data.confirmButtonSwitch,
        HelpSwitch: data.helpSwitch,
        Media: {
            Type: toString(data.mediaType),
            Url: data.mediaUrl || '',
        },
        Step: data.step || 1,
        Title: data.title || '',
    }
    if (data.desc) {
        item.desc = data.desc
    }
    if (data.helpSwitch === 1) {
        item.Help = {
            Type: toString(data.help?.type || 1),
            Url: data.help?.url || '',
            StepList: (data.help?.stepList || []).map(s => {
                const sub = {
                    Media: {
                        Type: toString(s.mediaType),
                        Url: s.mediaUrl || '',
                    },
                    Step: s.step || 1,
                }
                if (s.desc) {
                    sub.desc = s.desc
                }
                return sub
            }),
        }
        if (data.help?.title) {
            item.Help.title = data.help.title
        }
    }
    return item
}

watch(visible, (val) => {
    if (val) {
        if (props.stepData) {
            const converted = jsonToForm(JSON.parse(JSON.stringify(props.stepData)))
            Object.assign(form, converted)
        } else {
            Object.assign(form, defaultForm())
            formRef.value?.resetFields()
        }
    }
})

const handleConfirm = async () => {
    await formRef.value.validate()
    const output = formToJson(JSON.parse(JSON.stringify(form)))
    emit('confirm', output)
    visible.value = false
}
</script>
