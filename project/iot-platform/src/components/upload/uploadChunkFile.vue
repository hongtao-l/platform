<template>
    <div class="chunk-upload">
        <a-upload-dragger v-if="!uploading && !currentFileName" :show-upload-list="false"
            :disabled="disabled" :before-upload="handleBeforeUpload" class="chunk-upload__dragger">
            <UploadOutlined class="chunk-upload__icon" />
            <div class="chunk-upload__text">点击或拖拽压缩包上传</div>
            <div class="chunk-upload__hint" v-if="hint">{{ hint }}</div>
        </a-upload-dragger>

        <div v-if="currentFileName" class="chunk-upload__progress">
            <div class="chunk-upload__filename">{{ currentFileName }}</div>
            <a-progress :percent="percent" :status="status" />
            <div class="chunk-upload__tip">{{ tipText }}</div>
            <a-space class="mt-8">
                <a-button v-if="uploading" size="small" @click="handleCancel">
                    <template #icon><CloseOutlined /></template>取消上传
                </a-button>
                <template v-else>
                    <a-button v-if="status === 'exception'" type="primary" size="small" @click="handleRetry">
                        <template #icon><ReloadOutlined /></template>重新上传
                    </a-button>
                    <a-button v-else type="primary" size="small" @click="handleConfirmUpload">
                        <template #icon><CheckOutlined /></template>确认上传
                    </a-button>
                    <a-button size="small" @click="handleReselect">
                        <template #icon><ReloadOutlined /></template>重新选择
                    </a-button>
                </template>
            </a-space>
        </div>
    </div>
</template>

<script setup>
import { App } from 'antdv-next';
import { UploadOutlined, CloseOutlined, ReloadOutlined, CheckOutlined } from '@antdv-next/icons';
import { computed, ref } from 'vue';
import {
    toolchainMultipartInitAPI,
    toolchainPartUrlAPI,
    toolchainUploadedPartsAPI,
    toolchainMultipartCompleteAPI,
    toolchainMultipartAbortAPI,
} from '@/api/productManage/deviceSdk.js';

const { message } = App.useApp();

