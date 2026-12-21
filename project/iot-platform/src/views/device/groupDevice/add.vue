<template>
    <a-modal v-model:open="show" title="添加设备" destroy-on-hidden>
        <a-form :model="form" ref="formRef" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }"
            class="pr-50" :rules="rules">
            <a-alert title="单次支持最大支持导入5000台，License重复会自动过滤。" type="info" show-icon />
            <div class="h-20"></div>
            <a-form-item label="上传文件" name="file">
                <upload type="div" :multiple="false" :limit="1" maxSize="1" accept=".xls,.xlsx" v-model="form.file"
                    :formatter="(urls) => urls.join(',')">
                    <template #default>
                        <a-button type="primary" class="mr-12"><template #icon><UploadOutlined /></template>上传文件</a-button>
                        <a-button type="link" @click="downloadTemplate"><template #icon><DownloadOutlined /></template>下载模板</a-button>
                    </template>
                </upload>
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="close">
                <template #icon><CloseOutlined /></template>
                取消
            </a-button>
            <a-button type="primary" @click="submit">
                <template #icon><SaveOutlined /></template>
                保存
            </a-button>
        </template>
    </a-modal>
</template>
<script setup>
import { ref, watch, nextTick } from 'vue'
import { UploadOutlined, DownloadOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import upload from '@/components/upload/index.vue'
const show = defineModel('show')
const row = defineProps(['row'])
const submit = () => {
    console.log(form.value)
}
const rules = {
    file: [{ required: true, message: '请输入分组名称', trigger: 'blur' }],
}
function downloadTemplate(){

}

const formRef = ref(null)
const form = ref({
    file: '',
})
watch(show, (newVal) => {
    if (newVal) {
        nextTick(() => {
            formRef.value.resetFields()
        })
    }
})
const close = () => {
    show.value = false
}
</script>
<style scoped></style>
