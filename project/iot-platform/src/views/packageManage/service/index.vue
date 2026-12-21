<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, SwapOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import {
    getPackageServices,
    deletePackageService,
    batchMovePackageService,
    getPackageServiceCategoryList,
} from '@/api/packages/packageService.js'
import ServiceDialog from './components/ServiceDialog.vue'
import ServiceCategoryPanel from './components/ServiceCategoryPanel.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const allData = ref([])
const tableData = computed(() => {
    if (!activeCategoryId.value) return allData.value
    return allData.value.filter(item => Number(item.categoryId) === Number(activeCategoryId.value))
})
const activeCategoryId = ref(null)
const categoryPanelRef = ref(null)

// 新增/编辑弹窗
const dialogShow = ref(false)
const dialogEditData = ref(null)

// 批量选择
const selectedRows = ref([])
const batchMoveVisible = ref(false)
const targetCategoryId = ref(null)
const categoryOptions = ref([])
const batchMoveSubmitting = ref(false)

async function getList() {
    loading.value = true
    try {
        const res = await getPackageServices()
        if (res.code === 0) {
            allData.value = res.data?.list || []
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

function onCategoryChange(categoryId) {
    activeCategoryId.value = categoryId
    selectedRows.value = []
}

function handleCreate() {
    dialogEditData.value = null
    dialogShow.value = true
}

function handleEdit(row) {
    dialogEditData.value = { ...row }
    dialogShow.value = true
}

function handleDelete(row) {
    modal.confirm({
        title: '删除服务',
        content: `确定删除服务「${row.serviceName}」吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deletePackageService(row.id)
            if (res.code === 0) {
                message.success('删除成功')
                getList()
                categoryPanelRef.value?.loadCategories(true)
            }
        },
    })
}

function handleDialogSuccess() {
    getList()
    categoryPanelRef.value?.loadCategories(true)
}

function handleSelectionChange(selectedRowKeys) {
    selectedRows.value = selectedRowKeys
}

function handleBatchMove() {
    targetCategoryId.value = null
    batchMoveVisible.value = true
    loadCategoryOptions()
}

async function loadCategoryOptions() {
    try {
        const res = await getPackageServiceCategoryList()
        if (res.code === 0) {
            // 过滤掉当前所处分类
            categoryOptions.value = (res.data?.list || []).filter(
                cat => cat.id !== activeCategoryId.value
            )
        }
    } catch { /* ignore */ }
}

async function handleBatchMoveSubmit() {
    if (!targetCategoryId.value) {
        message.warning('请选择目标服务分类')
        return
    }
    batchMoveSubmitting.value = true
    try {
        const res = await batchMovePackageService({
            ids: selectedRows.value,
            categoryId: targetCategoryId.value,
        })
        if (res.code === 0) {
            message.success('批量移动成功')
            batchMoveVisible.value = false
            selectedRows.value = []
            getList()
        }
    } catch { /* ignore */ } finally {
        batchMoveSubmitting.value = false
    }
}

getList()

const columns = [
    { title: '服务名称', key: 'serviceName', dataIndex: 'serviceName', width: 160 },
    { title: '服务ID', key: 'serviceId', dataIndex: 'serviceId', width: 160 },
    { title: '描述', key: 'descr', dataIndex: 'descr', width: 180, ellipsis: true },
    { title: '所属分类', key: 'categoryName', dataIndex: 'categoryName', width: 120 },
    { title: '最后更新', key: 'updatedAt', width: 180 },
    { title: '操作', key: 'action', width: 160, align: 'center', fixed: 'right' },
]
</script>

<template>
    <hmContainer>
        <a-card :styles="{ body: { padding: '20px' } }">
            <div class="layout-wrap">
                <!-- 左侧：服务分类 -->
                <ServiceCategoryPanel ref="categoryPanelRef" v-model="activeCategoryId" @change="onCategoryChange" />

                <!-- 右侧：服务列表 -->
                <div class="service-panel">
                    <div class="flex items-center justify-between mb-16">
                        <span class="text-16 font-600">服务管理</span>
                        <div class="flex items-center gap-8">
                            <a-button v-hasPermi="'package:service:batchMove'"
                                :disabled="selectedRows.length === 0"
                                @click="handleBatchMove"
                            >
                                <template #icon><SwapOutlined /></template>批量移动
                            </a-button>
                            <a-button v-hasPermi="'package:service:add'" type="primary" @click="handleCreate" :disabled="!activeCategoryId">
                                <template #icon><PlusOutlined /></template>新增服务
                            </a-button>
                        </div>
                    </div>

                    <a-table
                        :data-source="tableData"
                        :columns="columns"
                        :loading="loading"
                        bordered
                        style="width: 100%"
                        row-key="id"
                        :scroll="{ x: 1200 }"
                        :row-selection="{ type: 'checkbox', selectedRowKeys: selectedRows, onChange: handleSelectionChange }"
                    >
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'serviceName'">
                                {{ record.serviceName }}
                            </template>
                            <template v-else-if="column.key === 'descr'">
                                {{ record.descr || '-' }}
                            </template>
                            <template v-else-if="column.key === 'updatedAt'">
                                {{ record.updatedAt ? new Date(record.updatedAt * 1000).toLocaleString() : '-' }}
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-space :size="8">
                                    <a-button v-hasPermi="'package:service:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)">
                                        <template #icon><EditOutlined /></template>修改
                                    </a-button>
                                    <a-button v-hasPermi="'package:service:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)">
                                        <template #icon><DeleteOutlined /></template>删除
                                    </a-button>
                                </a-space>
                            </template>
                        </template>
                        <template #emptyText>
                            <a-empty description="暂无服务" />
                        </template>
                    </a-table>

                </div>
            </div>
        </a-card>

        <ServiceDialog
            v-model:show="dialogShow"
            :edit-data="dialogEditData"
            :category-id="activeCategoryId"
            @success="handleDialogSuccess"
        />

        <!-- 批量移动弹窗 -->
        <a-modal
            v-model:open="batchMoveVisible"
            title="批量移动服务"
            :width="450"
            :mask="{ closable: false }"
            destroy-on-hidden
        >
            <a-form :disabled="batchMoveSubmitting" layout="vertical">
                <a-form-item label="已选服务数">
                    <span class="text-14">{{ selectedRows.length }} 个服务</span>
                </a-form-item>
                <a-form-item label="目标分类" required>
                    <a-select
                        v-model:value="targetCategoryId"
                        placeholder="请选择目标服务分类"
                        style="width: 100%"
                        :options="categoryOptions.map(cat => ({ label: cat.name, value: cat.id }))"
                    />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="batchMoveVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="batchMoveSubmitting" @click="handleBatchMoveSubmit">
                    <template #icon><CheckOutlined /></template>确定
                </a-button>
            </template>
        </a-modal>
    </hmContainer>
</template>

<style scoped>
.layout-wrap {
    display: flex;
    min-height: 500px;
}

.service-panel {
    flex: 1;
    min-width: 0;
}
</style>
