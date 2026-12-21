<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined } from '@antdv-next/icons'
import {
    getPromoCategoryList,
    addPromoCategory,
    updatePromoCategory,
    deletePromoCategory,
    getPromoLabelList,
    addPromoLabel,
    updatePromoLabel,
    deletePromoLabel,
} from '@/api/operation/promo.js'
import { fmtTime } from './constants.js'

const { message, modal } = App.useApp()

const activeTab = ref('category')

const categoryBizOptions = [
    { label: '套餐', value: 1 },
    { label: '活动', value: 2 },
    { label: '活动地址', value: 3 },
    { label: '活动模版', value: 4 },
]
const labelBizOptions = [
    { label: '套餐', value: 1 },
    { label: '活动', value: 2 },
    { label: '活动地址', value: 3 },
    { label: '活动模版', value: 4 },
]

const categoryBiz = ref(2)
const labelBiz = ref(1)
const categoryLoading = ref(false)
const labelLoading = ref(false)
const categoryList = ref([])
const labelList = ref([])

const categoryDrawer = ref(false)
const categoryEdit = ref(false)
const categoryForm = reactive({ id: undefined, bizType: 2, parentId: 0, name: '', sort: 0, status: 1 })
const labelDrawer = ref(false)
const labelEdit = ref(false)
const labelForm = reactive({ id: undefined, bizType: 1, name: '', color: '#1677ff', sort: 0, status: 1 })
const submitting = ref(false)

const parentOptions = computed(() =>
    categoryList.value.filter((c) => c.id !== categoryForm.id).map((c) => ({ label: c.name, value: c.id })),
)

const categoryColumns = [
    { key: 'name', title: '分类名称', dataIndex: 'name' },
    { key: 'code', title: '编码', width: 130 },
    { key: 'sort', title: '排序', dataIndex: 'sort', width: 90 },
    { key: 'refCount', title: '引用数', width: 90 },
    { key: 'status', title: '状态', width: 100 },
    { key: 'createdAt', title: '创建时间', width: 170 },
    { key: 'action', title: '操作', width: 140 },
]

const labelColumns = [
    { key: 'name', title: '标签名称', dataIndex: 'name' },
    { key: 'color', title: '颜色', width: 120 },
    { key: 'sort', title: '排序', dataIndex: 'sort', width: 90 },
    { key: 'status', title: '状态', width: 100 },
    { key: 'createdAt', title: '创建时间', width: 170 },
    { key: 'action', title: '操作', width: 140 },
]

async function fetchCategories() {
    categoryLoading.value = true
    try {
        const res = await getPromoCategoryList(categoryBiz.value)
        if (res.code === 0) categoryList.value = res.data?.list || []
    } catch {
        message.error('获取分类失败')
    } finally {
        categoryLoading.value = false
    }
}

async function fetchLabels() {
    labelLoading.value = true
    try {
        const res = await getPromoLabelList(labelBiz.value)
        if (res.code === 0) labelList.value = res.data?.list || []
    } catch {
        message.error('获取标签失败')
    } finally {
        labelLoading.value = false
    }
}

function openCategoryCreate() {
    categoryEdit.value = false
    Object.assign(categoryForm, { id: undefined, bizType: categoryBiz.value, parentId: 0, name: '', sort: 0, status: 1 })
    categoryDrawer.value = true
}

function openCategoryEdit(row) {
    categoryEdit.value = true
    Object.assign(categoryForm, {
        id: row.id,
        bizType: row.bizType,
        parentId: row.parentId || 0,
        name: row.name,
        sort: row.sort || 0,
        status: row.status ?? 1,
    })
    categoryDrawer.value = true
}

async function submitCategory() {
    if (!categoryForm.name.trim()) return message.warning('请输入分类名称')
    submitting.value = true
    try {
        const payload = {
            bizType: categoryForm.bizType,
            parentId: categoryForm.parentId || 0,
            name: categoryForm.name.trim(),
            sort: categoryForm.sort || 0,
            status: categoryForm.status,
        }
        const res = categoryEdit.value
            ? await updatePromoCategory({ id: categoryForm.id, ...payload })
            : await addPromoCategory(payload)
        if (res.code === 0) {
            message.success(categoryEdit.value ? '保存成功' : '创建成功')
            categoryDrawer.value = false
            fetchCategories()
        }
    } catch {
        message.error('保存失败')
    } finally {
        submitting.value = false
    }
}

