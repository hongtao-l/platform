<template>
    <a-drawer v-model:open="visible" :size="760" destroy-on-hidden :mask-closable="false">
        <template #title>
            <span style="font-weight: 600; font-size: 16px;">编译日志</span>
        </template>
        <template v-if="row">
            <div class="summary">
                <span class="mono">{{ row.serialNumber }}</span>
                <a-tag :color="statusColor(row.status)" class="ml-8">{{ statusLabel(row.status) }}</a-tag>
            </div>
            <div class="summary-sub">
                {{ row.toolchainName }} → {{ row.sdkServiceName }}({{ row.sdkTag }}) → {{ row.productName }}
            </div>
            <a-descriptions :column="3" size="small" class="mb-12" :items="summaryItems" />

            <a-space class="mb-12">
                <a-input v-model:value="keyword" placeholder="搜索日志关键字" allow-clear style="width: 260px">
                    <template #prefix><SearchOutlined /></template>
                </a-input>
                <a-button type="primary" @click="getLog"><template #icon><SearchOutlined /></template>搜索</a-button>
                <a-button :disabled="!content" @click="downloadLog">
                    <template #icon><DownloadOutlined /></template>下载完整日志
                </a-button>
            </a-space>

            <a-spin :spinning="loading">
                <div class="log-box" ref="logBoxRef">
                    <div v-if="!content" class="log-empty">
                        {{ row.status === 1 ? '排队中，暂无日志' : '暂无日志' }}
                    </div>
                    <div v-else v-html="highlighted"></div>
                </div>
            </a-spin>
        </template>
    </a-drawer>
</template>

<script setup>
import { App } from 'antdv-next';
import { SearchOutlined, DownloadOutlined } from '@antdv-next/icons';
import { computed, ref, watch } from 'vue';
import { getCompileTaskLogAPI } from '@/api/productManage/deviceSdk.js';
import { TASK_STATUS_MAP, buildCompileLogFileName } from '../constants.js';

const props = defineProps({ row: { type: Object, default: null } });
const { message } = App.useApp();

const visible = defineModel({ type: Boolean, default: false });
const loading = ref(false);
const content = ref('');
const keyword = ref('');
const logBoxRef = ref();
let timer = null;

function statusLabel(s) {
    return TASK_STATUS_MAP[s]?.label || '-';
}
function statusColor(s) {
    return TASK_STATUS_MAP[s]?.color || 'default';
}
function formatTime(ms) {
    if (!ms) return '-';
    const d = new Date(Number(ms));
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

const summaryItems = computed(() => {
    const d = props.row || {};
    return [
        { label: '构建号', content: d.buildNumber || '-' },
        { label: '创建时间', content: formatTime(d.createdAt) },
        { label: '耗时', content: d.duration ? `${d.duration}s` : '-' },
    ];
});

const highlighted = computed(() => {
    if (!content.value) return '';
    const lines = content.value.split('\n');
    const kw = keyword.value;
    return lines
        .map((line) => {
            let safe = escapeHtml(line);
            if (kw) {
                const safeKw = escapeHtml(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                safe = safe.replace(new RegExp(safeKw, 'gi'), (m) => `<mark>${m}</mark>`);
            }
            let cls = 'log-line';
            const upper = line.toUpperCase();
            if (line.includes('ERROR') || upper.includes('ERROR')) cls += ' log-error';
            else if (line.includes('WARNING') || upper.includes('WARNING')) cls += ' log-warning';
            return `<div class="${cls}">${safe || '&nbsp;'}</div>`;
        })
        .join('');
});

async function getLog() {
    if (!props.row?.id) return;
    loading.value = true;
    try {
        const res = await getCompileTaskLogAPI({ id: props.row.id, keyword: keyword.value || undefined });
        if (res.code === 0) content.value = res.data?.content || '';
    } finally {
        loading.value = false;
    }
}

function downloadLog() {
    const blob = new Blob([content.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildCompileLogFileName(props.row);
    a.click();
    URL.revokeObjectURL(url);
}

function startPolling() {
    stopPolling();
    if (props.row && [1, 2].includes(props.row.status)) {
        timer = setInterval(getLog, 5000);
    }
}
function stopPolling() {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
}

watch(visible, (val) => {
    if (val) {
        content.value = '';
        keyword.value = '';
        getLog();
        startPolling();
    } else {
        stopPolling();
    }
});
</script>

<style scoped lang="scss">
.ml-8 { margin-left: 8px; }
.mb-12 { margin-bottom: 12px; }
.mono { font-family: monospace; }
.summary {
    display: flex;
    align-items: center;
}
.summary-sub {
    font-size: 12px;
    color: #999;
    margin: 4px 0 12px;
}
.log-box {
    background: #1e1e1e;
    color: #d4d4d4;
    font-family: 'Menlo', 'Consolas', monospace;
    font-size: 12px;
    line-height: 1.6;
    padding: 12px;
    border-radius: 6px;
    max-height: 460px;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-all;
}
.log-empty {
    color: #888;
    text-align: center;
    padding: 24px 0;
}
:deep(.log-error) { color: #f56c6c; }
:deep(.log-warning) { color: #e6a23c; }
:deep(mark) { background: #fadb14; color: #000; }
</style>
