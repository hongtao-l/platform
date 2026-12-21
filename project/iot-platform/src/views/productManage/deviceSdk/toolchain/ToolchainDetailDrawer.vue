<template>
    <a-drawer v-model:open="visible" :size="720" destroy-on-hidden :mask="{ closable: false }">
        <template #title>
            <span style="font-weight: 600; font-size: 16px;">编译链详情</span>
        </template>
        <a-spin :spinning="loading">
            <template v-if="info">
                <a-space class="mb-12">
                    <span class="detail-name">{{ info.name }}</span>
                    <a-tag :color="statusColor(info.status)">{{ statusLabel(info.status) }}</a-tag>
                </a-space>
                <a-alert v-if="(info.status === 2 || info.status === 4) && info.failReason" type="error" :message="info.failReason"
                    class="mb-12" show-icon />
                <a-descriptions bordered :column="2" size="small" class="mb-16" :items="infoItems" />

                <h4 class="section-title">关联编译任务（最近10次）</h4>
                <a-table :data-source="tasks" :columns="taskColumns" row-key="id" size="small" :pagination="false"
                    :locale="{ emptyText: '暂无关联任务' }">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'sdk'">
                            {{ record.sdkServiceName || '-' }}
                            <span v-if="record.sdkTag" class="sub-text">({{ record.sdkTag }})</span>
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-tag :color="taskColor(record.status)">{{ taskLabel(record.status) }}</a-tag>
                        </template>
                        <template v-else-if="column.key === 'duration'">
                            {{ record.duration ? `${record.duration}s` : '-' }}
                        </template>
                        <template v-else-if="column.key === 'createdAt'">
                            {{ formatTime(record.createdAt) }}
                        </template>
                    </template>
                </a-table>
            </template>
        </a-spin>
    </a-drawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { getToolchainDetailAPI } from '@/api/productManage/deviceSdk.js';
import { TOOLCHAIN_STATUS_MAP, TASK_STATUS_MAP, formatFileSize } from '../constants.js';

const props = defineProps({ toolchainId: { type: Number, default: 0 } });

const visible = defineModel({ type: Boolean, default: false });
const loading = ref(false);
const info = ref(null);
const tasks = ref([]);

const infoItems = computed(() => {
    const d = info.value || {};
    return [
        { label: '流水号', content: d.serialNumber || '-' },
        { label: '企业名称', content: d.vendor || '-' },
        { label: '所属企业', content: d.companyName || d.companyId || '-' },
        { label: '地址', content: d.fileUrl || '-' },
        { label: '文件大小', content: formatFileSize(d.fileSize) },
        { label: '上传时间', content: formatTime(d.createdAt) },
        { label: '编译链地址(TOOLCHAIN_ROOT)', content: d.toolchainRoot || '-' },
        { label: '备注', content: d.remark || '-' },
    ];
});

const taskColumns = [
    { title: 'SDK服务', key: 'sdk', width: 180 },
    { title: '目标产品', dataIndex: 'productName', key: 'productName', width: 140 },
    { title: '状态', key: 'status', width: 100 },
    { title: '耗时', key: 'duration', width: 90 },
    { title: '创建时间', key: 'createdAt', width: 170 },
];

function statusLabel(s) {
    return TOOLCHAIN_STATUS_MAP[s]?.label || '-';
}
function statusColor(s) {
    return TOOLCHAIN_STATUS_MAP[s]?.color || 'default';
}
function taskLabel(s) {
    return TASK_STATUS_MAP[s]?.label || '-';
}
function taskColor(s) {
    return TASK_STATUS_MAP[s]?.color || 'default';
}
function formatTime(ms) {
    if (!ms) return '-';
    const d = new Date(Number(ms));
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function getDetail() {
    if (!props.toolchainId) return;
    loading.value = true;
    try {
        const res = await getToolchainDetailAPI(props.toolchainId);
        if (res.code === 0) {
            info.value = res.data?.info || null;
            tasks.value = res.data?.tasks || [];
        }
    } finally {
        loading.value = false;
    }
}

watch(visible, (val) => {
    if (val) getDetail();
});
</script>

<style scoped lang="scss">
.mb-12 {
    margin-bottom: 12px;
}
.mb-16 {
    margin-bottom: 16px;
}
.detail-name {
    font-size: 16px;
    font-weight: 600;
}
.section-title {
    margin: 8px 0 12px;
    font-size: 14px;
    font-weight: 600;
}
.sub-text {
    font-size: 12px;
    color: #999;
}
.ellipsis {
    display: inline-block;
    max-width: 460px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
}
.copy-icon {
    margin-left: 4px;
    color: #1677ff;
    cursor: pointer;
}
</style>
