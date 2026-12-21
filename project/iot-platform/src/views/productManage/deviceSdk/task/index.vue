<template>
    <hmContainer>
        <a-card class="mt-12">
            <a-spin :spinning="loading">
                <SearchVue @search="handleSearch" />
                <div class="mb-12 toolbar">
                    <a-button v-hasPermi="'device:sdk:task:add'" type="primary" @click="handleCreate">
                        <template #icon><PlusOutlined /></template>新建任务
                    </a-button>
                    <span class="refresh-tip">任务状态每 10 秒自动刷新</span>
                </div>
                <a-table :data-source="tableData" style="width: 100%" bordered :columns="columns" row-key="id"
                    :scroll="{ x: 1900 }" @change="handlePageChange" :pagination="tablePagination">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'serialNumber'">
                            <span class="mono">{{ record.serialNumber }}</span>
                            <CopyOutlined class="copy-icon" @click="copyText(record.serialNumber)" />
                        </template>
                        <template v-else-if="column.key === 'company'">
                            {{ record.companyName || '-' }}
                        </template>
                        <template v-else-if="column.key === 'toolchain'">
                            <div>{{ record.toolchainName || '-' }}</div>
                            <div class="sub-text">ID：{{ record.toolchainId }}</div>
                        </template>
                        <template v-else-if="column.key === 'sdk'">
                            <div>{{ record.sdkServiceName || '-' }}</div>
                            <div class="sub-text">{{ record.sdkTag || '-' }}</div>
                        </template>
                        <template v-else-if="column.key === 'product'">
                            <div>{{ record.productName || '-' }}</div>
                            <div class="sub-text">ID：{{ record.productId }}</div>
                        </template>
                        <template v-else-if="column.key === 'buildNumber'">
                            <a v-if="record.buildNumber" @click="handleBuildDetail(record)">{{ record.buildNumber }}</a>
                            <span v-else>-</span>
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
                        </template>
                        <template v-else-if="column.key === 'duration'">
                            <span v-if="record.status === 2">（进行中）</span>
                            <span v-else-if="record.status === 1">-</span>
                            <span v-else>{{ record.duration ? `${record.duration}s` : '-' }}</span>
                        </template>
                        <template v-else-if="column.key === 'createdAt'">
                            {{ formatTime(record.createdAt) }}
                        </template>
                        <template v-else-if="column.key === 'action'">
                            <a-space :size="4" wrap>
                                <a-button type="link" size="small" @click="handleBuildDetail(record)">
                                    <template #icon><ProfileOutlined /></template>构建详情
                                </a-button>
                                <a-button type="link" size="small" :disabled="!canViewLog(record.status)"
                                    @click="handleLog(record)">
                                    <template #icon><FileTextOutlined /></template>日志
                                </a-button>
                                <a-button v-hasPermi="'device:sdk:task:download'" type="link" size="small" :disabled="record.status !== 3" @click="handleDownload(record)">
                                    <template #icon><DownloadOutlined /></template>下载
                                </a-button>
                                <a-button type="link" size="small"
                                    :disabled="![3, 4].includes(record.status)" @click="handleRecompile(record)">
                                    <template #icon><RedoOutlined /></template>再次编译
                                </a-button>
                                <a-button type="link" size="small" danger :disabled="![1, 2].includes(record.status)"
                                    @click="handleCancel(record)">
                                    <template #icon><StopOutlined /></template>取消
                                </a-button>
                            </a-space>
                        </template>
                    </template>
                </a-table>
            </a-spin>
        </a-card>

        <CompileTaskDrawer v-model="taskDrawerVisible" :recompile-row="recompileRow" @success="handleSuccess" />
        <BuildDetailDrawer v-model="buildDetailVisible" :task-id="currentId" />
        <CompileLogDrawer v-model="logVisible" :row="currentRow" />
    </hmContainer>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { App } from 'antdv-next';
import {
    PlusOutlined, CopyOutlined, ProfileOutlined, FileTextOutlined, DownloadOutlined,
    RedoOutlined, StopOutlined,
} from '@antdv-next/icons';
import { useAppStore } from '@/stores/app';
import {
    getCompileTaskListAPI, cancelCompileTaskAPI, downloadCompileArtifactAPI,
} from '@/api/productManage/deviceSdk.js';
import { TASK_STATUS_MAP } from '../constants.js';
import SearchVue from './search.vue';
import CompileTaskDrawer from './CompileTaskDrawer.vue';
import BuildDetailDrawer from './BuildDetailDrawer.vue';
import CompileLogDrawer from './CompileLogDrawer.vue';

