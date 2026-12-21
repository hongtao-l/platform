<!-- 默认v-model绑定的是数组,请自行在提交的时候自行处理一下 -->
<script setup>
import { useAppStore } from '@/stores/app';
import { App } from 'antdv-next';
import { UploadOutlined } from '@antdv-next/icons';
import { computed } from 'vue';

const { message } = App.useApp();

/**
 * @param {boolean} multiple 是否多选
 * @param {maxSize} {number} 最大文件大小
 * @param {string} type 文件类型
 * @param {boolean} showFileList 是否显示已上传文件列表
 * */
const {
    accept = "",
    label = "",
    prop = "file",
    showFileList = true,
    type = "button",
    multiple = true,
    limit = 20,
    required = false,
    drag = false,
    disabled = false,
    formatter,
    buttonClass = "",
    acceptText = "",
    buttonText = "上传文件",
    maxSize = 100 } = defineProps(["multiple", "maxSize", "type", 'showFileList', "prop", "label", "accept", "limit", "required", "formatter", "acceptText", "buttonText", "buttonClass", "drag", "disabled"]);
const emit = defineEmits("change")
const formUrl = defineModel();
function getFileName(url) {
    const str = url ?? formUrl.value
    return typeof str === 'string' ? str.split("/").pop() : ''
}
const fileList = ref((() => {
    if (multiple && Array.isArray(formUrl.value)) {
        return formUrl.value.filter(Boolean).map(url => ({ status: 'done', name: url.split('/').pop(), url }))
    }
    if (formUrl.value && typeof formUrl.value === 'string') {
        return [{ status: 'done', name: getFileName(formUrl.value), url: formUrl.value }]
    }
    return []
})());

// 异步回显：当外部 v-model 异步赋值时同步 fileList
watch(() => formUrl.value, (val) => {
    if (!val) return
    if (multiple) {
        // 多文件：数组回显
        if (!Array.isArray(val)) return
        val.forEach(url => {
            if (!url || typeof url !== 'string') return
            const alreadyIn = fileList.value.some(f => f.url === url || f.response?.data?.fileUrl === url)
            if (!alreadyIn) {
                fileList.value.push({ status: 'done', name: url.split('/').pop(), url })
            }
        })
    } else {
        // 单文件：字符串回显
        if (typeof val !== 'string') return
        const alreadyIn = fileList.value.some(f => f.url === val || f.response?.data?.fileUrl === val)
        if (!alreadyIn && fileList.value.length === 0) {
            fileList.value = [{ status: 'done', name: val.split('/').pop(), url: val }]
        }
    }
}, { immediate: false })

const action = computed(e => {
    return `${import.meta.env.VITE_APP_BASE_API}/common/uploadCos`
})
const currentAcceptText = computed(e => {
    if (!accept) return false
    const msg = accept.replaceAll(",", "、")
    return `请上传${msg}格式的文件,文件大小不超过${maxSize}MB`
});
// antdv upload 的 change 事件在每次上传阶段变化时触发，status==='done' 表示上传成功
// 注意：antdv 无 exceed 事件，max-count 超限时静默截断（不触发 change）
function handleChange({ file, fileList: newList }) {
    if (file.status === 'done') {
        uploadSuccess()
    }
}
async function uploadSuccess() {
    await nextTick();
    const urls = getUploadFileUrl()
    formUrl.value = formatter && typeof formatter === 'function'
        ? formatter(urls, getUploadFile())
        : (multiple ? urls : (urls[0] ?? ''))
    message.success("上传成功")
}
async function filereMove() {
    await nextTick();
    const urls = getUploadFileUrl()
    formUrl.value = formatter && typeof formatter === 'function'
        ? formatter(urls, getUploadFile())
        : (multiple ? urls : (urls[0] ?? ''))
}
const rules = ref([{
    required,
    message: `请上传${label}`,
}, {
    validator(_, v, c) {
        const awaitUploadFile = fileList.value.filter(e => e.status === "uploading");
        if (awaitUploadFile.length > 0) {
            c("当前还有文件正在上传,请等待上传完毕");
        }
        c();
    },
}]);
const appStore = useAppStore();

const uploadHeader = computed(() => {
    return { Authorization: appStore.requestToken }

})
function getUploadFile() {
    return fileList.value
}
function getUploadFileUrl() {
    return fileList.value
        .filter(e => e.status === 'done')
        .map(e => {
            if (e.response?.data?.fileUrl) {
                return (new URL(e.response.data.fileUrl, location.origin)).href
            }
            return e.url
        })
}
const imageList = ref([]);
const showPreview = ref(false)
function beforeUpload(file) {
    const acceptList = accept.split(",");
    if (accept.length <= 0) return true
    const flag = acceptList.find(e => file.name.endsWith(e));
    if (!flag) {
        message.warning(`请上传${accept}格式的文件`)
        return false
    }
}
function previewFn(uploadFile) {
    if (uploadFile.status !== "done") {
        message.warning("请等待上传完毕")
        return
    }
    const isImage = ["png", "jpg", "jpeg"].find(e => uploadFile.name.endsWith(e));
    if (isImage) {
        const url = uploadFile.response?.data?.url || uploadFile.url
        imageList.value = [url];
        showPreview.value = true
    }
}
const uploadAccept = computed(e => {
    return accept.split(",").map(e => e.startsWith(".") ? e : `.${e}`).join(",")
})
defineExpose({
    getUploadFileUrl
})
</script>

<template>
    <a-image v-if="showPreview" :preview="{ open: showPreview, onOpenChange: v => showPreview = v }"
        :src="imageList[0]" style="display:none" />
    <a-form-item :name="prop" :label :rules="rules">
        <template #label>
            <slot name="label"></slot>
        </template>
        <a-upload :headers="uploadHeader" v-model:file-list="fileList" class="flex-1" :action
            :multiple="multiple" :show-upload-list="showFileList" :accept="uploadAccept"
            :disabled="disabled" @remove="filereMove" @change="handleChange" :max-count="limit"
            :before-upload="beforeUpload" @preview="previewFn">
            <a-button v-if="type === 'button'" :class="buttonClass" type="primary" :disabled="disabled">
                <template #icon><UploadOutlined /></template>{{ buttonText }}
            </a-button>
            <slot v-else></slot>
            <div class="ant-upload-tip" v-if="currentAcceptText">
                {{ currentAcceptText }}
                <slot name="tip"></slot>
            </div>
        </a-upload>
    </a-form-item>
</template>

<style scoped></style>