function removeCategory(row) {
    modal.confirm({
        title: '确认删除该分类？',
        content: '已被业务引用的分类无法删除。',
        onOk: async () => {
            try {
                const res = await deletePromoCategory(row.id, row.bizType)
                if (res.code === 0) {
                    message.success('删除成功')
                    fetchCategories()
                }
            } catch {
                message.error('删除失败')
            }
        },
    })
}

function openLabelCreate() {
    labelEdit.value = false
    Object.assign(labelForm, { id: undefined, bizType: labelBiz.value, name: '', color: '#1677ff', sort: 0, status: 1 })
    labelDrawer.value = true
}

function openLabelEdit(row) {
    labelEdit.value = true
    Object.assign(labelForm, {
        id: row.id,
        bizType: row.bizType,
        name: row.name,
        color: row.color || '#1677ff',
        sort: row.sort || 0,
        status: row.status ?? 1,
    })
    labelDrawer.value = true
}

async function submitLabel() {
    if (!labelForm.name.trim()) return message.warning('请输入标签名称')
    submitting.value = true
    try {
        const payload = {
            bizType: labelForm.bizType,
            name: labelForm.name.trim(),
            color: labelForm.color,
            sort: labelForm.sort || 0,
            status: labelForm.status,
        }
        const res = labelEdit.value
            ? await updatePromoLabel({ id: labelForm.id, ...payload })
            : await addPromoLabel(payload)
        if (res.code === 0) {
            message.success(labelEdit.value ? '保存成功' : '创建成功')
            labelDrawer.value = false
            fetchLabels()
        }
    } catch {
        message.error('保存失败')
    } finally {
        submitting.value = false
    }
}

function removeLabel(row) {
    modal.confirm({
        title: '确认删除该标签？',
        onOk: async () => {
            try {
                const res = await deletePromoLabel(row.id, row.bizType)
                if (res.code === 0) {
                    message.success('删除成功')
                    fetchLabels()
                }
            } catch {
                message.error('删除失败')
            }
        },
    })
}

onMounted(() => {
    fetchCategories()
    fetchLabels()
})
</script>

