<template>
    <a-drawer v-model:open="visible" :size="600" destroy-on-hidden :mask="{ closable: false }">
        <template #title>
            <span style="font-weight: 600; font-size: 16px;">构建详情</span>
        </template>
        <a-spin :spinning="loading">
            <template v-if="detail">
                <a-space class="mb-12">
                    <span class="mono">{{ detail.serialNumber }}</span>
                    <a-tag :color="statusColor(detail.status)">{{ statusLabel(detail.status) }}</a-tag>
                </a-space>
                <a-descriptions bordered :column="2" size="small" class="mb-16" :items="summaryItems" />

                <a-divider orientation="left">基础信息</a-divider>
                <a-descriptions bordered :column="2" size="small" class="mb-16" :items="basicItems" />

                <a-divider orientation="left">SDK功能开关</a-divider>
                <a-descriptions bordered :column="2" size="small" class="mb-16" :items="switchItems" />

                <a-divider orientation="left">编译选项</a-divider>
                <a-descriptions bordered :column="2" size="small" class="mb-16" :items="optionItems" />

                <a-alert type="info" show-icon
                    message="编译链地址与 SDK 源码仓库地址由平台随构建参数传给运维平台，不在页面展示。" />
            </template>
        </a-spin>
    </a-drawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useAppStore } from '@/stores/app';
import { getCompileTaskDetailAPI } from '@/api/productManage/deviceSdk.js';
import { TASK_STATUS_MAP } from '../constants.js';

const props = defineProps({ taskId: { type: Number, default: 0 } });
const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const visible = defineModel({ type: Boolean, default: false });
const loading = ref(false);
const detail = ref(null);

const summaryItems = computed(() => {
    const d = detail.value || {};
    return [
        { label: '创建时间', content: formatTime(d.createdAt) },
        { label: '耗时', content: d.duration ? `${d.duration}s` : '-' },
    ];
});

const basicItems = computed(() => {
    const d = detail.value || {};
    const items = [];
    if (isPlatform.value) {
        items.push({ label: '所属企业', content: d.companyName || d.companyId || '-' });
    }
    items.push(
        { label: '编译链', content: `${d.toolchainName || '-'}（ID:${d.toolchainId}）` },
        { label: '依赖库路径', content: d.toolchainLibPath || '-' },
        { label: '目标产品', content: `${d.productName || '-'}（ID:${d.productId}）` },
        { label: 'IOT类目', content: d.categoryName || '-' },
        { label: 'SDK服务', content: d.sdkServiceName || '-' },
        { label: 'SDK版本', content: d.sdkTag || '-' },
        { label: '构建号', content: d.buildNumber || '-' },
    );
    return items;
});

const switchItems = computed(() => {
    const d = detail.value || {};
    return [
        { label: 'MBEDTLS库编译', content: onOff(d.enableMbedtls) },
        { label: 'webrtc', content: onOff(d.enableWebrtc) },
        { label: '国标', content: onOff(d.enableGb28181) },
        { label: 'onvif', content: onOff(d.enableOnvif) },
        { label: 'rtsp', content: onOff(d.enableRtsp) },
        { label: 'RF', content: onOff(d.enableRf) },
    ];
});

const optionItems = computed(() => {
    const d = detail.value || {};
    return [
        { label: '库类型', content: d.buildLibType },
        { label: '构建类型', content: d.buildType },
        { label: '适配层系统', content: `Linux（COS_OS=${d.cosOs}）` },
    ];
});

function statusLabel(s) {
    return TASK_STATUS_MAP[s]?.label || '-';
}
function statusColor(s) {
    return TASK_STATUS_MAP[s]?.color || 'default';
}
function onOff(v) {
    return Number(v) === 1 ? 'ON' : 'OFF';
}
function formatTime(ms) {
    if (!ms) return '-';
    const d = new Date(Number(ms));
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function getDetail() {
    if (!props.taskId) return;
    loading.value = true;
    try {
        const res = await getCompileTaskDetailAPI(props.taskId);
        if (res.code === 0) detail.value = res.data;
    } finally {
        loading.value = false;
    }
}

watch(visible, (val) => {
    if (val) getDetail();
});
</script>

<style scoped lang="scss">
.mb-12 { margin-bottom: 12px; }
.mb-16 { margin-bottom: 16px; }
.mono { font-family: monospace; }
</style>
