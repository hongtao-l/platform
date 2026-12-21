<template>
    <div class="upload-once-file">
        <a-upload :headers="directCos !== false ? undefined : uploadHeader" v-model:file-list="fileList" :max-count="1"
            :action="directCos !== false ? undefined : action" :custom-request="directCos !== false ? handleDirectCosUpload : undefined"
            :accept="accept"
            ref="fileUploadRef" @change="handleChange" @remove="handleRemove" :before-upload="beforeUpload">
            <slot name="button" v-if="custom" :disabled="fileList.length > 0"></slot>
            <a-button type="primary" v-else-if="fileList.length <= 0">
                <template #icon><UploadOutlined /></template>{{ label || '上传文件' }}
            </a-button>
            <a-tooltip title="只能上传一个文件" placement="top" v-else>
                <template #default>
                    <a-button type="primary" :disabled="fileList.length > 0">
                        <template #icon><UploadOutlined /></template>{{ label || '上传文件' }}
                    </a-button>
                </template>
            </a-tooltip>
            <slot></slot>
        </a-upload>
        <!-- ⚠️ `a-upload` 并没有 `tip` 插槽（源码只消费 default / iconRender / itemRender），
             原写法 `<template #tip>` 会被静默丢弃 —— 说明文案与「下载模板」按钮因此从不渲染。
             故 tip 必须渲染在 a-upload **之外**。 -->
        <div v-if="$slots.tip" class="upload-once-file__tip">
            <slot name="tip"></slot>
        </div>
    </div>
</template>

<script setup>
import { useAppStore } from '@/stores/app';
import { App } from 'antdv-next';
import { UploadOutlined } from '@antdv-next/icons';
import { computed, ref, watch } from 'vue';

const { message } = App.useApp();

const {
    accept = "",
    custom = false,
    uploadUrl = "/common/uploadCos",
    label = "",
    splicingDomain = true,
    directCos = false,
    scene = "app",
} = defineProps(["accept", "custom", "uploadUrl", "splicingDomain", "label", "directCos", "scene"]);

const action = computed(() => {
    return `${import.meta.env.VITE_APP_BASE_API}${uploadUrl}`
});

const emit = defineEmits(['success']);
const defaultFileList = defineModel();
const fileList = ref([]);
let sourceClock = false;

watch(defaultFileList, () => {
    if (sourceClock) {
        sourceClock = false;
        return;
    }
    if (defaultFileList.value && defaultFileList.value.length > 0) {
        const fileName = getUrlFileName(defaultFileList.value);
        fileList.value = [{
            name: fileName,
            status: "done",
            response: null,
            uid: 0,
            url: defaultFileList.value
        }];
    } else {
        fileList.value = [];
    }
}, { immediate: true });

const appStore = useAppStore();
const uploadHeader = computed(() => {
    return { Authorization: appStore.requestToken }
});
const fileUploadRef = ref();

function getUrlFileName(url) {
    return url.split("/").pop();
}
function getFileExt(url) {
    return url.split(".").pop();
}

const myFile = ref(null);

function handleChange({ file, fileList }) {
    // 单文件限制：超过 1 个时提示
    if (fileList.length > 1) {
        message.error("只能上传一个文件")
    }
    if (file.status === 'done') {
        handleSuccess(file.response, file);
    }
}

function handleSuccess(e, file) {
    sourceClock = true;
    const url = e.data.fileUrl;
    file.url = splicingDomain ? (new URL(url, location.origin)).href : url;
    // antd 原始文件在 originFileObj（skill upload docs FAQ），挂到 raw 保持与 element-plus 版相同的外层契约
    file.raw = file.originFileObj || file;
    defaultFileList.value = file.url;
    myFile.value = file;
    emit('success', file);
}

function handleRemove() {
    defaultFileList.value = "";
}

function beforeUpload(e) {
    const ext = getFileExt(e.name);
    if (accept && !accept.includes(ext)) {
        const acceptList = accept.split(",");
        message.error(`请上传${acceptList.map(e => e.replace(".", "")).join("、")}格式的文件`);
        return false;
    }
}

// 直传COS：先获取预签名URL，再PUT文件到COS
async function handleDirectCosUpload({ file, onProgress, onSuccess, onError }) {
    try {
        const baseUrl = import.meta.env.VITE_APP_BASE_API;
        // 1. 获取上传凭证
        const credResp = await fetch(`${baseUrl}/common/getUploadCredential`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': appStore.requestToken,
            },
            body: JSON.stringify({ fileName: file.name, scene: scene }),
        });
        const credResult = await credResp.json();
        if (credResult.code !== 0) {
            throw new Error(credResult.msg || '获取上传凭证失败');
        }
        const { preSignedUrl, publicUrl } = credResult.data;

        // 2. 直传COS
        const uploadResp = await fetch(preSignedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: file,
        });
        if (!uploadResp.ok) {
            throw new Error(`上传失败，状态码: ${uploadResp.status}`);
        }

        // 3. 返回结果，格式与后端 /common/upload 响应对齐
        onSuccess({ data: { fileUrl: publicUrl } });
    } catch (err) {
        message.error(err.message || '文件上传失败');
        onError(err);
    }
}

defineExpose({
    getFile() {
        return myFile.value;
    }
});
</script>

<style scoped lang="scss">
.upload-once-file__tip {
    margin-top: 8px;
    line-height: 1.5;
}

.hide-upload {
    :deep(.ant-upload-wrapper) {
        display: none !important;
    }
}
</style>