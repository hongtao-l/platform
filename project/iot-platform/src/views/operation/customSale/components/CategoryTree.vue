<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
  getCustomSaleCategoryTree,
  deleteCustomSaleCategory,
  sortCustomSaleCategory,
} from '@/api/operation/customSale.js'
import { buildCategoryTreeData, flattenTree, isInCategorySubtree } from '../helper.js'
import CategoryDialog from './CategoryDialog.vue'

const props = defineProps({
  entryId: { type: [String, Number], required: true },
})

const emit = defineEmits(['refresh'])

const { message, modal } = App.useApp()

// 当前视图：{ type: 'all' | 'uncategorized' | 'category', id }
const view = defineModel('view', { default: () => ({ type: 'all', id: null }) })

const treeData = ref([])
const expandedKeys = ref([])
const selectedKeys = ref(['all'])
const loading = ref(false)

const dialogVisible = ref(false)
const editData = ref(null)
const dialogParentId = ref(0)

async function fetchTree() {
  loading.value = true
  try {
    const res = await getCustomSaleCategoryTree({ entryId: props.entryId })
    if (res.code === 0) {
      const data = res.data || {}
      treeData.value = buildCategoryTreeData(data.list || [], {
        total: data.totalPackageCount || 0,
        uncategorized: data.uncategorizedCount || 0,
      })
      // 默认展开所有分类节点
      expandedKeys.value = flattenTree(treeData.value)
        .filter((n) => n.nodeType === 'category')
        .map((n) => n.id)
    }
  } finally {
    loading.value = false
  }
}

function onSelect(keys) {
  const key = keys && keys.length ? keys[0] : undefined
  selectedKeys.value = key === undefined ? [] : [key]
  if (key === undefined || key === 'all') {
    view.value = { type: 'all', id: null }
  } else if (key === 'uncategorized') {
    view.value = { type: 'uncategorized', id: 0 }
  } else {
    view.value = { type: 'category', id: key }
  }
  emit('refresh')
}

// 拖拽排序/移动：拖到节点内部=成为其子分类；拖到节点间隙=与该节点同级；拖到固定节点或空白=落到一级末尾
async function onDrop(info) {
  const dragId = info.dragNode?.key
  const dropId = info.node?.key
  const flat = flattenTree(treeData.value)
  const drag = flat.find((n) => n.id === dragId)
  const drop = flat.find((n) => n.id === dropId)

  // 「所有分类」「未分类」是虚拟视图节点，不可作为拖拽源
  if (!drag || drag.nodeType !== 'category') {
    message.warning('「所有分类」「未分类」不支持拖动')
    await fetchTree()
    return
  }

  // 拖到节点内部 → 成为其子分类；拖到间隙（或固定节点/空白）→ 与该节点同级 / 落到一级
  const dropIsCategory = drop && drop.nodeType === 'category'
  const toInner = info.dropToGap === false
  const targetParentId = dropIsCategory ? (toInner ? drop.id : drop.parentId || 0) : 0

  // 防环：不能拖到自身或自己的子孙内部（后端仍会兜底校验）
  if (dropIsCategory && toInner && isInCategorySubtree(flat, drag.id, drop.id)) {
    message.warning('不能将分类移动到其自身或子分类下')
    await fetchTree()
    return
  }

  // 目标父级下的兄弟顺序（不含被拖节点），再把被拖节点插到落点
  const siblings = flat.filter(
    (n) => n.nodeType === 'category' && n.id !== drag.id && (n.parentId || 0) === targetParentId,
  )
  const ids = siblings.map((n) => n.id)

  let to = ids.length
  if (dropIsCategory) {
    const dropIdx = ids.indexOf(drop.id)
    if (dropIdx >= 0) {
      if (toInner) {
        // 落到该子级首位
        to = dropIdx
      } else {
        // 间隙：dropPosition 相对被放置节点（上=-1 / 下=1）
        const dropPos = String(info.node?.pos || '').split('-')
        let rel = 0
        if (dropPos.length && info.dropPosition !== undefined) {
          rel = info.dropPosition - Number(dropPos[dropPos.length - 1])
        }
        to = rel === -1 ? dropIdx : dropIdx + 1
      }
    }
  }
  ids.splice(to, 0, drag.id)
  const items = ids.map((id, idx) => ({ id, sortOrder: idx + 1 }))

  try {
    const res = await sortCustomSaleCategory({
      entryId: Number(props.entryId),
      id: drag.id,
      parentId: targetParentId,
      items,
    })
    if (res.code === 0) {
      message.success('排序已更新')
    }
  } finally {
    await fetchTree()
  }
}

function openAddRoot() {
  editData.value = null
  dialogParentId.value = 0
  dialogVisible.value = true
}

function openAddChild(node) {
  editData.value = null
  dialogParentId.value = node.id
  dialogVisible.value = true
}

function openEdit(node) {
  editData.value = node
  dialogParentId.value = 0
  dialogVisible.value = true
}