<template>
    <div class="promo-page">
        <a-card :bordered="false">
            <a-tabs v-model:activeKey="activeTab">
                <a-tab-pane key="category" tab="业务分类">
                    <div class="toolbar">
                        <a-space>
                            <span>业务类型：</span>
                            <a-select v-model:value="categoryBiz" :options="categoryBizOptions" style="width: 150px"
                                @change="fetchCategories" />
                        </a-space>
                        <a-button type="primary" @click="openCategoryCreate">
                            <template #icon><PlusOutlined /></template>新建分类
                        </a-button>
                    </div>
                    <a-table :data-source="categoryList" :columns="categoryColumns" :loading="categoryLoading"
                        row-key="id" bordered size="middle" :pagination="false">
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'code'">
                                <a-tag v-if="record.code" class="font-mono">{{ record.code }}</a-tag>
                                <span v-else class="text-gray-400">-</span>
                            </template>
                            <template v-else-if="column.key === 'refCount'">
                                <a-tag v-if="(record.refCount || 0) > 0" color="blue">{{ record.refCount }}</a-tag>
                                <span v-else class="text-gray-400">0</span>
                            </template>
                            <template v-else-if="column.key === 'status'">
                                <a-tag :color="record.status === 1 ? 'green' : 'default'">
                                    {{ record.status === 1 ? '启用' : '停用' }}
                                </a-tag>
                            </template>
                            <template v-else-if="column.key === 'createdAt'">
                                {{ fmtTime(record.createdAt) }}
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-space :size="4">
                                    <a-button type="link" size="small" @click="openCategoryEdit(record)">编辑</a-button>
                                    <a-button type="link" size="small" danger
                                        @click="removeCategory(record)">删除</a-button>
                                </a-space>
                            </template>
                        </template>
                    </a-table>
                </a-tab-pane>

                <a-tab-pane key="label" tab="标签">
                    <div class="toolbar">
                        <a-space>
                            <span>业务类型：</span>
                            <a-select v-model:value="labelBiz" :options="labelBizOptions" style="width: 150px"
                                @change="fetchLabels" />
                        </a-space>
                        <a-button type="primary" @click="openLabelCreate">
                            <template #icon><PlusOutlined /></template>新建标签
                        </a-button>
                    </div>
                    <a-table :data-source="labelList" :columns="labelColumns" :loading="labelLoading" row-key="id"
                        bordered size="middle" :pagination="false">
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'color'">
                                <a-tag :color="record.color || 'default'">{{ record.name }}</a-tag>
                            </template>
                            <template v-else-if="column.key === 'status'">
                                <a-tag :color="record.status === 1 ? 'green' : 'default'">
                                    {{ record.status === 1 ? '启用' : '停用' }}
                                </a-tag>
                            </template>
                            <template v-else-if="column.key === 'createdAt'">
                                {{ fmtTime(record.createdAt) }}
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-space :size="4">
                                    <a-button type="link" size="small" @click="openLabelEdit(record)">编辑</a-button>
                                    <a-button type="link" size="small" danger @click="removeLabel(record)">删除</a-button>
                                </a-space>
                            </template>
                        </template>
                    </a-table>
                </a-tab-pane>
            </a-tabs>
        </a-card>

        <a-drawer v-model:open="categoryDrawer" :title="categoryEdit ? '编辑分类' : '新建分类'" :size="480"
            :mask="{ closable: false }" destroy-on-close>
            <a-form :model="categoryForm" layout="vertical">
                <a-form-item label="业务类型" required>
                    <a-select v-model:value="categoryForm.bizType" :options="categoryBizOptions" :disabled="categoryEdit" />
                </a-form-item>
                <a-form-item label="分类名称" required>
                    <a-input v-model:value="categoryForm.name" :maxlength="50" />
                </a-form-item>
                <a-form-item label="父级分类">
                    <a-select v-model:value="categoryForm.parentId" :options="parentOptions" allow-clear
                        placeholder="不选为一级分类" style="width: 100%" />
                </a-form-item>
                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="排序">
                            <a-input-number v-model:value="categoryForm.sort" :min="0" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="状态">
                            <a-radio-group v-model:value="categoryForm.status">
                                <a-radio :value="1">启用</a-radio>
                                <a-radio :value="0">停用</a-radio>
                            </a-radio-group>
                        </a-form-item>
                    </a-col>
                </a-row>
            </a-form>
            <template #footer>
                <a-space>
                    <a-button @click="categoryDrawer = false">取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="submitCategory">保存</a-button>
                </a-space>
            </template>
        </a-drawer>

        <a-drawer v-model:open="labelDrawer" :title="labelEdit ? '编辑标签' : '新建标签'" :size="480"
            :mask="{ closable: false }" destroy-on-close>
            <a-form :model="labelForm" layout="vertical">
                <a-form-item label="业务类型" required>
                    <a-select v-model:value="labelForm.bizType" :options="labelBizOptions" :disabled="labelEdit" />
                </a-form-item>
                <a-form-item label="标签名称" required>
                    <a-input v-model:value="labelForm.name" :maxlength="30" />
                </a-form-item>
                <a-form-item label="颜色">
                    <a-input v-model:value="labelForm.color" placeholder="#1677ff" />
                </a-form-item>
                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="排序">
                            <a-input-number v-model:value="labelForm.sort" :min="0" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="状态">
                            <a-radio-group v-model:value="labelForm.status">
                                <a-radio :value="1">启用</a-radio>
                                <a-radio :value="0">停用</a-radio>
                            </a-radio-group>
                        </a-form-item>
                    </a-col>
                </a-row>
            </a-form>
            <template #footer>
                <a-space>
                    <a-button @click="labelDrawer = false">取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="submitLabel">保存</a-button>
                </a-space>
            </template>
        </a-drawer>
    </div>
</template>

<style scoped>
.toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;
}
</style>
