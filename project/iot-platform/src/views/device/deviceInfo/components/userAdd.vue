<template>
    <h3 class="mt-24 mb-12">用户添加记录</h3>
    <a-table :data-source="tableData" bordered :columns="columns" row-key="id" @change="handleTableChange"
        :pagination="tablePagination">
        <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'index'">
                {{ (page - 1) * pageSize + index + 1 }}
            </template>
            <template v-else-if="column.key === 'bindType'">
                {{ bindTypeFormatter(record) }}
            </template>
            <template v-else-if="column.key === 'account'">
                {{ record.email || record.phone || '-' }}
            </template>
            <template v-else-if="column.key === 'createdAt'">
                {{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
            </template>
            <template v-else-if="column.key === 'app'">
                <template v-if="record.appCode">
                    {{ record.appName || '-' }} · {{ platformTypeKV[record.platformType] || '未知' }} · {{ Ragionkv[record.region] || '未知' }}
                </template>
                <span v-else>-</span>
            </template>
        </template>
    </a-table>
</template>
<script setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { getUserAddList } from '@/api/device/deviceInfo';
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js';
import dayjs from 'dayjs';

const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const sortField = ref('');
const sortOrder = ref('');

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}));

const tableData = ref([]);

const columns = [
    {
        key: 'index', title: '序号', width: 60, align: 'center',
    },
    { key: 'bindType', title: '操作类型', width: 120 },
    { key: 'account', title: '用户账号', width: 180 },
    {
        key: 'createdAt', dataIndex: 'createdAt', title: '发生时间', width: 150, sorter: true,
    },
    { key: 'app', title: '应用 · 系统平台', width: 200 },
]

const route = useRoute();
async function init() {
    const params = {
        page: page.value,
        pageSize: pageSize.value,
        orderBy: sortField.value || undefined,
        orderType: sortOrder.value || undefined,
    };
    if (route.query.license) {
        params.license = route.query.license;
    } else if (route.query.did) {
        params.did = route.query.did;
    }
    const result = await getUserAddList(params);
    if (result.code === 0) {
        tableData.value = result.data.list;
        total.value = result.data.page.totalCount;
    }
}
init()

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current;
    pageSize.value = pager.pageSize;
    init();
}

// 表格 change 分发器：先判断排序是否变化（排序变化需重置到第一页），未变化时才按翻页处理
const handleTableChange = (pager, filters, sorter) => {
    // 仅在存在排序方向时记录排序字段；取消排序（order 为空）时一并清空，回落后端默认顺序
    const field = sorter?.order ? (sorter?.field || '') : ''
    const order = sorter?.order === 'ascend' ? 'asc' : (sorter?.order === 'descend' ? 'desc' : '')
    if (field !== sortField.value || order !== sortOrder.value) {
        sortField.value = field
        sortOrder.value = order
        page.value = 1
        init()
        return
    }
    if (pager.current !== page.value || pager.pageSize !== pageSize.value) {
        handlePageChange(pager)
    }
};

const bindTypeFormatter = (row) => {
    const kv = {
        1: "用户绑定",
        2: "用户解绑",
    }
    return kv[row.bindType] || "未知";
}
</script>
<style scoped></style>
