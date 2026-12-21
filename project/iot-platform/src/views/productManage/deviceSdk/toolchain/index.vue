<template>
    <hmContainer>
        <a-card class="mt-12">
            <a-spin :spinning="loading">
                <SearchVue @search="handleSearch" />
                <div class="mb-12 toolbar">
                    <a-space :size="8">
                        <a-button v-hasPermi="'device:sdk:toolchain:upload'" type="primary" @click="handleUpload">
                            <template #icon>
                                <UploadOutlined />
                            </template>上传编译链
                        </a-button>
                        <a-button v-hasPermi="'device:sdk:toolchain:downloadDemo'" @click="handleDownloadDemo">
                            <template #icon>
                                <DownloadOutlined />
                            </template>下载编译链目录结构 demo
                        </a-button>
                    </a-space>
                    <span class="refresh-tip">状态每 10 秒自动刷新</span>
                </div>
                <a-table :data-source="tableData" style="width: 100%" bordered :columns="columns" row-key="id"
                    :scroll="{ x: 1500 }" @change="handlePageChange" :pagination="tablePagination">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'name'">
                            <div>
                                <a-button type="link" size="small" class="p-0" @click="handleDetail(record)">
                                    {{ record.name }}
                                </a-button>
                            </div>
                            <div class="sub-text">
                                {{ record.serialNumber }}
                                <CopyOutlined class="copy-icon" @click="copyText(record.serialNumber)" />
                            </div>
                        </template>
                        <template v-else-if="column.key === 'company'">
                            {{ record.companyName || '-' }}
                        </template>
                        <template v-else-if="column.key === 'remark'">
                            <a-tooltip v-if="record.remark" :title="record.remark">
                                <span class="ellipsis">{{ record.remark }}</span>
                            </a-tooltip>
                            <span v-else>-</span>
                        </template>
                        <template v-else-if="column.key === 'fileUrl'">
                            <template v-if="record.fileUrl">
                                <a-tooltip :title="record.fileUrl">
                                    <span class="ellipsis">{{ record.fileUrl }}</span>
                                </a-tooltip>
                                <CopyOutlined class="copy-icon" @click="copyText(record.fileUrl)" />
                            </template>
                            <span v-else>-</span>
                        </template>
                        <template v-else-if="column.key === 'fileSize'">
                            {{ formatFileSize(record.fileSize) }}
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-tooltip v-if="(record.status === 2 || record.status === 4) && record.failReason"
                                :title="record.failReason">
                                <a-tag :color="statusColor(record.status)">
                                    {{ statusLabel(record.status) }}
                                </a-tag>
                            </a-tooltip>
                            <a-tag v-else :color="statusColor(record.status)">
                                {{ statusLabel(record.status) }}
                            </a-tag>
                        </template>
                        <template v-else-if="column.key === 'updatedAt'">
                            {{ formatTime(record.updatedAt) }}
                        </template>
                        <template v-else-if="column.key === 'action'">
                            <a-space :size="4" wrap>
                                <a-button v-hasPermi="'device:sdk:toolchain:reuploadOss'" v-if="record.status === 1 || record.status === 2" type="link" size="small"
                                    @click="handleReupload(record)">
                                    <template #icon>
                                        <RedoOutlined />
                                    </template>重新上传OSS
                                </a-button>
                                <a-button v-hasPermi="'device:sdk:toolchain:reuploadOps'" v-if="record.status === 4" type="link" size="small"
                                    @click="handleOpsReupload(record)">
                                    <template #icon>
                                        <RedoOutlined />
                                    </template>重新上传运维系统
                                </a-button>
                                <a-button v-hasPermi="'device:sdk:toolchain:edit'" v-if="record.status === 10" type="link" size="small"
                                    @click="handleEdit(record)">
                                    <template #icon>
                                        <EditOutlined />
                                    </template>编辑
                                </a-button>
                                <a-button v-hasPermi="'device:sdk:toolchain:delete'" v-if="record.status === 1 || record.status === 2" type="link" size="small" danger
                                    @click="handleDelete(record)">
                                    <template #icon>
                                        <DeleteOutlined />
                                    </template>删除
                                </a-button>
                            </a-space>
                        </template>
                    </template>
                </a-table>
            </a-spin>
        </a-card>

        <UploadToolchainModal v-model="uploadVisible" :is-platform="isPlatform" :reupload-row="reuploadRow"
            @success="handleSuccess" />
        <EditToolchainModal v-model="editVisible" :row="currentRow" @success="handleSuccess" />
        <ToolchainDetailDrawer v-model="detailVisible" :toolchain-id="currentRow?.id" />
    </hmContainer>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { App } from 'antdv-next';
