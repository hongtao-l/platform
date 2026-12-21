<template>
    <a-upload :headers="uploadHeader" v-model:file-list="fileList" :max-count="limit" :action="action" :accept
        class="once-upload" :list-type="props.listType" ref="fileUploadRef" @preview="handlePreview"
        :class="{ 'hide-upload': fileList.length >= limit }" @change="handleChange" @remove="handleRemove"
        :before-upload="beforeUpload">
        <div v-if="props.listType === 'text'" class="upload-trigger">
            <PlusOutlined />
            <span>上传文件</span>
        </div>
        <template v-else>
            <PlusOutlined />
        </template>
    </a-upload>
    <a-image v-if="showPreview" :preview="{ open: showPreview, onOpenChange: v => showPreview = v }"
        :src="srcList[0]" style="display:none" />
</template>
<script setup>
import { useAppStore } from '@/stores/app';
import { App } from 'antdv-next';
import { PlusOutlined } from '@antdv-next/icons';
import { computed, ref, watch } from 'vue';
const { message } = App.useApp();
const showPreview = ref(false);

const props = defineProps({
    size: { type: String, default: "148" },
    limit: { type: Number, default: 1 },
    uploadUrl: { type: String, default: "/common/uploadCos" },
    accept: { type: String, default: ".png,.jpg,.jpeg" },
    listType: { type: String, default: "picture-card" },
})
// 声明 focus/blur：组件是多根节点（a-upload + a-image），
// a-form-item 注入的 onFocus/onBlur 若不声明 emits 会作为 attrs fallthrough 到多根导致警告
defineEmits(['focus', 'blur'])
const modelValue = defineModel({ type: Array, default: () => [] });

const action = computed(() => {
    return `${import.meta.env.VITE_APP_BASE_API}${props.uploadUrl}`
})
const appStore = useAppStore();

const uploadHeader = computed(() => {
    return { Authorization: appStore.requestToken }

})
const fileList = ref([]);
const fileUploadRef = ref();

let internalUpdate = false;

// 外部 v-model 变化时同步到 fileList
watch(modelValue, (urls) => {
    if (internalUpdate) {
        internalUpdate = false;
        return;
    }
    if (Array.isArray(urls) && urls.length > 0) {
        fileList.value = urls.map((url, i) => ({
            name: url.split("/").pop(),
            status: "done",
            uid: i,
            url,
        }));
    } else {
        fileList.value = [];
    }
}, { immediate: true });

// fileList 变化时同步回 v-model
function syncModel() {
    internalUpdate = true;
    modelValue.value = fileList.value
        .filter(f => f.status === "done")
        .map(f => f.url);
}

function getFileExt(url) {
    return url.split(".").pop();
}


const srcList = ref([])
const uploadSize = computed(() => props.size + "px")
const accept = computed(() => props.accept);
function handlePreview(e) {
    const ext = getFileExt(e.url || e.name || "");
    if (ext === "pdf") {
        return;
    }
    srcList.value = [e.url];
    showPreview.value = true;
}
function handleChange({ file }) {
    if (file.status === 'done') {
        handleSuccess(file.response, file);
        return;
    }
    // 移除项：antdv 已把该项从 fileList 摘掉，再同步一次作兜底
    if (file.status === 'removed') syncModel();
}
function handleSuccess(e, file) {
    const url = e.data.fileUrl
    file.url = (new URL(url, location.origin)).href;
    syncModel();
}

// antdv 的 onRemove 在内部 removeFileItem 之前触发（真正移除在微任务里），
// 此时 fileList 仍包含被删项，直接 syncModel 会把旧列表写回 v-model，
// 导致「删除后保存不生效」。这里先按 uid/url 排除被删项再同步。
function handleRemove(file) {
    const isSame = (f) =>
        (file?.uid !== undefined && f.uid === file.uid) ||
        (!!file?.url && f.url === file.url);
    internalUpdate = true;
    modelValue.value = fileList.value
        .filter((f) => !isSame(f))
        .filter((f) => f.status === 'done')
        .map((f) => f.url);
}

function beforeUpload(e) {
    const ext = getFileExt(e.name);
    const acceptList = props.accept.split(",").filter(Boolean);
    if (!acceptList.includes("." + ext)) {
        const formats = acceptList.map(f => f.replace(".", "")).join("、");
        message.error(`请上传${formats}格式的文件`);
        return false
    }
}

defineExpose({
    getFileListStatus() {
        if (fileList.value.length <= 0) {
            return "请上传图片";
        }
        const awaitUploadFile = fileList.value.filter(e => e.status === "uploading");
        if (awaitUploadFile.length > 0) {
            return "请等待图片上传完毕";
        }
        return true
    },
    getFileListStr() {
        const uploadFile = fileList.value.filter(e => e.status === "done");
        return uploadFile.map(e => e.url).join(",")
    },
    
    getFileListValue() {
         const uploadFile = fileList.value.filter(e => e.status === "done");
        return uploadFile.map(e => e.url);
    }
})
</script>

<style scoped lang="scss">
// 达到上限时只隐藏上传按钮（antdv 中按钮是 appendAction，挂在 upload-list 里；
// 不能隐藏 .ant-upload-wrapper 根节点，否则已上传的图片/文件列表也会一起被隐藏）
.hide-upload {
    :deep(.ant-upload-list) .ant-upload-select {
        display: none !important;
    }
}

.once-upload {
    // 尺寸样式只对 picture-card（图片卡片）生效；text 模式按钮由 .upload-trigger 自适应
    :deep(.ant-upload-list-picture-card) .ant-upload-select {
        width: v-bind(uploadSize);
        height: v-bind(uploadSize);
    }

    :deep(.ant-upload-list-picture-card) .ant-upload-list-item-container {
        width: v-bind(uploadSize);
        height: v-bind(uploadSize);
    }
}

.upload-trigger {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border: 1px dashed #d9d9d9;
    border-radius: 4px;
    cursor: pointer;
    color: #666;
    font-size: 14px;

    &:hover {
        border-color: #1677ff;
        color: #1677ff;
    }

    .anticon {
        font-size: 16px;
    }
}
</style>
