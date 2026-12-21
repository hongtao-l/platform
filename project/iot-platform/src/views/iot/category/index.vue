<template>
    <hmContainer>
        <a-card variant="borderless" class="mb-12">
            <a-button v-hasPermi="'iot:category:add'" type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加类目</a-button>
        </a-card>
        <a-card variant="borderless">
            <a-table bordered :data-source="tableData" :columns="columns" :loading="loading" row-key="id"
                :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'action'">
                        <a-space>
                            <a-button v-hasPermi="'iot:category:edit'" type="link" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-popconfirm title="你确定要删除此类目吗?" @confirm="handleDelete(record)">
                                <a-button v-hasPermi="'iot:category:delete'" type="link" danger><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-popconfirm>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>
        <AddForm v-model:show="showEdit" :table-row="tableRow" @success="getTableData" />
    </hmContainer>
</template>
<script setup>
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons'

import { deleteIotCategory, getIotCategoryPageList } from '@/api/iot/category';
import AddForm from './addForm.vue';
import { App } from 'antdv-next';

const { message } = App.useApp();

const loading = ref(false);
const tableData = ref([]);
const showEdit = ref(false);
const tableRow = ref({});
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

const columns = [
    { key: 'name', title: '类目名称', dataIndex: 'name' },
    { key: 'standardCapCount', title: '标准能力项', dataIndex: 'standardCapCount' },
    { key: 'customCapCount', title: '自定义能力项', dataIndex: 'customCapCount' },
    { key: 'descr', title: '备注', dataIndex: 'descr' },
    { key: 'action', title: '操作', width: 180 },
];

// a-table 内置分页（pagination 只做纯配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showTotal: t => `共 ${t} 条`,
}));

const handleAdd = () => {
    tableRow.value = {};
    showEdit.value = true;
};
function handleEdit(row) {
    tableRow.value = row;
    showEdit.value = true;
}
async function handleDelete(row) {
    try {
        loading.value = true;
        const res = await deleteIotCategory(row.id);
        if (res.code === 0) message.success('删除成功');
    } finally {
        getTableData();
    }
}
function handleTableChange(pagination) {
    page.value = pagination.current;
    pageSize.value = pagination.pageSize;
    getTableData();
}
async function getTableData() {
    loading.value = true;
    try {
        const res = await getIotCategoryPageList({
            page: page.value,
            pageSize: pageSize.value
        });
        if (res.code === 0) {
            tableData.value = res.data.list || res.data;
            total.value = res.data.page.totalCount || 0;
        }
    } catch (error) {
        console.error(error);
    } finally {
        loading.value = false;
    }
}
getTableData();
</script>
<style scoped></style>
