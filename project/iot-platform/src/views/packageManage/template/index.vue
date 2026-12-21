<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, DownloadOutlined } from '@antdv-next/icons'
import {
    getTemplateManageList,
    deleteTemplate,
    updateTemplateStatus,
    exportTemplateManageList,
} from '@/api/packages/packageTemplate.js'
import TemplateDrawer from './components/TemplateDrawer.vue'
import { getPackageServices } from '@/api/packages/packageService.js'
import { saveAs } from '@/utils/download.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 搜索
const searchType = ref('name')
const searchValue = ref('')
const searchServiceId = ref('')
const serviceTypeOptions = ref([])

// 新增/编辑抽屉
const drawerShow = ref(false)
const drawerEditData = ref(null)

async function loadServiceTypes() {
    try {
        const res = await getPackageServices()
        if (res.code === 0) {
            const list = res.data?.list || res.data || []
            serviceTypeOptions.value = Array.isArray(list) ? list : []
        }
    } catch { /* ignore */ }
}

async function getList() {
    loading.value = true
    try {
        const res = await getTemplateManageList({
            page: currentPage.value,
            pageSize: pageSize.value,
            [searchType.value]: searchValue.value || undefined,
            serviceId: searchServiceId.value || undefined,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

function handleSearch() {
    currentPage.value = 1
    getList()
}

function handleReset() {
    searchType.value = 'name'
    searchValue.value = ''
    searchServiceId.value = ''
    handleSearch()
}

async function handleExport() {
    loading.value = true
    try {
        const result = await exportTemplateManageList({
            [searchType.value]: searchValue.value || undefined,
            serviceId: searchServiceId.value || undefined,
        })
        if (result instanceof Blob) {
            const today = new Date().toISOString().slice(0, 10)
            saveAs(result, `套餐模板列表-${today}.csv`)
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

function handleCreate() {
    drawerEditData.value = null
    drawerShow.value = true
}

function handleEdit(row) {
    drawerEditData.value = { ...row }
    drawerShow.value = true
}

function handleDelete(row) {
    modal.confirm({
        title: '删除模板',
        content: `确定删除模板「${row.name}」吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deleteTemplate(row.id)
            if (res.code === 0) {
                message.success('删除成功')
                getList()
            }
        },
    })
}

function handleDrawerSuccess() {
    getList()
}

async function handleToggleStatus(row) {
    const newStatus = row.status === 1 ? 2 : 1
    try {
        const res = await updateTemplateStatus({ id: row.id, status: newStatus })
        if (res.code === 0) {
            message.success(newStatus === 1 ? '已启用' : '已停用')
            getList()
        }
    } catch { /* ignore */ }
}

function formatDuration(row) {
    return row.serviceDuration + (row.serviceDurationUnit === 1 ? '天' : row.serviceDurationUnit === 2 ? '个月' : row.serviceDurationUnit === 3 ? '年' : '')
}

loadServiceTypes()
getList()

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
    current: currentPage.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
    currentPage.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

const columns = [
    { title: '套餐服务信息', key: 'info', width: 160 },
    { title: '服务底价', key: 'basePrice', width: 140 },
    { title: '单月底价', key: 'monthPrice', width: 140 },
    { title: '服务类型', key: 'serviceName', dataIndex: 'serviceName', width: 200 },
    { title: '生效时长', key: 'duration', width: 120 },
    { title: '对企业开放', key: 'status', width: 110, align: 'center' },
    { title: 'SDK版本', key: 'sdkVersion', width: 150 },
    { title: '最后更新时间', key: 'updatedAt', width: 170 },
    { title: '操作', key: 'action', width: 160, align: 'center', fixed: 'right' },
]
</script>

<template>
    <hmContainer>
        <a-card :styles="{ body: { padding: '20px' } }">
            <!-- 标题栏 -->
            <div class="flex items-center justify-between mb-16">
                <span class="text-16 font-600">模板管理</span>
                <a-button v-hasPermi="'package:template:add'" type="primary" @click="handleCreate">
                    <template #icon><PlusOutlined /></template>新增模板
                </a-button>
            </div>

            <!-- 搜索栏 -->
            <div class="mb-16">
                <a-space wrap>
                    <a-space-compact>
                        <a-select v-model:value="searchType" style="width: 120px"
                            :options="[{ label: '套餐服务', value: 'name' }, { label: 'ID', value: 'id' }]" />
                        <a-input v-model:value="searchValue" placeholder="输入关键字搜索" allow-clear
                            style="width: 200px" @keyup.enter="handleSearch" />
                    </a-space-compact>
                    <a-select v-model:value="searchServiceId" placeholder="请选择服务类型" allow-clear
                        style="width: 180px"
                        :options="serviceTypeOptions.map(item => ({ label: item.serviceName, value: item.id }))" />
                    <a-button type="primary" @click="handleSearch">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon><ReloadOutlined /></template>重置
                    </a-button>
                    <a-button v-hasPermi="'package:template:export'" color="green" variant="solid" :loading="loading" @click="handleExport">
                        <template #icon><DownloadOutlined /></template>导出
                    </a-button>
                </a-space>
            </div>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered
                style="width: 100%" row-key="id" :scroll="{ x: 1300 }" :pagination="tablePagination"
                @change="handlePageChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'info'">
                        <div class="font-500">{{ record.name }}</div>
                        <div class="text-gray-400 text-12">ID:{{ record.id }}</div>
                    </template>
                    <template v-else-if="column.key === 'basePrice'">
                        <div>国内: ¥{{ (record.basePriceCny / 100).toFixed(2) }}</div>
                        <div>海外: ${{ (record.basePriceUsd / 100).toFixed(2) }}</div>
                    </template>
                    <template v-else-if="column.key === 'monthPrice'">
                        <div>国内: ¥{{ (record.monthBasePriceCny / 100).toFixed(2) }}</div>
                        <div>海外: ${{ (record.monthBasePriceUsd / 100).toFixed(2) }}</div>
                    </template>
                    <template v-else-if="column.key === 'duration'">
                        {{ formatDuration(record) }}
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-switch :checked="record.status === 1" checked-children="开" un-checked-children="关"
                            @change="handleToggleStatus(record)" />
                    </template>
                    <template v-else-if="column.key === 'sdkVersion'">
                        {{ record.sdkVersionLimit === 2 ? `${record.sdkVersionStart || ''} ~ ${record.sdkVersionEnd || ''}` : '无限制' }}
                    </template>
                    <template v-else-if="column.key === 'updatedAt'">
                        {{ record.updatedAt ? new Date(record.updatedAt * 1000).toLocaleString() : '-' }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="8">
                            <a-button v-hasPermi="'package:template:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-button v-hasPermi="'package:template:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                        </a-space>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无模板数据" />
                </template>
            </a-table>
        </a-card>

        <!-- 新增/编辑模板抽屉 -->
        <TemplateDrawer v-model:show="drawerShow" :edit-data="drawerEditData"
            @success="handleDrawerSuccess" />
    </hmContainer>
</template>
