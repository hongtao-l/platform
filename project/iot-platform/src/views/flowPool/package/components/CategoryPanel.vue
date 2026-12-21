<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { App } from 'antdv-next'
import {
    AppstoreOutlined,
    CheckOutlined,
    DeleteOutlined,
    EditOutlined,
    FolderOpenOutlined,
    FolderOutlined,
    InboxOutlined,
    PlusOutlined,
} from '@antdv-next/icons'
import { deleteCategory, getCategoryTree } from '@/api/flowPool/package.js'
import CategoryDialog from './CategoryDialog.vue'

const { message, modal } = App.useApp()

const modelValue = defineModel({ default: undefined })
const props = defineProps({
    companyId: { type: String, default: '0' },
})
const emit = defineEmits(['change', 'refresh'])

const loading = ref(false)
const categories = ref([])
const expandedKeys = ref([])

const dialogVisible = ref(false)
const dialogParentId = ref(0)
const dialogEditData = ref(null)

const FIELD_NAMES = { title: 'name', key: 'key', children: 'children' }

/** 树只渲染真实分类；「全部分类 / 未分类」作为独立筛选项 */
const treeData = computed(() => {
    const walk = (list) => (list || []).map((item) => ({
        ...item,
        key: `c-${item.id}`,
        children: walk(item.children),
    }))
    return walk(categories.value)
})

const selectedKeys = computed(() => {
    if (modelValue.value === undefined || modelValue.value === null || Number(modelValue.value) === 0) return []
    return [`c-${modelValue.value}`]
})

const isAllActive = computed(() => modelValue.value === undefined || modelValue.value === null)
const isUnclassifiedActive = computed(() => Number(modelValue.value) === 0)

