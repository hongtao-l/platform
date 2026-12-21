<template>
    <a-table :data-source="tableData" :columns="columns" bordered
        :scroll="{ x: 1100 }" row-key="orderId" @change="handleTableChange"
        :pagination="tablePagination">
        <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'index'">
                {{ (page - 1) * pageSize + index + 1 }}
            </template>
            <template v-else-if="column.key === 'cardType'">
                <a-tag :color="cardTypeColor(record.cardType)">{{ cardTypeText(record.cardType) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'cardUseStatus'">
                <a-tag :color="statusColor(record.cardUseStatus)">{{ statusText(record.cardUseStatus) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'createdAt'">
                {{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
            </template>
        </template>
    </a-table>
</template>
<script setup>
import { ref, computed } from 'vue';
import { getDevice4GOrderList } from '@/api/device/deviceInfo';
import { useRoute } from 'vue-router';
import dayjs from 'dayjs';

const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}));

const tableData = ref([

]);
const route = useRoute();

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '订单编号', key: 'orderId', width: 140 },
    { title: '4G卡号', key: 'cardId', width: 140 },
    { title: '卡类型', key: 'cardType', width: 100, align: 'center' },
    { title: '4G卡所属企业', key: 'cardCompany', width: 140 },
    { title: '服务状态', key: 'cardUseStatus', width: 100 },
    { title: '流量总额(M)', key: 'cardTotalFlow', width: 120, sorter: true },
    { title: '下单App', key: 'placeOrderAppName', width: 120 },
    { title: 'App ID', key: 'placeOrderAppId', width: 120 },
    { title: '付费时间', key: 'createdAt', width: 150, sorter: true },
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

const cardTypeText = (type) => {
    const kv = {
        1: "平台卡",
        2: "外部卡",
    }
    return kv[type] || "未知"
};
const cardTypeColor = (type) => {
    const kv = {
        1: "default",
        2: "blue",
    }
    return kv[type] || "default"
};

async function init() {
    const result = await getDevice4GOrderList({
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
