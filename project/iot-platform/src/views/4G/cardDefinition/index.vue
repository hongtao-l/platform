<template>
    <HmContainer>
        <a-card variant="borderless">
            <div class="flex items-center justify-end mb-16">
                <a-button type="primary" @click="openDialog()"><template #icon><PlusOutlined /></template>定义新卡商</a-button>
            </div>

            <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" row-key="id"
                :scroll="{ x: 730 }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        <span>{{ (page - 1) * pageSize + index + 1 }}</span>
                    </template>
                    <template v-else-if="column.key === 'name'">
                        <div class="flex items-center gap-6">
                            <CheckCircleFilled style="color: #409eff" />
                            <span>{{ record.name }}</span>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'companyNum'">
                        <a-button type="link" size="small" class="p-0" @click="openCompanyDialog(record)">
                            <template #icon><SettingOutlined /></template>{{ record.companyNum ?? 0 }}
                        </a-button>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="8">
                            <a-button v-hasPermi="'4g:cardDefinition:edit'" type="link" size="small" class="p-0" @click="openDialog(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-popconfirm title="确定要删除该卡商定义吗？" @confirm="handleDelete(record)">
                                <a-button v-hasPermi="'4g:cardDefinition:delete'" type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-popconfirm>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 新增/编辑弹窗 -->
        <a-modal v-model:open="dialogVisible" :title="editRow ? '编辑卡商' : '定义新卡商'" width="480px"
            :mask="{ closable: false }" destroy-on-hidden>
            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
                <a-form-item label="卡商名称" name="name">
                    <a-input v-model:value="form.name" placeholder="请输入卡商名称" :maxlength="50" show-count />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitLoading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
            </template>
        </a-modal>

        <!-- 对接企业列表弹窗 -->
        <a-modal v-model:open="companyDialogVisible" :title="`${companyDialogTitle} - 对接企业列表`" width="600px"
            destroy-on-hidden>
            <a-table :data-source="companyList" :columns="companyColumns" row-key="companyId" bordered
                :loading="companyLoading" :pagination="false">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'companyId'">
                        <a-tag color="default">{{ record.companyId }}</a-tag>
                    </template>
                </template>
            </a-table>
            <template #footer>
                <a-button @click="companyDialogVisible = false"><template #icon><CloseOutlined /></template>关 闭</a-button>
            </template>
        </a-modal>
    </HmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleFilled, CheckOutlined, CloseOutlined, SettingOutlined } from '@antdv-next/icons'
import HmContainer from '@/layouts/hmContainer.vue'
import { getCardDefinitionList, addCardDefinition, updateCardDefinition, deleteCardDefinition, getCardDefinitionCompanyList } from '@/api/4G/definition.js'
import dayjs from 'dayjs'

const { message } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}

const columns = [
    { title: '序号', key: 'index', width: 70, align: 'center' },
    { title: '卡商名称', key: 'name', width: 300 },
    { title: '对接企业数', key: 'companyNum', dataIndex: 'companyNum', width: 120, align: 'center' },
    { title: '创建时间', key: 'createdAt', dataIndex: 'createdAt', width: 200, align: 'center' },
    { title: '操作', key: 'action', width: 160, align: 'center', fixed: 'right' },
]

const companyColumns = [
    { title: '企业名称', key: 'companyName', dataIndex: 'companyName', width: 200 },
    { title: '企业ID', key: 'companyId', dataIndex: 'companyId', width: 160, align: 'center' },
]

const formatTime = (t) => t ? dayjs(t * 1000).format('YYYY-MM-DD HH:mm:ss') : '—'

async function getList() {
    loading.value = true
    try {
        const res = await getCardDefinitionList({ page: page.value, pageSize: pageSize.value })
        if (res?.code === 0) {
            tableData.value = res.data?.list || res.data 
            total.value = res.data?.page?.totalCount 
        }
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
}

// 新增/编辑
const dialogVisible = ref(false)
const submitLoading = ref(false)
const formRef = ref()
const editRow = ref(null)
const form = ref({ name: '' })
const rules = {
    name: [{ required: true, message: '请输入卡商名称', trigger: 'blur' }]
}

function openDialog(row) {
    editRow.value = row || null
    form.value = { name: row?.name || '' }
    dialogVisible.value = true
}

async function handleSubmit() {
    await formRef.value.validate()
    submitLoading.value = true
    try {
        const api = editRow.value
            ? updateCardDefinition({ id: editRow.value.id, name: form.value.name })
            : addCardDefinition({ name: form.value.name })
        const res = await api
        if (res?.code === 0) {
            message.success(editRow.value ? '编辑成功' : '新增成功')
            dialogVisible.value = false
            getList()
        }
    } finally {
        submitLoading.value = false
    }
}

async function handleDelete(row) {
    try {
        const res = await deleteCardDefinition(row.id)
        if (res?.code === 0) {
            message.success('删除成功')
            getList()
        }
    } catch (e) {
        console.error(e)
    }
}

// 对接企业列表
const companyDialogVisible = ref(false)
const companyDialogTitle = ref('')
const companyList = ref([])
const companyLoading = ref(false)

async function openCompanyDialog(row) {
    companyDialogTitle.value = row.name
    companyDialogVisible.value = true
    companyLoading.value = true
    try {
        const res = await getCardDefinitionCompanyList(row.id)
        if (res?.code === 0) {
            companyList.value = res.data?.list || res.data || []
        }
    } catch (e) {
        console.error(e)
    } finally {
        companyLoading.value = false
    }
}

getList()
</script>
