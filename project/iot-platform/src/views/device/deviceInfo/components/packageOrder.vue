<template>
    <a-table :data-source="tableData" :columns="columns" bordered
        :scroll="{ x: 1040 }" row-key="orderId" @change="handleTableChange"
        :pagination="tablePagination">
        <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'index'">
                {{ (page - 1) * pageSize + index + 1 }}
            </template>
            <template v-else-if="column.key === 'packageUseStatus'">
                <a-tag :color="statusColor(record.packageUseStatus)">{{ statusText(record.packageUseStatus) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'createdAt'">
                {{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
            </template>
        </template>
    </a-table>
</template>
<script setup>
import { ref, computed } from 'vue';
import { getDevicePackageList } from '@/api/device/deviceInfo';
import { useRoute } from 'vue-router';
import dayjs from 'dayjs';

const page = ref(1);
const pageSize = ref(10);
const total = ref(10);

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}));

const tableData = ref([
])

const route = useRoute();

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '订单编号', key: 'orderId', width: 160 },
    { title: '购买服务', key: 'packageName', width: 140 },
    { title: '服务状态', key: 'packageUseStatus', width: 120, align: 'center', sorter: true },
    { title: '服务时长(天)', key: 'packageUseDay', width: 120, align: 'right' },
    { title: '下单app', key: 'placeOrderAppName', width: 120 },
    { title: 'appid', key: 'placeOrderAppId', width: 120 },
    { title: '付费时间', key: 'createdAt', width: 170, sorter: true },
];

const statusText = (status) => {
    const kv = {
        1: "未使用",
        2: "服务中",
        3: "已结束",
    }
    return kv[status] || "未知"
};
const statusColor = (status) => {
    const kv = {
        1: "default",
        2: "success",
        3: "red",
    }
    return kv[status] || "default"
};

async function init() {
    const result = await getDevicePackageList({
        did: route.query.did,
        page: page.value,
        pageSize: pageSize.value
    });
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

// 表格 change 分发器：分页走 handlePageChange，排序走原 handleSortChange 逻辑
const handleTableChange = (pager, filters, sorter) => {
    if (pager.current !== page.value || pager.pageSize !== pageSize.value) {
        handlePageChange(pager);
    }
    handleSortChange(pager, filters, sorter);
};

const handleSortChange = (pagination, filters, sorter) => {
    // 排序逻辑
    console.log('排序变化:', sorter);
};
</script>
<style scoped></style>
