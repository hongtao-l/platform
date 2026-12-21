<template>
    <h3 class="mt-24 mb-12">设备活跃记录</h3>

    <!-- 查询表单 -->
    <a-form layout="inline" class="mb-12">
        <a-form-item>
            <a-date-picker :allow-clear="false" v-model:value="date" value-format="YYYY-MM-DD"
                style="width: 200px" placeholder="选择日期" />
        </a-form-item>
        <a-form-item>
            <a-button type="primary" @click="search">
                <template #icon><SearchOutlined /></template>
                查 询
            </a-button>
        </a-form-item>
    </a-form>

    <a-table :data-source="tableData" :columns="columns" bordered
        :scroll="{ x: 640 }" row-key="id"
        :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'index'">
                {{ (page - 1) * pageSize + index + 1 }}
            </template>
            <template v-else-if="column.key === 'onlineStatus'">
                {{ activeStatusFormatter(record) }}
            </template>
            <template v-else-if="column.key === 'onlineTime'">
                <template v-if="record.onlineTime">
                    <div>{{ dayjs.unix(record.onlineTime).utc().format('YYYY-MM-DD HH:mm:ss') }} (UTC)</div>
                    <div class="text-12 color-#999">{{ dayjs.unix(record.onlineTime).format('YYYY-MM-DD HH:mm:ss') }} (本地)</div>
                </template>
                <span v-else>-</span>
            </template>
        </template>
    </a-table>
</template>
<script setup>
import { ref, computed } from 'vue';
import { SearchOutlined } from '@antdv-next/icons';
import { getDeviceOnlineRecordList } from '@/api/device/deviceInfo';
import { useRoute } from 'vue-router';
import dayjs from 'dayjs';
const props = defineProps({
    license: {
        type: String,
        required: true
    }
});
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const date = ref(dayjs().format('YYYY-MM-DD'));

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}));

const allData = ref([]);
const tableData = computed(() => {
    const start = (page.value - 1) * pageSize.value
    return allData.value.slice(start, start + pageSize.value)
})
const route = useRoute();

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '活动状态', key: 'onlineStatus', width: 120 },
    { title: '上下线时间', key: 'onlineTime', width: 220 },
];

async function init() {
    const params = {
        license: props.license,
    };
    if (date.value) {
        params.date = date.value
    }
    const result = await getDeviceOnlineRecordList(params);
    if (result.code === 0) {
        // 兼容后端返回 list:null（无数据或查询失败降级），避免表格 slice 报错
        allData.value = Array.isArray(result.data?.list) ? result.data.list : []
        total.value = allData.value.length
        page.value = 1
    }
}

function search() {
    page.value = 1;
    init();
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current;
    pageSize.value = pager.pageSize;
}

init();

const activeStatusFormatter = (row) => {
    const kv = {
        1: "在线",
        2: "离线",
        3: "休眠",
        6: "设备区域限制",
        7: "4G卡限制",
    }
    return kv[row.onlineStatus] || "未知";
}
</script>
<style scoped></style>
