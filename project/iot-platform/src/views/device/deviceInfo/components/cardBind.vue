<template>
    <h3 class="mt-24 mb-12">4G卡绑定记录</h3>
    <a-table :data-source="tableData" :columns="columns" bordered
        :scroll="{ x: 540 }" row-key="id"
        :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'index'">
                {{ (page - 1) * pageSize + index + 1 }}
            </template>
            <template v-else-if="column.key === 'createdAt'">
                {{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
            </template>
        </template>
    </a-table>
</template>
<script setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { getDeviceCardBindList } from '@/api/device/deviceInfo';
import dayjs from 'dayjs';

const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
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
    { title: '4G卡号', key: 'cardId', width: 140 },
    { title: '应用卡商', key: 'cardCompany', width: 160 },
    { title: '绑定时间', key: 'createdAt', width: 180 },
];

async function init() {
    const result = await getDeviceCardBindList({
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
</script>
<style scoped>
</style>