const { message, modal } = App.useApp();
const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const loading = ref(false);
const tableData = ref([]);
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const searchParams = ref({});

const taskDrawerVisible = ref(false);
const buildDetailVisible = ref(false);
const logVisible = ref(false);
const currentRow = ref(null);
const currentId = ref(0);
const recompileRow = ref(null);
let timer = null;

const columns = computed(() => {
    const cols = [{ title: '流水号', key: 'serialNumber', width: 200 }];
    if (isPlatform.value) cols.push({ title: '所属企业', key: 'company', width: 140 });
    cols.push(
        { title: '编译链', key: 'toolchain', width: 180 },
        { title: 'SDK服务/版本', key: 'sdk', width: 160 },
        { title: '目标产品', key: 'product', width: 160 },
        { title: '构建号', key: 'buildNumber', width: 140 },
        { title: '状态', key: 'status', width: 100 },
        { title: '耗时', key: 'duration', width: 100 },
        { title: '创建时间', key: 'createdAt', width: 170 },
        { title: '操作', key: 'action', width: 360, fixed: 'right' },
    );
    return cols;
});

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}));

function statusLabel(s) {
    return TASK_STATUS_MAP[s]?.label || '-';
}
function statusColor(s) {
    return TASK_STATUS_MAP[s]?.color || 'default';
}
function canViewLog(s) {
    return [2, 3, 4].includes(s);
}
function formatTime(ms) {
    if (!ms) return '-';
    const d = new Date(Number(ms));
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
async function copyText(text) {
    try {
        await navigator.clipboard.writeText(String(text));
        message.success('已复制');
    } catch (e) {
        message.error('复制失败');
    }
}

async function getList(silent = false) {
    if (!silent) loading.value = true;
    try {
        const res = await getCompileTaskListAPI({
            ...searchParams.value,
            page: page.value,
            pageSize: pageSize.value,
        });
        if (res.code === 0) {
            tableData.value = res.data?.list || [];
            total.value = res.data?.page?.totalCount || 0;
        }
    } finally {
        if (!silent) loading.value = false;
    }
}

function hasActiveTask() {
    return tableData.value.some((t) => [1, 2].includes(t.status));
}

function startPolling() {
    stopPolling();
    timer = setInterval(() => {
        if (hasActiveTask()) getList(true);
    }, 10000);
}
function stopPolling() {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
}

function handleSearch(params) {
    searchParams.value = params;
    page.value = 1;
    getList();
}
function handlePageChange(pager) {
    page.value = pager.current;
    pageSize.value = pager.pageSize;
    getList();
}
function handleCreate() {
    recompileRow.value = null;
    taskDrawerVisible.value = true;
}
function handleRecompile(record) {
    recompileRow.value = { ...record };
    taskDrawerVisible.value = true;
}
function handleBuildDetail(record) {
    currentId.value = record.id;
    buildDetailVisible.value = true;
}
function handleLog(record) {
    currentRow.value = { ...record };
    logVisible.value = true;
}
function handleSuccess() {
    getList();
}

async function handleDownload(record) {
    try {
        const blob = await downloadCompileArtifactAPI(record.id);
        if (!(blob instanceof Blob)) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${record.serialNumber || 'artifact'}.tar.gz`;
        a.click();
        URL.revokeObjectURL(url);
    } catch (e) {
        message.error('产物下载失败');
    }
}

function handleCancel(record) {
    modal.confirm({
        title: '取消确认',
        content: `确定取消任务「${record.serialNumber}」吗？`,
        okText: '确定取消',
        okType: 'danger',
        cancelText: '返回',
        onOk: async () => {
            const res = await cancelCompileTaskAPI({ id: record.id });
            if (res.code === 0) {
                message.success('已取消');
                getList();
            }
        },
    });
}

onMounted(() => {
    getList();
    startPolling();
});
onUnmounted(stopPolling);
</script>

<style scoped lang="scss">
.mb-12 {
    margin-bottom: 12px;
}
.toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
}
.refresh-tip {
    font-size: 12px;
    color: #999;
}
.mono {
    font-family: monospace;
}
.sub-text {
    font-size: 12px;
    color: #999;
    margin-top: 2px;
}
.copy-icon {
    margin-left: 4px;
    color: #1677ff;
    cursor: pointer;
}
</style>
