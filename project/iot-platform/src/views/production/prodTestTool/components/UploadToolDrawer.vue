<template>
    <a-drawer v-model:open="show" title="上传产测工具" :width="560" :mask-closable="false" @close="handleClose">
        <div class="tool-tip">
            <InfoCircleOutlined class="tool-tip__icon" />
            <span>上传成功后，企业可在「生产工单」页下载当前生效版本的产测工具包</span>
        </div>

        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="版本号" name="version">
                <a-input v-model:value="form.version" placeholder="如：v1.0.0" :maxlength="64" allow-clear />
            </a-form-item>

            <a-form-item label="版本说明" name="descr">
                <a-textarea v-model:value="form.descr" placeholder="请输入本次版本的更新内容" :rows="4" :maxlength="512"
                    show-count allow-clear />
            </a-form-item>

            <a-form-item label="工具包">
                <UploadDragOnceFile ref="uploadRef" v-model="fileUrl" :direct-cos="true" scene="produceTool"
                    accept=".zip,.rar,.7z,.tar,.gz,.tgz,.exe,.apk,.msi,.bin" label="点击或拖拽工具包到此处上传"
                    hint="支持 .zip、.rar、.7z、.tar.gz、.exe、.apk、.msi、.bin 等格式" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-space>
                <a-button @click="handleClose">取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit">
                    <template #icon><CloudUploadOutlined /></template>确认上传
                </a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { InfoCircleOutlined, CloudUploadOutlined } from '@antdv-next/icons'
import UploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import { createProduceTool } from '@/api/production/prodTestTool.js'

const { message } = App.useApp()
const emit = defineEmits(['success'])
const show = defineModel('show', { type: Boolean, default: false })

const formRef = ref()
const uploadRef = ref()
const submitting = ref(false)
const fileUrl = ref('')
const form = ref({
    version: '',
    descr: '',
})

const rules = {
    version: [{ required: true, message: '请输入版本号' }],
}

watch(show, (val) => {
    if (val) onOpen()
})

function onOpen() {
    form.value = { version: '', descr: '' }
    fileUrl.value = ''
    formRef.value?.clearValidate?.()
}

function handleClose() {
    show.value = false
}

async function handleSubmit() {
    await formRef.value?.validate()
    if (!fileUrl.value) {
        message.error('请上传工具包')
        return
    }
    const file = uploadRef.value?.getFile()
    const raw = file?.originFileObj || file?.raw || file
    submitting.value = true
    try {
        const res = await createProduceTool({
            version: form.value.version,
            descr: form.value.descr,
            fileName: file?.name || '',
            fileUrl: fileUrl.value,
            fileSize: raw?.size || 0,
        })
        if (res?.code === 0) {
            message.success('上传成功')
            show.value = false
            emit('success')
        }
    } catch (e) {
        console.error('上传产测工具失败:', e)
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped lang="scss">
.tool-tip {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px;
    margin-bottom: 20px;
    background: #f5f8ff;
    border: 1px solid #d6e4ff;
    border-radius: 6px;
    color: #4b5563;
    font-size: 13px;
    line-height: 1.6;

    &__icon {
        color: #1677ff;
        margin-top: 3px;
        flex-shrink: 0;
    }
}

:deep(.ant-form-item) {
    margin-bottom: 20px;
}
</style>
