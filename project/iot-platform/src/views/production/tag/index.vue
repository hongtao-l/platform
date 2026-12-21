<template>
    <hm-container>
        <!-- 企业用户：直接展示本企业标签卡片 -->
        <a-card v-if="!isPlatform" class="flex flex-col">
            <TagGrid />
        </a-card>

        <!-- 平台用户：一级企业列表 + 二级查看标签抽屉 -->
        <a-card v-else class="flex flex-col">
            <div class="search-bar">
                <companySelect v-model="companyId" class="w-200" @change="search" />
            </div>

            <a-table :data-source="companyList" :columns="columns" :loading="loading" style="width: 100%" row-key="companyId">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'company'">
                        <div class="company-name">{{ record.companyName }}</div>
                        <div class="company-id">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'tagCount'">
                        {{ record.tagCount }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" @click="openDrawer(record)">
                            <template #icon><EyeOutlined /></template>查看标签
                        </a-button>
                    </template>
                </template>
            </a-table>

            <a-pagination
                class="mt-12"
                :current="page"
                :page-size="pageSize"
                :total="total"
                show-size-changer
                :show-total="(t) => `共${t}条记录`"
                @change="handlePageChange"
                @show-size-change="handleSizeChange"
            />
        </a-card>

        <!-- 查看标签抽屉（60% 宽） -->
        <a-drawer v-model:open="drawerVisible" :size="'65%'" destroy-on-hidden
            :title="currentCompany ? `${currentCompany.companyName} - 标签` : '标签'">
            <TagGrid v-if="drawerVisible && currentCompany" :company-id="currentCompany.companyId" />
        </a-drawer>
    </hm-container>
</template>
<script setup>
import { ref, computed } from "vue";
import { useAppStore } from "@/stores/app.js";
import { getLabelTemplateCompanyList } from "@/api/tag.js";
import { EyeOutlined } from "@antdv-next/icons";
import companySelect from "@/components/select/companySelect.vue";
import TagGrid from "./components/TagGrid.vue";

const appStore = useAppStore();
const isPlatform = computed(() => appStore.isPlatform);

const companyList = ref([]);
const companyId = ref("");
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const loading = ref(false);

const drawerVisible = ref(false);
const currentCompany = ref(null);

const columns = [
    { key: 'company', title: '所属企业', width: 240 },
    { key: 'tagCount', title: '标签数量', width: 140, align: 'center' },
    { key: 'action', title: '操作', width: 120, align: 'center', fixed: 'right' },
];

// 获取企业列表（仅平台）
const getCompanyList = async () => {
    loading.value = true;
    try {
        const res = await getLabelTemplateCompanyList({
            page: page.value,
            pageSize: pageSize.value,
            companyId: companyId.value || undefined
        });
        companyList.value = res.data.list || [];
        total.value = res.data.page?.totalCount || 0;
    } finally {
        loading.value = false;
    }
};

// 分页
function handlePageChange(p, ps) {
    page.value = p
    pageSize.value = ps
    getCompanyList()
}
function handleSizeChange(current, size) {
    pageSize.value = size
    page.value = 1
    getCompanyList()
}

// 搜索
const search = () => {
    page.value = 1;
    getCompanyList();
};

// 打开查看标签抽屉
const openDrawer = (row) => {
    currentCompany.value = row;
    drawerVisible.value = true;
};

// 平台用户进入时加载企业列表
if (isPlatform.value) {
    getCompanyList();
}
</script>
<style lang="scss" scoped>
.search-bar {
    display: flex;
    align-items: center;
    margin-bottom: 16px;
}

.search-label {
    margin-right: 12px;
    color: #606266;
    font-size: 14px;
}

.company-name {
    font-weight: 500;
}

.company-id {
    color: #909399;
    font-size: 12px;
    margin-top: 2px;
}
</style>