function handleDelete(node) {
  modal.confirm({
    title: '删除确认',
    content: `确定删除分类「${node.name}」吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteCustomSaleCategory(node.id)
      if (res.code === 0) {
        message.success('删除成功')
        if (selectedKeys.value[0] === node.id) {
          onSelect(['all']) // 内部会 emit('refresh')
        } else {
          emit('refresh')
        }
      }
    },
  })
}

function handleDialogRefresh() {
  // 分类增删改后由父级统一刷新（父级会调本组件 reload），避免重复请求
  emit('refresh')
}

fetchTree()

defineExpose({ reload: fetchTree })

// titleRender 插槽入参兼容：直接节点 / { dataRef } / { node }
function resolveNode(p) {
  if (!p) return {}
  if (p.dataRef) return p.dataRef
  if (p.node) return p.node
  return p
}
</script>

<template>
  <div class="category-tree">
    <div class="tree-header">
      <span class="tree-title">分类</span>
      <a-button type="primary" size="small" @click="openAddRoot">
        <template #icon><PlusOutlined /></template>新增一级分类
      </a-button>
    </div>
    <p class="tree-tip">最多三级，可拖拽排序</p>

    <div class="tree-body">
      <a-spin :spinning="loading">
        <a-tree
          v-model:expanded-keys="expandedKeys"
          :tree-data="treeData"
          :selected-keys="selectedKeys"
          draggable
          block-node
          :field-names="{ title: 'name', key: 'id', children: 'children' }"
          @select="onSelect"
          @drop="onDrop"
        >
          <template #titleRender="slotProps">
            <div class="node-row">
              <span class="node-name">{{ resolveNode(slotProps).name }}</span>
              <span class="node-count">{{ resolveNode(slotProps).count || 0 }}</span>
              <span v-if="resolveNode(slotProps).nodeType === 'category'" class="node-actions">
                <a-tooltip v-if="(resolveNode(slotProps).level || 1) < 3" title="新增子分类">
                  <a-button
                    type="text"
                    size="small"
                    class="node-action"
                    @click.stop="openAddChild(resolveNode(slotProps))"
                  >
                    <template #icon><PlusOutlined /></template>
                  </a-button>
                </a-tooltip>
                <a-tooltip title="编辑">
                  <a-button
                    type="text"
                    size="small"
                    class="node-action"
                    @click.stop="openEdit(resolveNode(slotProps))"
                  >
                    <template #icon><EditOutlined /></template>
                  </a-button>
                </a-tooltip>
                <a-tooltip title="删除">
                  <a-button
                    type="text"
                    size="small"
                    class="node-action danger"
                    @click.stop="handleDelete(resolveNode(slotProps))"
                  >
                    <template #icon><DeleteOutlined /></template>
                  </a-button>
                </a-tooltip>
              </span>
            </div>
          </template>
        </a-tree>
      </a-spin>
    </div>

    <CategoryDialog
      v-model="dialogVisible"
      :entry-id="entryId"
      :edit-data="editData"
      :parent-id="dialogParentId"
      @refresh="handleDialogRefresh"
    />
  </div>
</template>

<style scoped>
.category-tree {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px;
  overflow: hidden;
}

.tree-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.tree-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.tree-tip {
  margin: 0 0 8px;
  font-size: 12px;
  color: #909399;
}

.tree-body {
  flex: 1;
  min-height: 0;
  max-height: 460px;
  overflow-y: auto;
  /* 长名称不允许把容器横向撑破，统一交给省略号处理 */
  overflow-x: hidden;
  padding-right: 4px;
}

.tree-body :deep(.ant-tree) {
  background: transparent;
}

/* 关键：让 flex 链逐级可收缩，长名称才会走省略号，而不是把右侧操作区挤出可视区 */
.tree-body :deep(.ant-tree-treenode) {
  width: 100%;
  min-width: 0;
}

.tree-body :deep(.ant-tree-node-content-wrapper) {
  min-width: 0;
  overflow: hidden;
  border-radius: 4px;
}

.tree-body :deep(.ant-tree-title) {
  display: block;
  min-width: 0;
  overflow: hidden;
}

.node-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  padding-right: 8px;
}

.node-row:hover .node-actions {
  visibility: visible;
}

.node-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #303133;
}

.node-count {
  flex: 0 0 auto;
  min-width: 20px;
  padding: 0 6px;
  font-size: 12px;
  line-height: 18px;
  text-align: center;
  color: #909399;
  background: #f0f2f5;
  border-radius: 9px;
}

.node-actions {
  flex: 0 0 auto;
  visibility: hidden;
  display: flex;
  align-items: center;
  gap: 2px;
}

.node-action {
  padding: 0 4px;
  font-size: 13px;
  color: #1677ff;
}

.node-action:hover {
  background: #f0f2f5;
  border-radius: 4px;
}

.node-action.danger {
  color: #ff4d4f;
}

.node-action.danger:hover {
  background: #fff1f0;
}
</style>
