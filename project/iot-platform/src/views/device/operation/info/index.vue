<template>
    <HmContainer hide-title>
        <a-card class="mb-12">
            <editHeader title="运维明细" />
            <SearchVue class="mt-24" @search="handleSearch" />
        </a-card>
        <a-card>
            <a-spin :spinning="detaliLogin">
                <a-descriptions :column="3" :items="descriptionsItems">
                    <template #contentRender="{ item }">
                        <template v-if="item.key === 'type'">
                            <a-tag color="blue">{{ getTaskTypeInfo(taskInfo.type) }}</a-tag>
                        </template>
                        <template v-else-if="item.key === 'createdAt'">
                            {{ taskInfo.createdAt ? dayjs.unix(taskInfo.createdAt).format('YYYY-MM-DD HH:mm:ss') : '—' }}
                        </template>
                        <template v-else-if="item.key === 'count'">
                            <a-tag color="success">{{ taskInfo.successCount ?? 0 }}</a-tag> /
                            <a-tag color="red">{{ taskInfo.failedCount ?? 0 }}</a-tag> /
                            <a-tag color="default">{{ taskInfo.deviceCount ?? 0 }}</a-tag>
                        </template>
                    </template>
                </a-descriptions>
            </a-spin>
        </a-card>
        <a-card class="mt-12">
            <a-table :data-source="tableData" :columns="columns" style="width: 100%" bordered :loading="loading"
                :pagination="tablePagination" @change="handlePageChange"
                row-key="id" :scroll="{ x: 900 }">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ (page - 1) * pageSize + index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'iccid'">
                        {{ record.iccid || '-' }}
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="getTaskStatus(record.status).color">{{ getTaskStatus(record.status).text }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'updatedAt'">
                        {{ record.updatedAt ? dayjs.unix(record.updatedAt).format('YYYY-MM-DD HH:mm:ss') : '-' }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button v-if="record.status !== 1" type="link" size="small" @click="openDetail(record)"><template #icon><EyeOutlined /></template>查看详情</a-button>
                    </template>
                </template>
            </a-table>
        </a-card>

        <InfoDetail v-model="detailVisible" :task-id="route.query.id" :license="detailLicense" />
    </HmContainer>
</template>
<script setup>
import HmContainer from '@/layouts/hmContainer.vue'
import editHeader from '@/components/editHeader/index.vue'
import SearchVue from './search.vue'
import InfoDetail from './infoDetail.vue'
import { ref, computed } from 'vue'
import { EyeOutlined } from '@antdv-next/icons'
import { getOperationTask, getOperationTaskDeviceList } from '@/api/device/operation.js'
import { useRoute } from 'vue-router'
import dayjs from "dayjs"
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])
const loading = ref(false)
const detaliLogin = ref(false)

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))
const route = useRoute();
// 搜索后必须回到第 1 页：否则会带着旧页码请求，筛选后结果不足该页时列表空白
function handleSearch(params) {
    page.value = 1
    getList(params)
}
const getList = async (params={}) => {
    try {
        loading.value = true
        const result = await getOperationTaskDeviceList({
            page: page.value,
            pageSize: pageSize.value,
            id: route.query.id,
            ...params
        });
        if (result.code === 0) {
            tableData.value = result.data.list
            total.value = result.data.page.totalCount
        }
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
}
const detailVisible = ref(false)
const detailLicense = ref('')

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}
const openDetail = (row) => {
    detailLicense.value = row.license
    detailVisible.value = true
}

const taskInfo = ref({

});

const descriptionsItems = computed(() => [
    { key: 'type', label: '任务类型' },
    { key: 'createdAt', label: '创建时间' },
    { key: 'count', label: '成功/失败/总设备' },
])

getTaskInfo(route.query.id)
getList()
async function getTaskInfo(id) {
    try {
        detaliLogin.value = true
        const res = await getOperationTask(id);
        if (res.code === 0) {
            taskInfo.value = res.data
        }
    } catch (e) {
        console.error(e)
    } finally {
        detaliLogin.value = false
    }
}
function getTaskStatus(value) {
    const kv = {
        1: { text: '处理中', color: 'default' },
        2: { text: '失败', color: 'red' },
        3: { text: '已完成', color: 'success' },
    }
    return kv[value] || { text: "未知", color: "default" }
}
function getTaskTypeInfo(value) {
    const kv = {
        1: "设备解绑",
        2: "限定卡商",
        3: "设备禁用",
        4: "设备置新",
        5: "流量置空"
    }
    return kv[value] || "未知"
}
const columns = computed(() => {
    const base = [
        { key: 'index', title: '#', width: 55, align: 'center' },
        { key: 'license', title: 'License', dataIndex: 'license' },
        { key: 'status', title: '最新状态' },
        { key: 'pushCount', title: '处理次数', dataIndex: 'pushCount' },
        { key: 'failedCount', title: '失败次数', dataIndex: 'failedCount' },
        { key: 'updatedAt', title: '更新时间(UTC)' },
        { key: 'action', title: '操作', width: 100, align: 'center', fixed: 'right' },
    ]
    if (taskInfo.value.type === 5) {
        base.splice(2, 0, { key: 'iccid', title: '流量卡ICCID' })
    }
    return base
})
</script>
