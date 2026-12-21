<template>
    <a-upload :headers="uploadHeader" :show-upload-list="false" :max-count="1" :action="action" :accept="accept"
        ref="fileUploadRef" :before-upload="beforeUpload" :disabled="disabled" v-model:file-list="fileList"
        @change="handleChange">
        <a-button class="upload-btn" :disabled="disabled">
            <template #icon>
                <UploadOutlined />
            </template>
            <span class="upload-btn__text">{{ fileName || placeholder }}</span>
        </a-button>
    </a-upload>
</template>

<script setup>
import { useAppStore } from '@/stores/app';
import { App } from 'antdv-next';
import { UploadOutlined } from '@antdv-next/icons';
import { computed, ref, watch } from 'vue';

const { message } = App.useApp();

const {
    placeholder = "上传设备文件",
    accept = "",
    uploadUrl = "/common/uploadCos",
    splicingDomain = true,
    disabled = false,
} = defineProps(["placeholder", "accept", "uploadUrl", "splicingDomain", "disabled"]);

const action = computed(() => {
    return `${import.meta.env.VITE_APP_BASE_API}${uploadUrl}`
});

const emit = defineEmits(['success']);
const defaultFileList = defineModel();
const fileName = ref('');
const fileList = ref([]);

watch(defaultFileList, (val) => {
    if (val) {
        fileName.value = val.split("/").pop();
    } else {
        fileName.value = '';
    }
}, { immediate: true });

const appStore = useAppStore();
const uploadHeader = computed(() => {
    return { Authorization: appStore.requestToken }
});
const fileUploadRef = ref();

function handleChange({ file }) {
    if (file.status !== 'done') return;
    handleSuccess(file.response, file);
}

function handleSuccess(res, file) {
    if (res.code !== 0) return;
    const url = res.data.fileUrl;
    const finalUrl = splicingDomain ? (new URL(url, location.origin)).href : url;
    defaultFileList.value = finalUrl;
    fileName.value = file.name;
    // antd 原始文件在 originFileObj，挂到 raw 保持与 element-plus 版相同的外层契约
    file.raw = file.originFileObj || file;
    // 清除内部文件列表，避免 max-count=1 阻止后续上传
    fileList.value = [];
    emit('success', file);
}

function beforeUpload(file) {
    if (accept) {
        const ext = file.name.split(".").pop();
        if (!accept.includes(ext)) {
            const acceptList = accept.split(",");
            message.error(`请上传${acceptList.map(e => e.replace(".", "")).join("、")}格式的文件`);
            return false;
        }
    }
}
</script>

<style scoped>
.upload-btn {
    max-width: 220px;
}
.upload-btn__text {
    display: inline-block;
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: middle;
}
</style>