async function loadCategories() {
    loading.value = true
    try {
        const res = await getCategoryTree({ companyId: props.companyId })
        if (res.code === 0) {
            categories.value = res.data?.list || []
            const keys = []
            const walk = (list) => list.forEach((item) => {
                if (item.children?.length) {
                    keys.push(`c-${item.id}`)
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

function pickAll() {
    modelValue.value = undefined
    emit('change', undefined)
}

function pickUnclassified() {
    modelValue.value = 0
    emit('change', 0)
}

function handleSelect(keys, e) {
    const key = keys?.[0]
    if (!key) {
        pickAll()
        return
    }
    const node = e?.node || {}
    const value = node.id ?? Number(String(key).replace('c-', ''))
    modelValue.value = value
    emit('change', value)
}

function openAdd(parentId = 0) {
    dialogParentId.value = parentId
    dialogEditData.value = null
    dialogVisible.value = true
}

function openEdit(node) {
    dialogEditData.value = { ...node }
    dialogVisible.value = true
}

function handleDelete(node) {
    modal.confirm({
        title: '删除分类',
        content: `确定删除分类「${node.name}」吗？`,
        okText: '删除',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: async () => {
            const res = await deleteCategory(node.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (Number(modelValue.value) === Number(node.id)) {
                    modelValue.value = undefined
                    emit('change', undefined)
                }
                await loadCategories()
                emit('refresh')
            }
        },
    })
}

function handleDialogSuccess() {
    loadCategories()
    emit('refresh')
}

watch(() => props.companyId, () => {
    modelValue.value = undefined
    emit('change', undefined)
    loadCategories()
})

onMounted(loadCategories)

defineExpose({ refresh: loadCategories })
</script>

<template>
    <div class="category-panel">
        <div class="panel-header">
            <div class="panel-title">
                <FolderOpenOutlined />
                <span class="ml-6">套餐分类</span>
            </div>
            <a-tooltip title="新增一级分类">
                <a-button type="primary" shape="circle" size="small" @click="openAdd(0)">
                    <template #icon><PlusOutlined /></template>
                </a-button>
            </a-tooltip>
        </div>

        <div class="panel-body">
            <div class="filter-group">
                <div class="filter-item" :class="{ active: isAllActive }" @click="pickAll">
                    <AppstoreOutlined class="filter-icon" />
                    <span class="filter-label">全部分类</span>
                    <CheckOutlined v-if="isAllActive" class="filter-check" />
                </div>
                <div class="filter-item" :class="{ active: isUnclassifiedActive }" @click="pickUnclassified">
                    <InboxOutlined class="filter-icon" />
                    <span class="filter-label">未分类</span>
                    <CheckOutlined v-if="isUnclassifiedActive" class="filter-check" />
                </div>
            </div>

            <a-divider class="divider">分类</a-divider>

            <a-spin :spinning="loading">
                <a-tree v-if="treeData.length" :tree-data="treeData" :field-names="FIELD_NAMES"
                    :selected-keys="selectedKeys" :expanded-keys="expandedKeys" block-node
                    @update:expanded-keys="expandedKeys = $event" @select="handleSelect">
                    <template #titleRender="node">
                        <div class="tree-node">
                            <span class="node-label">
                                <FolderOpenOutlined v-if="node.children?.length" class="node-icon" />
                                <FolderOutlined v-else class="node-icon" />
                                <span class="truncate">{{ node.name }}</span>
                            </span>
                            <span class="node-actions" @click.stop>
                                <PlusOutlined v-if="!node.parentId" class="action-icon" @click="openAdd(node.id)" />
                                <EditOutlined class="action-icon" @click="openEdit(node)" />
                                <DeleteOutlined class="action-icon danger" @click="handleDelete(node)" />
                            </span>
                        </div>
                    </template>
                </a-tree>
                <div v-else-if="!loading" class="empty">暂无分类</div>
            </a-spin>
        </div>

        <CategoryDialog v-model:show="dialogVisible" :company-id="props.companyId" :parent-id="dialogParentId"
            :root-categories="categories" :edit-data="dialogEditData" @success="handleDialogSuccess" />
    </div>
</template>

<style scoped>
.category-panel {
    display: flex;
    flex-direction: column;
    width: 220px;
    min-width: 220px;
    height: 100%;
    background: #fff;
}

.panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 12px 8px;
}

.panel-title {
    display: flex;
    align-items: center;
    font-size: 14px;
    font-weight: 600;
    color: #1f2329;
}

.panel-body {
    flex: 1;
    overflow-y: auto;
    padding: 0 8px 12px;
}

.filter-group {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.filter-item {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 10px;
    border-radius: 6px;
    color: #4e5969;
    cursor: pointer;
    transition: background-color 0.2s, color 0.2s;
}

.filter-item:hover {
    background: #f2f3f5;
}

.filter-item.active {
    background: #e8f3ff;
    color: #1677ff;
    font-weight: 600;
}

.filter-icon {
    font-size: 14px;
}

.filter-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.filter-check {
    font-size: 12px;
}

.divider {
    margin: 8px 0 4px;
    font-size: 12px;
    color: #a9aeb8;
}

.divider :deep(.ant-divider-inner-text) {
    padding: 0 8px 0 4px;
}

.panel-body :deep(.ant-tree) {
    background: transparent;
    font-size: 13px;
}

.panel-body :deep(.ant-tree .ant-tree-treenode) {
    width: 100%;
    padding: 1px 0;
    align-items: center;
}

.panel-body :deep(.ant-tree .ant-tree-node-content-wrapper) {
    flex: 1;
    min-width: 0;
    height: 32px;
    line-height: 32px;
    padding: 0 8px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    transition: background-color 0.2s;
}

.panel-body :deep(.ant-tree .ant-tree-title) {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
}

.panel-body :deep(.ant-tree .ant-tree-node-content-wrapper:hover) {
    background: #f2f3f5;
}

.panel-body :deep(.ant-tree .ant-tree-node-selected) {
    background: #e8f3ff !important;
    color: #1677ff;
    font-weight: 600;
}

.tree-node {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-width: 0;
    gap: 6px;
}

.node-label {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    flex: 1;
    overflow: hidden;
}

.node-icon {
    flex: none;
    font-size: 13px;
    color: #86909c;
}

.ant-tree-node-selected .node-icon {
    color: #1677ff;
}

.node-actions {
    display: none;
    align-items: center;
    gap: 6px;
    flex: none;
    margin-left: auto;
}

/* 整行悬浮时显示操作按钮，而不是只在文字上悬浮 */
.panel-body :deep(.ant-tree .ant-tree-treenode:hover) .node-actions {
    display: inline-flex;
}

.action-icon {
    font-size: 13px;
    color: #86909c;
}

.action-icon:hover {
    color: #1677ff;
}

.action-icon.danger:hover {
    color: #ff4d4f;
}

.empty {
    margin-top: 24px;
}

.ml-6 {
    margin-left: 6px;
}

.truncate {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
</style>
