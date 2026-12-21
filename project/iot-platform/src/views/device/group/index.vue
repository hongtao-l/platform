<template>
    <HmContainer>
        <SearchVue v-model="searchForm" @search="searchAPI" ref="searchRef" v-model:region="region" />
        <a-card class="mt-12">
            <a-button v-hasPermi="'device:groupManage:add'" type="primary" @click="showAdd = true"><template #icon><PlusOutlined /></template>添加分组</a-button>
            <a-table class="mt-16" :data-source="tableData" :columns="columns" style="width: 100%" bordered
                :loading="loading" row-key="id"
                :pagination="tablePagination" @change="handlePageChange">
                <template #expandedRowRender="{ record }">
                    <a-descriptions column="1" class="pl-60" :items="[
                        { key: 'createdAt', label: '创建日期', content: record.createdAt },
                        { key: 'desc', label: '分组描述', content: record.desc },
                    ]" />
                </template>
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'name'">
                        <div class="flex justify-between items-center">
                            {{ record.name }}
                            <EditOutlined class="cursor-pointer" @click="editRow(record)" />
                        </div>
                    </template>
                    <template v-else-if="column.key === 'type'">
                        {{ record.type == 1 ? "自定义导入" : "按条件导入" }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space>
                            <a-button type="link" size="small" @click="handleDevice(record)">
                                <template #icon><EyeOutlined /></template>
                                查看设备
                            </a-button>
                            <a-dropdown :menu="{ items: menuItems, onClick: ({ key }) => handleCommand(key, record) }">
                                <a-button type="link" size="small">
                                    <template #icon><MoreOutlined /></template>
                                    更多操作<DownOutlined />
                                </a-button>
                            </a-dropdown>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>
        <add v-model:show="showAdd" :row="row" :region="regionItem" @success="reloadCurrentPage" />
        <preview v-model:show="showPreview" :row="row" />
        <smallEdit v-model:show="showSmallEdit" :row="row" @success="reloadCurrentPage" />
    </HmContainer>
</template>

<script setup>
import HmContainer from '@/layouts/hmContainer.vue'
import { computed, ref } from 'vue'
import { App } from 'antdv-next'
import { EditOutlined, DownOutlined, PlusOutlined } from '@antdv-next/icons'
import SearchVue from './search.vue'
import add from './add.vue'
import smallEdit from './smallEdit.vue'
import preview from './preview.vue'
import { useRouter } from 'vue-router'
import { deleteDeviceGroup, getDeviceGroupList } from '@/api/device/group'
const { message, modal } = App.useApp()
const region = ref("1");

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const showAdd = ref(false)
const showSmallEdit = ref(false)
const row = ref({})
const showPreview = ref(false)
const loading = ref(false)

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

// 搜索表单
const searchForm = ref({
    name: "",
    code: "",
})

const menuItems = [
    { key: 'view', label: '查看分组' },
    { key: 'delete', label: '删除分组' },
]

const columns = [
    { key: 'name', title: '分组名称' },
    { key: 'code', title: '分组编码', dataIndex: 'code' },
    { key: 'deviceCount', title: '设备数', dataIndex: 'deviceCount' },
    { key: 'type', title: '分组方式' },
    { key: 'action', title: '操作' },
]

const getList = async () => {
    try {
        console.log(region.value, 'xxd')
        loading.value = true
        const result = await getDeviceGroupList({
            page: page.value,
            pageSize: pageSize.value,
            ...searchForm.value,
            region: region.value,
        });
        if (result.code == 0) {
            tableData.value = result.data.list;
            total.value = result.data.page.totalCount;
        }
    } finally {
        resetPageLock = false
        loading.value = false
    }
}
const tableData = ref([

])
const searchRef = ref(null);
const regionItem = computed(e => {
    return searchRef.value ? searchRef.value.getRegion(region.value) : undefined
})
let resetPageLock = false
const searchAPI = () => {
    if (!resetPageLock) page.value = 1;
    getList();
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}
function reloadCurrentPage() {
    resetPageLock = true;
    searchRef.value.search()
}
getList();
const handleCommand = async (command, tableRow) => {
    row.value = tableRow
    switch (command) {
        case 'view':
            showPreview.value = true
            break
        case 'delete':
            modal.confirm({
                title: '删除提醒',
                content: '设备分组删除后不可恢复，你还要继续删除吗？',
                okText: '确定',
                cancelText: '取消',
                onOk: async () => {
                    try {
                        loading.value = true;
                        await deleteDeviceGroup(row.value.id);
                        message.success("删除成功")
                        resetPageLock = true;
                        searchRef.value.search()
                    } finally {
                        loading.value = false;
                    }
                },
            });
            break
        default:
            break
    }
}
function editRow(tableRow) {
    showSmallEdit.value = true
    row.value = tableRow
}
const router = useRouter()
const handleDevice = (tableRow) => {
    router.push({
        path: '/device/group/device',
        query: {
            groupId: tableRow.id
        }
    })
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

.stat-card {
    min-width: 120px;
    text-align: center;
    transition: all 0.3s ease;
    flex: 1;
}

.stat-card:hover {
    transform: translateY(-2px);
}

.stat-content {
    padding: 8px;
}

.stat-number {
    font-size: 24px;
    font-weight: bold;
    color: #409eff;
    margin-bottom: 4px;
}

.stat-number.success {
    color: #67c23a;
}

.stat-number.warning {
    color: #e6a23c;
}

.stat-label {
    font-size: 14px;
    color: #606266;
}
</style>
