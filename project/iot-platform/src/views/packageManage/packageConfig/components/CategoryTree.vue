<script setup>
/**
 * 套餐分类树组件 — 自行管理增删改查
 * 对外只暴露 v-model（选中的分类id）和 check 事件
 */
import { App } from 'antdv-next'
import { FolderOpenOutlined, PlusOutlined, EditOutlined, DeleteOutlined, FolderOutlined, FileOutlined } from '@antdv-next/icons'
import {
    getPackageCategoryTree,
    deletePackageCategory,
} from '@/api/packages/packageCategory.js'
import CategoryDialog from './CategoryDialog.vue'

const { message, modal } = App.useApp()

const modelValue = defineModel({ default: '' })
const emit = defineEmits(['check'])

const loading = ref(false)
const categories = ref([])
const treeRef = ref()
const expandedKeys = ref([])

// 弹窗控制
const dialogVisible = ref(false)
const dialogParentId = ref('')
const dialogEditData = ref(null)

const fieldNames = { title: 'name', key: 'id', children: 'children' }

// ---- 数据加载 ----
async function loadCategories() {
    loading.value = true
    try {
        const res = await getPackageCategoryTree()
        if (res.code === 0) {
            categories.value = res.data.list || []
            // 加载后展开所有节点
            const keys = []
            const walk = (list) => list.forEach(item => {
                if (item.children?.length) {
                    keys.push(item.id)
                    walk(item.children)
                }
            })
            walk(categories.value)
            expandedKeys.value = keys
        }
    } finally {
        loading.value = false
    }
}

// ---- 选中 ----
function handleNodeClick(selectedKeys, e) {
    const data = e?.node || {}
    if (selectedKeys?.length) {
        modelValue.value = data.id ?? selectedKeys[0]
    } else {
        modelValue.value = ''
    }
    emit('check', data)
}

// ---- 新增 ----
function openAdd(parentId = '') {
    dialogParentId.value = parentId
    dialogEditData.value = null
    dialogVisible.value = true
}

// ---- 编辑 ----
function openEdit(data) {
    dialogParentId.value = ''
    dialogEditData.value = { ...data }
    dialogVisible.value = true
}

// ---- 删除 ----
async function handleDelete(data) {
    modal.confirm({
        title: '提示',
        content: `确定删除分类「${data.name}」吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deletePackageCategory(data.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (modelValue.value === data.id) modelValue.value = ''
                await loadCategories()
            }
        },
    })
}

function handleDialogSuccess() {
    loadCategories()
}

// 暴露刷新方法
defineExpose({ refresh: loadCategories })

// 初始化
loadCategories()
</script>

<template>
    <a-card class="category-tree" :styles="{ body: { padding: 0, display: 'flex', flexDirection: 'column', height: '100%' } }">
        <template #title>
            <div class="flex items-center justify-between w-full">
                <div class="flex items-center">
                    <FolderOpenOutlined class="mr-6" :style="{ fontSize: '16px' }" />
                    <span class="font-600">套餐分类</span>
                </div>
                <a-button type="primary" shape="circle" size="small" @click="openAdd()">
                    <template #icon><PlusOutlined /></template>
                </a-button>
            </div>
        </template>

        <div class="tree-body">
            <a-spin :spinning="loading">
            <a-tree ref="treeRef" :tree-data="categories" :field-names="fieldNames"
                :expanded-keys="expandedKeys" @update:expanded-keys="expandedKeys = $event"
                :selected-keys="modelValue ? [modelValue] : []"
                :selectable="true" @select="handleNodeClick">
                <template #titleRender="nodeData">
                    <div class="tree-node">
                        <div class="node-label">
                            <img v-if="nodeData.icon" :src="nodeData.icon" class="node-icon" />
                            <FolderOutlined v-else-if="nodeData.children?.length" class="mr-6" :style="{ fontSize: '14px' }" />
                            <FileOutlined v-else class="mr-6" :style="{ fontSize: '14px' }" />
                            <span class="truncate">{{ nodeData.name }}</span>
                        </div>
                        <div class="node-actions" @click.stop>
                            <PlusOutlined v-if="nodeData.children?.length || !nodeData.parentId" class="action-icon"
                                :style="{ fontSize: '14px' }" @click="openAdd(nodeData.id)" />
                            <EditOutlined class="action-icon" :style="{ fontSize: '14px' }" @click="openEdit(nodeData)" />
                            <DeleteOutlined class="action-icon danger" :style="{ fontSize: '14px' }" @click="handleDelete(nodeData)" />
                        </div>
                    </div>
                </template>
            </a-tree>
            <a-empty v-if="!loading && categories.length === 0" description="暂无分类" />
            </a-spin>
        </div>

        <!-- 新增/编辑弹窗 -->
        <CategoryDialog v-model:show="dialogVisible" :parent-id="dialogParentId" :edit-data="dialogEditData"
            @success="handleDialogSuccess" />
    </a-card>
</template>

<style scoped>
.category-tree {
    width: 220px;
    min-width: 220px;
    border-radius: 0;
    border: none;
    border-right: 1px solid #e5e6eb;
}

.category-tree :deep(.ant-card-head) {
    padding: 12px 16px;
    min-height: 49px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
}

.tree-body {
    flex: 1;
    overflow-y: auto;
    padding: 8px 0;
}

.tree-body :deep(.ant-tree) {
    background: transparent;
}

.tree-body :deep(.ant-tree-node-content-wrapper) {
    flex: 1;
    min-width: 0;
}

.tree-node {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    overflow: hidden;
    padding-right: 8px;
}

.node-label {
    display: flex;
    align-items: center;
    overflow: hidden;
    font-size: 14px;
    min-width: 0;
}

.node-icon {
    width: 20px;
    height: 20px;
    border-radius: 4px;
    margin-right: 6px;
    flex-shrink: 0;
    object-fit: cover;
}

.node-actions {
    display: none;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    margin-left: 8px;
}

.tree-node:hover .node-actions {
    display: flex;
}

.action-icon {
    cursor: pointer;
    color: #606266;
    transition: color 0.2s;
}

.action-icon:hover {
    color: #1677ff;
}

.action-icon.danger:hover {
    color: #ff4d4f;
}
</style>
