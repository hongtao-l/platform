<template>
    <HmContainer hide-title>
        <a-card>
            <editHeader title="分组信息"></editHeader>
            <a-descriptions :column="3" class="mt-12" :items="descriptionsItems" bordered size="small">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'deviceNum'">
                        <a-space align="center">
                            {{ groupInfo.deviceNum }}
                            <a-button v-hasPermi="'device:groupManage:addDevice'" size="small" @click="showAddDeviceHandle(groupInfo)"><template #icon><PlusOutlined /></template>添加设备</a-button>
                            <a-button :loading="loadingDeviceNum" size="small"
                                @click="updateDevice(groupInfo)"><template #icon><SyncOutlined /></template>更新</a-button>
                        </a-space>
                    </template>
                    <template v-else-if="item.key === 'groupMethod'">
                        <a-space>
                            {{ groupInfo.groupMethod }}
                            <a-button type="primary" size="small" @click="viewGroup(groupInfo)">
                                <template #icon><EyeOutlined /></template>
                                查看
                            </a-button>
                        </a-space>
                    </template>
                    <template v-else>
                        {{ item.key === 'createAt' ? groupInfo.createAt : groupInfo[item.key] }}
                    </template>
                </template>
            </a-descriptions>
        </a-card>

        <a-card class="mt-12">
            <h2 class="mb-12 font-bold">设备列表</h2>
            <SearchVue v-model="searchForm" class="mt-12" @search="searchAPI" />
            <a-table :data-source="tableData" :columns="columns" bordered
                :loading="loading" row-key="id" :scroll="{ x: 1100 }"
                :pagination="tablePagination" @change="handlePageChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'product'">
                        <div class="product-info">
                            <div class="product-name">{{ record.productName }}</div>
                            <div class="product-model">{{ record.productId }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'activeStatus'">
                        {{ record.activeStatus == 1 ? '已绑定' : '未绑定' }}
                    </template>
                    <template v-else-if="column.key === 'bindStatus'">
                        {{ record.bindStatus == 1 ? '已绑定' : '未绑定' }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" @click="handleDevice(record)"><template #icon><EyeOutlined /></template>查看详情</a-button>
                    </template>
                </template>
            </a-table>
        </a-card>
        <preview v-model:show="showPreview" :row="groupInfo" />
        <addDevice v-model:show="showAddDevice" />
    </HmContainer>
</template>
<script setup>
import HmContainer from '@/layouts/hmContainer.vue'
import editHeader from '@/components/editHeader/index.vue'
import addDevice from './add.vue'
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SyncOutlined, EyeOutlined } from '@antdv-next/icons'
import SearchVue from './search.vue'
import preview from '../group/preview.vue'
import { useRoute, useRouter } from 'vue-router'
import { getDeviceGroupDeviceList, getDeviceGroupInfo, updateGroupList } from '@/api/device/group'
const { message } = App.useApp()
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

const showAddDevice = ref(false)
const showPreview = ref(false)

// 搜索表单
const searchForm = ref({
    idType: "1",
    idValue: "",
    productId: "",
    isUserBind: "",
    activeStatus: "",
    bindStatus: "",
})

const descriptionsItems = [
    { key: 'name', label: '分组名称' },
    { key: 'code', label: '分组编码' },
    { key: 'desc', label: '分组描述' },
    { key: 'createAt', label: '创建时间' },
    { key: 'deviceNum', label: '设备总数' },
    { key: 'groupMethod', label: '分组方式' },
]

const columns = [
    { key: 'license', title: 'License', dataIndex: 'license' },
    { key: 'did', title: '设备did', dataIndex: 'did' },
    { key: 'product', title: '产品信息' },
    { key: 'activeStatus', title: '激活状态', dataIndex: 'activeStatus' },
    { key: 'bindStatus', title: '绑定状态', dataIndex: 'bindStatus' },
    { key: 'activeTime', title: '激活时间', dataIndex: 'activeTime' },
    { key: 'bindTime', title: '绑定时间', dataIndex: 'bindTime' },
    { key: 'action', title: '操作' },
]

const getList = () => {
    console.log('getList - 当前页:', page.value, '每页数量:', pageSize.value)
    // 使用 searchForm 保留查询参数
    initTable(searchForm.value)
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}
const route = useRoute()
const groupId = ref(route.query.groupId);
const groupInfo = ref({

})
const loading = ref(false);
const loadingTop = ref(false)
async function initTop() {
    try {
        loadingTop.value = true
        const result = await getDeviceGroupInfo(groupId.value);
        if (result.code === 0) {
            groupInfo.value = result.data;
        }
    } finally {
        loadingTop.value = false
    }
}
initTop();
initTable();
async function initTable(params) {
    try {
        loading.value = true
        const result = await getDeviceGroupDeviceList({
            ...params,
            page: page.value,
            pageSize: pageSize.value,
            id: groupId.value,
        });
        if (result.code === 0) {
            tableData.value = result.data.list;
            total.value = result.data.page.totalCount;
        }
    } finally {
        loading.value = false
    }
}
const tableData = ref([

])
const searchAPI = (params) => {
    // 搜索后必须回到第 1 页：否则会带着旧页码请求，筛选后结果不足该页时列表空白
    page.value = 1
    initTable(params)
}


async function viewGroup() {
    showPreview.value = true
}
const router = useRouter()
const handleDevice = (tableRow) => {
    router.push({
        path: "/device/info",
        query: {
            id: tableRow.did
        }
    })
}

const loadingDeviceNum = ref(false)
const showAddDeviceHandle = () => {
    showAddDevice.value = true
}
const updateDevice = async () => {
    loadingDeviceNum.value = true
    const result = await updateGroupList({
        id: Number(groupId.value),
    });
    if (result.code == 0) {
        message.success('更新成功')

    }
    loadingDeviceNum.value = false

}

</script>

<style scoped>
.product-info {
    display: flex;
    flex-direction: column;

    .product-name {
        font-size: 14px;
        color: #000;
    }

    .product-model {
        font-size: 12px;
        color: #999;
    }
}
</style>
