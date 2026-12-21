<template>
    <div>
        <a-upload :headers="uploadHeader" :disabled="disabled" v-model:file-list="fileList" :max-count="1"
            :action="action" :accept class="once-upload" list-type="picture-card" ref="fileUploadRef"
            @preview="handlePreview" :class="{ 'hide-upload': fileList.length > 0 }" @change="handleChange"
            @remove="handleRemove" :before-upload="beforeUpload">
            <PlusOutlined />
        </a-upload>
        <a-image v-if="showPreview" :preview="{ open: showPreview, onOpenChange: v => showPreview = v }"
            :src="srcList[0]" style="display:none" />
    </div>
</template>
<script setup>
import { useAppStore } from '@/stores/app';
import { App } from 'antdv-next';
import { PlusOutlined } from '@antdv-next/icons';
import { computed, nextTick, watch } from 'vue';
const { message } = App.useApp();
const showPreview = ref(false);

const { size = "148", disabled = false, uploadUrl = "/common/uploadCos", splicingDomain = true } = defineProps(["size", 'disabled', 'uploadUrl', "splicingDomain"])

const action = computed(() => {
    return `${import.meta.env.VITE_APP_BASE_API}${uploadUrl}`
    // return `http://172.16.60.18:20088/v1/ecoplatform${uploadUrl}`

})
const appStore = useAppStore();

const uploadHeader = computed(() => {
    return { Authorization: appStore.requestToken }

})
const defaultFileList = defineModel();
const fileList = ref([]);
let sourceClock = false; // 防止重复触发读写的锁
watch(defaultFileList, (newVal) => {
    if (sourceClock) {
        sourceClock = false;
        return;
    }
    console.log(defaultFileList.value, '长度？')
    if (defaultFileList.value && defaultFileList.value.length > 0) {
        const fileName = getUrlFileName(defaultFileList.value);
        fileList.value = [{
            name: fileName,
            status: "done",
            response: null,
            uid: 0,
            url: defaultFileList.value
        }]
    } else {
        fileList.value = [];
    }
}, {
    immediate: true
})



const fileUploadRef = ref();



function getUrlFileName(url) {
    return url.split("/").pop();
}
function getFileExt(url) {
    return url.split(".").pop();
}


const srcList = ref([])
const uploadSize = computed(() => size + "px")
const accept = ".png,.jpg,.jpeg";
function handlePreview(e) {
    console.log(e)
    srcList.value = [e.url];
    showPreview.value = true;
}
function handleChange({ file }) {
    if (file.status === 'done') {
        handleSuccess(file.response, file);
    }
}
function handleSuccess(e, file) {
    sourceClock = true
    const url = e.data.fileUrl
    file.url = splicingDomain ? (new URL(url, location.origin)).href : url;
    defaultFileList.value = file.url
}
function handleRemove(e) {
    defaultFileList.value = ""
}
function beforeUpload(e) {
    const ext = getFileExt(e.name);
    if (!accept.includes(ext)) {
        message.error("请上传jpg、png、jpeg格式的图片");
        return false
    }
}
</script>

<style scoped lang="scss">
.hide-upload {
    :deep(.ant-upload-wrapper) {
        display: none !important;
    }
}

.once-upload {
    :deep(.ant-upload-wrapper) {
        --ant-upload-picture-card-size: v-bind(uploadSize);
    }
}
</style>
