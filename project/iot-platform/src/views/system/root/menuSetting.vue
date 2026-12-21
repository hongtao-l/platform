<script setup>
import { ref, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, FolderAddOutlined, SyncOutlined } from '@antdv-next/icons'
import { getMenus, deleteMenu, updateMenu, createMenu, syncRoleMenus } from '@/api/system/menu.js'
import { IDENTIFY_TAG_MAP } from '@/utils/identifyTag.js'
import addMenuDialog from './addMenu.vue'

const { message, modal } = App.useApp()

const tableData = ref([])
const loading = ref(false)

// 同步角色菜单
const syncLoading = ref(false)
const showSyncModal = ref(false)

const handleSyncRoleMenus = async () => {
    showSyncModal.value = true
}

const handleSyncConfirm = async () => {
    syncLoading.value = true
    try {
        const response = await syncRoleMenus()
        if (response && response.code === 0) {
            message.success('角色菜单同步成功')
            showSyncModal.value = false
        } else {
            message.error(response?.message || '角色菜单同步失败')
        }
    } catch (error) {
        console.error('同步角色菜单失败:', error)
        message.error('角色菜单同步失败')
    } finally {
        syncLoading.value = false
    }
}

// 使用 DFS 深度遍历获取所有菜单项
function getMenuItems(data = []) {
    const result = []

    function dfs(items) {
        if (!Array.isArray(items)) return

        for (const item of items) {
            // 将当前项加入结果（不包含 children）
            const { children, ...rest } = item
            result.push(rest)

            // 如果有子菜单，递归遍历
            if (children && children.length > 0) {
                dfs(children)
            }
        }
    }

    dfs(data)
    return result
}

// 加载菜单列表
const loadMenuList = async () => {
    try {
        loading.value = true
        const response = await getMenus()

        if (response && response.code === 0 && response.data) {
            // 直接使用API返回的数据
            tableData.value = response.data
        } else {
            message.error('获取菜单列表失败')
        }
    } catch (error) {
        console.error('加载菜单列表失败:', error)
        message.error('加载菜单列表失败')
    } finally {
        loading.value = false
    }
}

// 页面挂载时加载菜单列表
onMounted(() => {
    loadMenuList()
})

// 菜单编辑 dialog
const showMenuDialog = ref(false)
const editMenuId = ref(null)
const editParentId = ref(0)

const handleAddMenu = () => {
    editMenuId.value = null
    editParentId.value = 0
    showMenuDialog.value = true
}

const handleEdit = (row) => {
    editMenuId.value = row.id
    editParentId.value = row.parentId || 0
    showMenuDialog.value = true
}

const handleSubMenu = (row) => {
    editMenuId.value = null
    editParentId.value = row.id
    showMenuDialog.value = true
}

function handleDelete(row) {
    modal.confirm({
        title: '删除菜单',
        content: `确定删除菜单 "${row.menuName}" 吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const response = await deleteMenu(row.id)
            if (response && response.code === 0) {
                message.success('菜单删除成功')
                loadMenuList()
            } else {
                message.error(response?.message || '菜单删除失败')
            }
        },
    })
}

function getMenuLabel(e) {
    const kv = {
        1: '目录',
        2: '菜单',
        3: '操作项'
    }
    return `${e.menuName} ${e.perms} [${kv[e.menuType] || '-'}]`
}

async function getDrop(draggingNode, dropNode, type) {
    if (!draggingNode || !dropNode) return
    console.log('拖拽信息:', draggingNode, dropNode, type)
    if (dropNode.data.menuName === '主菜单' && type !== 'inner') {
        return
    }
    const parentId = type !== 'inner' ? dropNode.data.parentId : dropNode.data.id;
    await updateMenu({
        ...draggingNode.data,
        parentId: parentId
    })
}

const columns = [
    { title: '菜单名称', key: 'menuName', width: 220 },
    { title: '类型', key: 'menuType', width: 120 },
    { title: '菜单Key', key: 'perms', width: 180 },
    { title: '辨识标签', key: 'identifyTags', width: 120, align: 'center' },
    { title: '对用户展示', key: 'isVisible', width: 100, align: 'center' },
    { title: '状态', key: 'status', width: 100, align: 'center' },
    { title: '显示排序', key: 'orderNum', dataIndex: 'orderNum', width: 120, align: 'center' },
    { title: '菜单说明', key: 'remark', dataIndex: 'remark', width: 120, align: 'center' },
    { title: '操作', key: 'action', width: 220, align: 'center', fixed: 'right' },
]
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <div class="header-actions mb-16">
                <a-button type="primary" @click="handleAddMenu"><template #icon><PlusOutlined /></template>新增菜单</a-button>
                <a-button color="gold" variant="solid" @click="handleSyncRoleMenus"><template #icon><SyncOutlined /></template>同步角色菜单</a-button>
                <!-- <a-button type="primary" @click="handleAddOperation">新增操作项</a-button> -->
            </div>

            <a-table :data-source="tableData" :columns="columns" :loading="loading" row-key="id" bordered
                :children-column-name="'children'" :scroll="{ x: 1260 }"
                :expandable="{ defaultExpandAllRows: true }"
                :pagination="false">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'menuName'">
                        <div class="inline-flex items-center">
                            <i :class="record.icon" class="w-16 h-16 mr-4"></i>
                            {{ record.menuName }}
                        </div>
                    </template>
                    <template v-else-if="column.key === 'menuType'">
                        <a-tag color="blue">
                            {{ ({ 1: '目录', 2: '菜单', 3: '按钮/操作' })[record.menuType] || '-' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'perms'">
                        {{ record.perms || '-' }}
                    </template>
                    <template v-else-if="column.key === 'identifyTags'">
                        <template v-if="record.menuType === 2 && record.identifyTags?.length">
                            <a-tag v-for="t in record.identifyTags" :key="t" class="mr-4"
                                :color="IDENTIFY_TAG_MAP[t]?.color">
                                {{ IDENTIFY_TAG_MAP[t]?.label || t }}
                            </a-tag>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'isVisible'">
                        <a-tag color="success" v-if="record.isVisible === 0">展示</a-tag>
                        <a-tag color="error" v-else>隐藏</a-tag>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="record.status === 1 ? 'success' : 'error'">
                            {{ record.status === 1 ? '启用' : '停用' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button type="link" size="small" class="p-0" @click="handleSubMenu(record)"><template #icon><FolderAddOutlined /></template>添加子类</a-button>
                            <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 菜单新增/编辑 dialog -->
        <addMenuDialog v-model="showMenuDialog" :menu-id="editMenuId" :parent-id="editParentId"
            @success="loadMenuList" />

        <!-- 同步角色菜单确认弹窗 -->
        <a-modal v-model:open="showSyncModal" title="同步角色菜单" :mask-closable="false" :confirm-loading="syncLoading"
            :ok-button-props="{ color: 'gold', variant: 'solid' }"
            cancel-text="取消" ok-text="确定同步" @ok="handleSyncConfirm">
            <p class="sync-tip">此功能通常使用在菜单结构调整后，对角色已配置的菜单权限丢失展示的补齐，若菜单未配置尽可能不要使用此功能</p>
        </a-modal>
    </hmContainer>
</template>

<style scoped>
.menu-setting-container {
    padding: 20px;
    background: #fff;
}

.header-actions {
    display: flex;
    gap: 10px;
}

.sync-tip {
    color: #d48806;
    background: #fffbe6;
    border: 1px solid #ffe58f;
    border-radius: 6px;
    padding: 10px 12px;
    line-height: 1.6;
}
</style>