import {
    UploadOutlined, EditOutlined, DeleteOutlined, RedoOutlined, CopyOutlined, DownloadOutlined,
} from '@antdv-next/icons';
import { useAppStore } from '@/stores/app';
import { getToolchainListAPI, deleteToolchainAPI, toolchainOpsReuploadAPI } from '@/api/productManage/deviceSdk.js';
import {
    TOOLCHAIN_STATUS_MAP, formatFileSize,
    buildToolchainDemoFileName, buildToolchainDemoUrl,
} from '../constants.js';
import SearchVue from './search.vue';
import UploadToolchainModal from './UploadToolchainModal.vue';
import EditToolchainModal from './EditToolchainModal.vue';
import ToolchainDetailDrawer from './ToolchainDetailDrawer.vue';

const { message, modal } = App.useApp();
const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const loading = ref(false);
const tableData = ref([]);
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const searchParams = ref({});

const uploadVisible = ref(false);
const editVisible = ref(false);
const detailVisible = ref(false);
const currentRow = ref(null);
const reuploadRow = ref(null);
let timer = null;

const columns = computed(() => {
    const cols = [
        { title: '编译链名称', key: 'name', width: 220 },
    ];
    if (isPlatform.value) cols.push({ title: '所属企业', key: 'company', width: 160 });
    cols.push(
        { title: '备注', key: 'remark', width: 180 },
        { title: '地址', key: 'fileUrl', width: 260 },
        { title: '文件大小', key: 'fileSize', width: 120 },
        { title: '状态', key: 'status', width: 120 },
        { title: '更新时间', key: 'updatedAt', width: 180 },
        { title: '操作', key: 'action', width: 220, fixed: 'right' },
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
    return TOOLCHAIN_STATUS_MAP[s]?.label || '-';
}
function statusColor(s) {
    return TOOLCHAIN_STATUS_MAP[s]?.color || 'default';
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
        const res = await getToolchainListAPI({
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

// 存在「上传OSS中(1) / 上传运维系统中(3)」等过渡态时轮询刷新，直至进入终态
function hasPendingRow() {
    return tableData.value.some((t) => t.status === 1 || t.status === 3);
}
function startPolling() {
    stopPolling();
    timer = setInterval(() => {
        if (hasPendingRow()) getList(true);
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

function handleUpload() {
    reuploadRow.value = null;
    uploadVisible.value = true;
}

// 下载编译链目录结构 demo：纯前端静态资源（front/public/demo.zip，随构建产物发布），不走后端接口。
// 通过 fetch + blob 而非直接 location.href，是为了能用 <a download> 指定保存文件名——
// 浏览器会忽略跨源 href 上的 download 属性、file:// 与部分内嵌场景也会忽略，blob URL 无此限制。
async function handleDownloadDemo() {
    const url = buildToolchainDemoUrl(import.meta.env.BASE_URL);
    let blobUrl = '';
    try {
        // 加时间戳绕过静态资源的强缓存，确保取到本次构建发布的包
        const res = await fetch(`${url}?t=${Date.now()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = buildToolchainDemoFileName();
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (e) {
        message.error('下载失败，请稍后重试');
    } finally {
        // 过早 revoke 会导致部分浏览器中断下载，故延时释放
        if (blobUrl) setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    }
}
function handleReupload(record) {
    reuploadRow.value = { ...record };
    uploadVisible.value = true;
}
// 重新上传运维系统：压缩包已在 COS，仅重触发同步到编译服务器（无需重新分片上传）
function handleOpsReupload(record) {
    modal.confirm({
        title: '重新上传运维系统',
        content: `确定将编译链「${record.name}」重新同步到编译服务器吗？`,
        okText: '重新上传',
        cancelText: '取消',
        onOk: async () => {
            await toolchainOpsReuploadAPI(record.id);
            message.success('已触发重新上传，请稍后查看状态');
            getList();
        },
    });
}
function handleEdit(record) {
    currentRow.value = { ...record };
    editVisible.value = true;
}
function handleDetail(record) {
    currentRow.value = { ...record };
    detailVisible.value = true;
}
function handleSuccess() {
    getList();
}

function handleDelete(record) {
    modal.confirm({
        title: '删除确认',
        content: `确定删除编译链「${record.name}」吗？删除后不可恢复。`,
        okText: '删除',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
            const res = await deleteToolchainAPI(record.id);
            if (res.code === 0) {
                message.success('删除成功');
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
.p-0 {
    padding: 0;
}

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

.sub-text {
    font-size: 12px;
    color: #999;
    margin-top: 2px;
}

.ellipsis {
    display: inline-block;
    max-width: 200px;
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