const props = defineProps({
    // 父级准备 init 参数：返回 { id, name, vendor, remark, companyId }
    prepare: { type: Function, required: true },
    // 再次上传的编译链ID（上传失败记录）
    reuploadId: { type: Number, default: 0 },
    maxSize: { type: Number, default: 2 * 1024 * 1024 * 1024 },
    hint: { type: String, default: '最大 2GB' },
    disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['success', 'error']);

const PART_CONCURRENCY = 3;
const DEFAULT_PART_SIZE = 5 * 1024 * 1024;

const uploading = ref(false);
const percent = ref(0);
const status = ref('active');
const currentFileName = ref('');
const tipText = ref('');

let currentFile = ref(null);
let session = { id: 0, uploadId: '', objectKey: '', partSize: DEFAULT_PART_SIZE };

function storageKey(file) {
    return `toolchain_upload_${file.name}_${file.size}_${file.lastModified}`;
}

function validate(file) {
    // 不校验文件后缀：编译链压缩包格式多样，由运维侧解包，前端仅校验大小上限
    if (file.size > props.maxSize) {
        message.error('文件大小不能超过 2GB');
        return false;
    }
    return true;
}

function readLocalSession(file) {
    try {
        const raw = localStorage.getItem(storageKey(file));
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function saveLocalSession(file, data) {
    try {
        localStorage.setItem(storageKey(file), JSON.stringify(data));
    } catch (e) { /* ignore */ }
}

function clearLocalSession(file) {
    try {
        localStorage.removeItem(storageKey(file));
    } catch (e) { /* ignore */ }
}

async function handleBeforeUpload(file) {
    if (!validate(file)) return false;
    currentFile.value = file;
    currentFileName.value = file.name;
    percent.value = 0;
    status.value = 'active';
    tipText.value = '文件已选择，点击「确认上传」开始上传';
    return false;
}

// submit 由父级在表单校验通过后调用，此时才真正开始上传
async function submit() {
    if (uploading.value) return false;
    if (!currentFile.value) {
        message.error('请先选择编译链压缩包');
        return false;
    }
    await startUpload(currentFile.value);
    return status.value === 'success';
}

function handleReselect() {
    currentFile.value = null;
    currentFileName.value = '';
    percent.value = 0;
    status.value = 'active';
    tipText.value = '';
}

// 上传区内的「确认上传」：先校验表单，失败只提示不进入上传异常态
async function handleConfirmUpload() {
    if (uploading.value || !currentFile.value) return;
    try {
        await props.prepare();
    } catch (e) {
        return;
    }
    await startUpload(currentFile.value);
}

async function startUpload(file) {
    uploading.value = true;
    try {
        let uploadedParts = new Map();
        let resume = false;

        // 重新上传（带 reuploadId）：忽略本地断点，重新初始化（后端允许上传中/上传OSS失败态重新上传OSS）
        if (!props.reuploadId) {
            const local = readLocalSession(file);
            if (local && local.id) {
                session = { ...session, ...local };
                try {
                    const partsResp = await toolchainUploadedPartsAPI({ id: local.id });
                    const parts = partsResp?.data?.parts || [];
                    if (parts.length > 0) {
                        uploadedParts = new Map(parts.map((p) => [p.partNumber, p.etag]));
                        resume = true;
                    }
                } catch (e) {
                    // 会话失效，重新初始化
                }
            }
        }

        if (!session.id || !session.uploadId || !resume) {
            tipText.value = '正在初始化上传...';
            const initParams = (await props.prepare()) || {};
            const initResp = await toolchainMultipartInitAPI({
                id: props.reuploadId || 0,
                ...initParams,
                fileName: file.name,
                fileSize: file.size,
            });
            if (initResp.code !== 0) throw new Error(initResp.msg || '初始化上传失败');
            const d = initResp.data;
            session = { id: d.id, uploadId: d.uploadId, objectKey: d.objectKey, partSize: d.partSize || DEFAULT_PART_SIZE };
            saveLocalSession(file, session);
            uploadedParts = new Map();
        } else {
            tipText.value = `检测到未完成的上传，已从第 ${uploadedParts.size} 片继续`;
        }

        const partSize = session.partSize || DEFAULT_PART_SIZE;
        const total = Math.ceil(file.size / partSize);
        tipText.value = `上传中（共 ${total} 片）...`;

        const queue = [];
        for (let n = 1; n <= total; n++) {
            if (!uploadedParts.has(n)) queue.push(n);
        }

        const uploadPart = async (partNumber) => {
            const urlResp = await toolchainPartUrlAPI({ id: session.id, partNumber });
            if (urlResp.code !== 0) throw new Error(urlResp.msg || '获取分片上传地址失败');
            const blob = file.slice((partNumber - 1) * partSize, Math.min(partNumber * partSize, file.size));
            const res = await fetch(urlResp.data.url, { method: 'PUT', body: blob });
            if (!res.ok) throw new Error(`分片 ${partNumber} 上传失败`);
            const etag = res.headers.get('ETag') || res.headers.get('etag') || '';
            uploadedParts.set(partNumber, etag);
            percent.value = Math.round((uploadedParts.size / total) * 100);
            saveLocalSession(file, { ...session, parts: Array.from(uploadedParts.entries()) });
        };

        // 简单并发池
        let cursor = 0;
        const workers = Array.from({ length: Math.min(PART_CONCURRENCY, queue.length) }, async () => {
            while (cursor < queue.length) {
                const idx = cursor++;
                await uploadPart(queue[idx]);
            }
        });
        await Promise.all(workers);

        tipText.value = '正在合并分片...';
        const parts = Array.from(uploadedParts.entries())
            .map(([partNumber, etag]) => ({ partNumber, etag }))
            .sort((a, b) => a.partNumber - b.partNumber);
        const completeResp = await toolchainMultipartCompleteAPI({ id: session.id, parts, fileSize: file.size });
        if (completeResp.code !== 0) throw new Error(completeResp.msg || '合并分片失败');

        status.value = 'success';
        percent.value = 100;
        tipText.value = '上传完成';
        clearLocalSession(file);
        uploading.value = false;
        emit('success', { id: session.id, fileName: file.name, fileSize: file.size });
    } catch (e) {
        uploading.value = false;
        status.value = 'exception';
        percent.value = 0;
        tipText.value = e.message || '上传失败，可重新上传';
        emit('error', e);
    }
}

function handleRetry() {
    if (currentFile.value) {
        percent.value = 0;
        status.value = 'active';
        startUpload(currentFile.value);
    }
}

async function handleCancel() {
    try {
        if (session.id) await toolchainMultipartAbortAPI({ id: session.id, reason: '用户取消上传' });
    } catch (e) { /* ignore */ }
    if (currentFile.value) clearLocalSession(currentFile.value);
    uploading.value = false;
    status.value = 'exception';
    tipText.value = '已取消上传';
}

defineExpose({
    isUploading: computed(() => uploading.value),
    hasFile: computed(() => !!currentFileName.value),
    submit,
    getSessionId: () => session.id,
});
</script>

<style scoped lang="scss">
.mt-8 {
    margin-top: 8px;
}

.chunk-upload__dragger {
    :deep(.ant-upload-drag) {
        width: 100%;
        padding: 24px 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
    }
}

.chunk-upload__icon {
    font-size: 40px;
    color: #1677ff;
    margin-bottom: 8px;
}

.chunk-upload__text {
    font-size: 14px;
    color: #666;
    font-weight: bold;
}

.chunk-upload__hint {
    font-size: 12px;
    color: #bfbfbf;
    margin-top: 4px;
}

.chunk-upload__progress {
    padding: 12px;
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
}

.chunk-upload__filename {
    font-size: 13px;
    color: #333;
    margin-bottom: 8px;
    word-break: break-all;
}

.chunk-upload__tip {
    font-size: 12px;
    color: #999;
    margin-top: 4px;
}
</style>
