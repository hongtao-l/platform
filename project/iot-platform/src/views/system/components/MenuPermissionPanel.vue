<script setup>
import { computed, ref, watch } from 'vue'
import { DownOutlined } from '@antdv-next/icons'
import { IDENTIFY_TAG_MAP } from '@/utils/identifyTag.js'

/**
 * 角色权限面板
 *
 * 布局：菜单一行；按钮另起一行横向排列，首行缩进两个字符；目录/菜单/按钮保持父子级联勾选。
 * 数据：menu tree（目录 1 / 菜单 2 / 按钮 3 / 外链 4），按钮作为菜单的子节点渲染。
 */
const props = defineProps({
    treeData: { type: Array, default: () => [] },
    checkedKeys: { type: Array, default: () => [] },
    halfCheckedKeys: { type: Array, default: () => [] },
    showStatus: { type: Boolean, default: false },
    showIdentifyTags: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['check'])

// id -> node / 父节点
const indexed = computed(() => {
    const map = new Map()
    const parents = new Map()
    const walk = (nodes, parentId) => {
        ;(nodes || []).forEach((node) => {
            map.set(node.id, node)
            parents.set(node.id, parentId)
            walk(node.children || [], node.id)
        })
    }
    walk(props.treeData, 0)
    return { map, parents }
})

// 渲染行：目录行、菜单行（带按钮行）、顶层按钮行
const rows = computed(() => {
    const out = []
    const walk = (nodes, depth) => {
        ;(nodes || []).forEach((node) => {
            if (node.menuType === 3) {
                out.push({ key: node.id, type: 'button', node, depth })
                return
            }
            if (node.menuType === 1) {
                out.push({ key: node.id, type: 'dir', node, depth })
                walk(node.children || [], depth + 1)
                return
            }
            const children = node.children || []
            const buttons = children.filter((child) => child.menuType === 3)
            out.push({ key: node.id, type: 'menu', node, depth, buttons })
            walk(children.filter((child) => child.menuType !== 3), depth + 1)
        })
    }
    walk(props.treeData, 0)
    return out
})

// 勾选/半选状态：父级由子级推导，叶子取 checkedKeys
const stateMap = computed(() => {
    const checked = new Set(props.checkedKeys || [])
    const half = new Set(props.halfCheckedKeys || [])
    const state = new Map()
    const walk = (nodes) => {
        ;(nodes || []).forEach((node) => {
            const children = node.children || []
            if (children.length) {
                walk(children)
                const all = children.every((child) => state.get(child.id)?.checked)
                const some = children.some((child) => {
                    const childState = state.get(child.id)
                    return childState?.checked || childState?.indeterminate
                })
                state.set(node.id, { checked: all, indeterminate: !all && (some || half.has(node.id)) })
            } else {
                state.set(node.id, { checked: checked.has(node.id), indeterminate: false })
            }
        })
    }
    walk(props.treeData)
    return state
})

function stateOf(node) {
    return stateMap.value.get(node.id) || { checked: false, indeterminate: false }
}

// 节点完整路径：目录 / 菜单 / 按钮，用于停用提示定位
const pathMap = computed(() => {
    const map = new Map()
    const walk = (nodes, parentPath) => {
        ;(nodes || []).forEach((node) => {
            const path = parentPath ? `${parentPath} / ${node.menuName}` : node.menuName
            map.set(node.id, path)
            walk(node.children || [], path)
        })
    }
    walk(props.treeData, '')
    return map
})

function pathOf(node) {
    return pathMap.value.get(node.id) || node.menuName
}

// 目录展开/收起（默认全部展开）
const collapsedKeys = ref([])
const collapsedSet = computed(() => new Set(collapsedKeys.value))

watch(() => props.treeData, () => {
    collapsedKeys.value = []
})

function isCollapsed(id) {
    return collapsedSet.value.has(id)
}

function toggleExpand(node) {
    const next = new Set(collapsedKeys.value)
    if (next.has(node.id)) next.delete(node.id)
    else next.add(node.id)
    collapsedKeys.value = [...next]
}

// 折叠目录后隐藏其全部后代行
const visibleRows = computed(() => {
    return rows.value.filter((row) => {
        let parentId = indexed.value.parents.get(row.node.id) || 0
        while (parentId) {
            if (collapsedSet.value.has(parentId)) return false
            parentId = indexed.value.parents.get(parentId) || 0
        }
        return true
    })
})

// 目录行按层级缩进；下级菜单额外再加 16px，让父子层级一眼可辨
function rowPadding(row) {
    const extra = row.type === 'dir' ? 0 : (row.depth > 0 ? 16 : 0)
    return (row.depth * 16 + extra) + 'px'
}

function collectIds(node, ids) {
    ids.push(node.id)
    ;(node.children || []).forEach((child) => collectIds(child, ids))
}

// 级联勾选：勾选/取消当前节点及全部后代，再自底向上刷新祖先的全选/半选状态
function toggle(node) {
    if (props.disabled) return
    const willCheck = !stateOf(node).checked
    const checked = new Set(props.checkedKeys || [])
    const half = new Set(props.halfCheckedKeys || [])
    const ids = []
    collectIds(node, ids)
    ids.forEach((id) => {
        if (willCheck) {
            checked.add(id)
            half.delete(id)
        } else {
            checked.delete(id)
            half.delete(id)
        }
    })

    let parentId = indexed.value.parents.get(node.id) || 0
    while (parentId) {
        const parent = indexed.value.map.get(parentId)
        if (!parent) break
        const children = parent.children || []
        const all = children.every((child) => checked.has(child.id))
        const some = children.some((child) => checked.has(child.id) || half.has(child.id))
        if (all) {
            checked.add(parentId)
            half.delete(parentId)
        } else if (some) {
            checked.delete(parentId)
            half.add(parentId)
        } else {
            checked.delete(parentId)
            half.delete(parentId)
        }
        parentId = indexed.value.parents.get(parentId) || 0
    }

    emit('check', [...checked], { halfCheckedKeys: [...half] })
}
</script>

<template>
    <div class="perm-panel">
        <template v-for="row in visibleRows" :key="row.key">
            <div v-if="row.type === 'dir'" class="perm-row perm-dir" :style="{ paddingLeft: rowPadding(row) }">
                <span v-if="(row.node.children || []).length" class="perm-expand" @click.stop="toggleExpand(row.node)">
                    <DownOutlined class="expand-icon" :class="{ 'is-collapsed': isCollapsed(row.node.id) }" />
                </span>
                <span v-else class="perm-expand" />
                <a-checkbox :checked="stateOf(row.node).checked" :indeterminate="stateOf(row.node).indeterminate"
                    :disabled="disabled" @change="toggle(row.node)" />
                <span class="perm-name">{{ row.node.menuName }}</span>
                <span v-if="row.node.remark" class="menu-remark-text" :title="row.node.remark">
                    功能说明：{{ row.node.remark }}
                </span>
            </div>

            <div v-else-if="row.type === 'menu'" class="perm-menu-block" :style="{ paddingLeft: rowPadding(row) }">
                <div class="perm-row">
                    <a-checkbox :checked="stateOf(row.node).checked" :indeterminate="stateOf(row.node).indeterminate"
                        :disabled="disabled" @change="toggle(row.node)" />
                    <a-tooltip v-if="showStatus && row.node.status === 0" :title="`菜单已停用：${pathOf(row.node)}`">
                        <span class="perm-name menu-disabled">{{ row.node.menuName }}</span>
                    </a-tooltip>
                    <span v-else class="perm-name">{{ row.node.menuName }}</span>
                    <template v-if="showIdentifyTags && row.node.menuType === 2 && row.node.identifyTags?.length">
                        <a-tag v-for="t in row.node.identifyTags" :key="t" class="ml-4" :color="IDENTIFY_TAG_MAP[t]?.color">
                            {{ IDENTIFY_TAG_MAP[t]?.label }}
                        </a-tag>
                    </template>
                    <span v-if="row.node.remark" class="menu-remark-text" :title="row.node.remark">
                        功能说明：{{ row.node.remark }}
                    </span>
                </div>

                <div v-if="row.buttons.length" class="perm-buttons">
                    <a-checkbox v-for="btn in row.buttons" :key="btn.id" :checked="stateOf(btn).checked"
                        :indeterminate="stateOf(btn).indeterminate" :disabled="disabled" @change="toggle(btn)">
                        <a-tooltip v-if="showStatus && btn.status === 0" :title="`菜单已停用：${pathOf(btn)}`">
                            <span class="menu-disabled">{{ btn.menuName }}</span>
                        </a-tooltip>
                        <span v-else>{{ btn.menuName }}</span>
                    </a-checkbox>
                </div>
            </div>

            <div v-else class="perm-row perm-button-single" :style="{ paddingLeft: rowPadding(row) }">
                <a-checkbox :checked="stateOf(row.node).checked" :disabled="disabled" @change="toggle(row.node)">
                    {{ row.node.menuName }}
                </a-checkbox>
            </div>
        </template>
    </div>
</template>

<style scoped>
.perm-panel {
    width: 100%;
}

.perm-row {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 28px;
}

.perm-name {
    line-height: 22px;
}

.perm-dir {
    font-weight: 500;
}

.perm-expand {
    width: 12px;
    height: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    cursor: pointer;
    color: #999;
}

.expand-icon {
    font-size: 10px;
    transition: transform 0.2s;
}

.expand-icon.is-collapsed {
    transform: rotate(-90deg);
}

.perm-menu-block {
    padding-top: 6px;
    padding-bottom: 6px;
    border-bottom: 1px solid #f0f0f0;
}

.perm-menu-block:last-child {
    border-bottom: none;
}

/* 按钮另起一行、横向换行；首行缩进两个字符 */
.perm-buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
    padding-left: 2em;
    margin-top: 4px;
}

.perm-buttons :deep(.ant-checkbox-wrapper) {
    margin-inline-start: 0;
    margin-inline-end: 0;
    font-size: 13px;
}

.menu-remark-text {
    max-width: 240px;
    margin-left: 4px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    line-height: 18px;
    color: #d48806;
    font-weight: 500;
    flex: 0 1 auto;
    min-width: 0;
}

.menu-disabled {
    color: #ff4d4f;
    cursor: pointer;
}
</style>
