<template>
    <a-upload-dragger :headers="directCos !== false ? undefined : uploadHeader" v-model:file-list="fileList"
        :max-count="1" :action="directCos !== false ? undefined : action" :disabled="disabled"
        :custom-request="directCos !== false ? handleDirectCosUpload : undefined" :accept="accept" ref="fileUploadRef"
        @change="handleChange" @remove="handleRemove" :before-upload="beforeUpload" class="drag-upload">
        <UploadOutlined class="drag-upload__icon" />
        <div class="drag-upload__text">{{ label || '点击或拖拽文件上传' }}</div>
        <div class="drag-upload__hint" v-if="hint">{{ hint }}</div>
    </a-upload-dragger>
</template>

<script setup>
import { useAppStore } from '@/stores/app';
import { App } from 'antdv-next';
import { UploadOutlined } from '@antdv-next/icons';
import { computed, ref, watch } from 'vue';

const { message } = App.useApp();

const {
    accept = "",
    uploadUrl = "/common/uploadCos",
    label = "",
    hint = "",
    splicingDomain = true,
    directCos = false,
    scene = "app",
    disabled = false,
} = defineProps(["accept", "uploadUrl", "label", "hint", "splicingDomain", "directCos", "scene", "disabled"]);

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
        fileList.value = [{
            name: getUrlFileName(defaultFileList.value),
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
    // antd 原始文件在 originFileObj，挂到 raw 保持与 element-plus 版相同的外层契约
    file.raw = file.originFileObj || file;
    defaultFileList.value = file.url;
    myFile.value = file;
    emit('success', file);
}

function handleRemove() {
    defaultFileList.value = "";
}

// 直传COS：先获取预签名URL，再PUT文件到COS（用于大文件，绕开 /common/uploadCos 的分片大小限制）
async function handleDirectCosUpload({ file, onSuccess, onError }) {
    try {
        const baseUrl = import.meta.env.VITE_APP_BASE_API;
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

        const uploadResp = await fetch(preSignedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: file,
        });
        if (!uploadResp.ok) {
            throw new Error(`上传失败，状态码: ${uploadResp.status}`);
        }

        onSuccess({ data: { fileUrl: publicUrl } });
    } catch (err) {
        message.error(err.message || '文件上传失败');
        onError(err);
    }
}

function beforeUpload(file) {
    if (!matchesAccept(file)) {
        const acceptList = String(accept)
            .split(",")
            .map(item => item.trim())
            .filter(Boolean)
            .map(item => item.replace(/^\./, ""));
        message.error(`请上传${acceptList.join("、")}格式的文件`);
        return false;
    }
}

// 同时兼容扩展名（.png / png）与 MIME 类型（image/png / image/*）
function matchesAccept(file) {
    const rules = String(accept || "")
        .split(",")
        .map(item => item.trim().toLowerCase())
        .filter(Boolean);
    if (!rules.length) return true;
    const ext = `.${getFileExt(file.name || "").toLowerCase()}`;
    const mime = String(file.type || "").toLowerCase();
    return rules.some(rule => {
        if (rule.startsWith(".")) return ext === rule;
        if (rule.includes("/")) {
            if (rule.endsWith("/*")) return mime.startsWith(rule.slice(0, -1));
            return mime === rule;
        }
        return ext === `.${rule}`;
    });
}

defineExpose({
    getFile() {
        return myFile.value;
    }
});
</script>

<style scoped lang="scss">
.drag-upload {
    :deep(.ant-upload-drag) {
        width: 100%;
        padding: 32px 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
    }
}

.drag-upload__icon {
    font-size: 48px;
    color: #1677ff;
    margin-bottom: 8px;
}

.drag-upload__text {
    font-size: 14px;
    color: #666;
    font-weight: bold;
}

.drag-upload__hint {
    font-size: 12px;
    color: #bfbfbf;
    margin-top: 4px;
}
</style>
