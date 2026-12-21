<template>
    <hmContainer>
        <a-card class="mt-12">
            <template v-if="!isPlatform">
                <a-empty description="无访问权限" />
            </template>
            <template v-else>
                <div class="sdk-layout">
                    <div class="sdk-sidebar">
                        <div class="sdk-sidebar__title">IOT类目</div>
                        <a-spin :spinning="categoryLoading">
                            <template v-if="categories.length">
                                <div v-for="c in categories" :key="c.categoryId" class="sdk-category"
                                    :class="{ active: c.categoryId === activeCategoryId }"
                                    @click="handleCategoryChange(c)">
                                    <span class="sdk-category__name">{{ c.categoryName }}</span>
                                    <span class="sdk-category__count">{{ c.serviceCount }}</span>
                                </div>
                            </template>
                            <a-empty v-else description="暂无IOT类目，请在物模型管理中添加" />
                        </a-spin>
                    </div>
                    <div class="sdk-content">
                        <div class="mb-12">
                            <a-button v-hasPermi="'device:sdk:sdkVersion:add'" type="primary" :disabled="!activeCategoryId" @click="handleAdd">
                                <template #icon><PlusOutlined /></template>新增SDK服务
                            </a-button>
                        </div>
                        <a-table :data-source="services" style="width: 100%" bordered :columns="columns"
                            row-key="id" :pagination="false" :loading="serviceLoading"
                            :locale="{ emptyText: '该类目下暂无SDK服务' }">
                            <template #bodyCell="{ column, record }">
                                <template v-if="column.key === 'repoUrl'">
                                    <a-tooltip :title="record.repoUrl">
                                        <span class="ellipsis">{{ record.repoUrl }}</span>
                                    </a-tooltip>
                                    <CopyOutlined class="copy-icon" @click="copyText(record.repoUrl)" />
                                </template>
                                <template v-else-if="column.key === 'descr'">
                                    {{ record.descr || '-' }}
                                </template>
                                <template v-else-if="column.key === 'status'">
                                    <a-tag :color="record.status === 1 ? 'success' : 'default'">
                                        {{ record.status === 1 ? '上线' : '已下线' }}
                                    </a-tag>
                                </template>
                                <template v-else-if="column.key === 'createdAt'">
                                    {{ formatTime(record.createdAt) }}
                                </template>
                                <template v-else-if="column.key === 'action'">
                                    <a-space :size="4">
                                        <a-button v-hasPermi="'device:sdk:sdkVersion:edit'" type="link" size="small" @click="handleEdit(record)">
                                            <template #icon><EditOutlined /></template>编辑
                                        </a-button>
                                        <a-button v-if="record.status === 1" type="link" size="small" danger
                                            @click="handleOffline(record)">
                                            <template #icon><StopOutlined /></template>下线
                                        </a-button>
                                        <a-button v-else type="link" size="small" @click="handleOnline(record)">
                                            <template #icon><CheckCircleOutlined /></template>上线
                                        </a-button>
                                    </a-space>
                                </template>
                            </template>
                        </a-table>
                    </div>
                </div>
            </template>
        </a-card>

        <SdkServiceModal v-model="modalVisible" :category-id="activeCategoryId" :category-name="activeCategoryName"
            :row="currentRow" @success="loadServices" />
    </hmContainer>
</template>

<script setup>
import { App } from 'antdv-next';
import {
    PlusOutlined, EditOutlined, StopOutlined, CheckCircleOutlined, CopyOutlined,
} from '@antdv-next/icons';
import { computed, onMounted, ref } from 'vue';
import { useAppStore } from '@/stores/app';
import {
    getSdkCategoryListAPI, getSdkServiceListAPI, updateSdkServiceStatusAPI,
} from '@/api/productManage/deviceSdk.js';
import SdkServiceModal from './SdkServiceModal.vue';

const { message, modal } = App.useApp();
const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const categories = ref([]);
const categoryLoading = ref(false);
const services = ref([]);
const serviceLoading = ref(false);
const activeCategoryId = ref(0);
const activeCategoryName = ref('');

const modalVisible = ref(false);
const currentRow = ref(null);

const columns = [
    { title: '服务名称', dataIndex: 'serviceName', key: 'serviceName', width: 180 },
    { title: '仓库地址', key: 'repoUrl', width: 300 },
    { title: 'Job名称', dataIndex: 'jobName', key: 'jobName', width: 140, ellipsis: true },
    { title: '描述', key: 'descr', width: 200 },
    { title: '状态', key: 'status', width: 100 },
    { title: '创建时间', key: 'createdAt', width: 170 },
    { title: '操作', key: 'action', width: 180, fixed: 'right' },
];

function formatTime(ms) {
    if (!ms) return '-';
    const d = new Date(Number(ms));
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function loadCategories() {
    categoryLoading.value = true;
    try {
        const res = await getSdkCategoryListAPI();
        if (res.code === 0) {
            categories.value = res.data?.list || [];
            if (categories.value.length) {
                const first = categories.value[0];
                activeCategoryId.value = first.categoryId;
                activeCategoryName.value = first.categoryName;
                loadServices();
            }
        }
    } finally {
        categoryLoading.value = false;
    }
}

async function loadServices() {
    if (!activeCategoryId.value) return;
    serviceLoading.value = true;
    try {
        const res = await getSdkServiceListAPI({ categoryId: activeCategoryId.value });
        if (res.code === 0) services.value = res.data?.list || [];
    } finally {
        serviceLoading.value = false;
    }
}

function handleCategoryChange(c) {
    activeCategoryId.value = c.categoryId;
    activeCategoryName.value = c.categoryName;
    loadServices();
}

function handleAdd() {
    currentRow.value = null;
    modalVisible.value = true;
}
function handleEdit(record) {
    currentRow.value = { ...record };
    modalVisible.value = true;
}

async function handleOffline(record) {
    modal.confirm({
        title: '下线确认',
        content: '下线后，新编译任务将不可选择该服务，进行中的任务不受影响。确定下线吗？',
        okText: '确定下线',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
            const res = await updateSdkServiceStatusAPI({ id: record.id, status: 2 });
            if (res.code === 0) {
                message.success('已下线');
                loadServices();
            }
        },
    });
}

async function handleOnline(record) {
    const res = await updateSdkServiceStatusAPI({ id: record.id, status: 1 });
    if (res.code === 0) {
        message.success('已上线');
        loadServices();
    }
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(String(text));
        message.success('已复制');
    } catch (e) {
        message.error('复制失败');
    }
}

onMounted(() => {
    if (isPlatform.value) loadCategories();
});
</script>

<style scoped lang="scss">
.sdk-layout {
    display: flex;
    gap: 16px;
}
.sdk-sidebar {
    width: 240px;
    flex: 0 0 240px;
    border-right: 1px solid #f0f0f0;
    padding-right: 12px;
}
.sdk-sidebar__title {
    font-weight: 600;
    margin-bottom: 12px;
}
.sdk-category {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    border-radius: 6px;
    cursor: pointer;
    color: #333;
}
.sdk-category:hover {
    background: #f5f5f5;
}
.sdk-category.active {
    background: #e6f4ff;
    color: #1677ff;
}
.sdk-category__count {
    font-size: 12px;
    color: #999;
}
.sdk-content {
    flex: 1 1 auto;
    min-width: 0;
}
.mb-12 {
    margin-bottom: 12px;
}
.ellipsis {
    display: inline-block;
    max-width: 260px;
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
