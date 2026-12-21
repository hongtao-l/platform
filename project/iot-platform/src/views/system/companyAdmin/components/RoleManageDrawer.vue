<script setup>
/**
 * 企业内角色管理抽屉 —— 展示单个企业下的企业内角色（roleType=2）列表
 *
 * 数据源唯一口径：GET /role/GetRoleList（getRoleListByCompany，裸数组、不分页），
 * 因此本表格不接内置分页（:pagination="false"），序号列如需要由 index + 1 渲染。
 *
 * 菜单上限（fail-closed）：企业内角色的菜单只能是「该企业管理员当前菜单」的子集，
 * 后端 ValidateCustomRoleMenuScope 在管理员菜单为空集时**直接拒绝**保存，
 * 故这里同样在空集时禁用「新增角色」并给出说明，避免「能勾选、保存必被拒」的割裂体验。
 */
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined, SettingOutlined, DeleteOutlined, CloseOutlined } from '@antdv-next/icons'
import RoleFormModal from './RoleFormModal.vue'
import { getRoleListByCompany, deleteRole } from '@/api/system/role.js'
import { getCompanyAdminMenuIds } from '@/api/system/companyAdmin.js'
import { COMPANY_LEVEL_MAP, ROLE_TYPE_MAP } from '@/views/system/companyAdmin/constants.js'

const { message, modal } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
    companyId: { type: [String, Number], default: '' },
    companyName: { type: String, default: '' },
})
const emit = defineEmits(['updated'])

const loading = ref(false)
const tableData = ref([])
/** 该企业管理员菜单ID集合 = 企业内角色的菜单上限；空数组表示该企业尚未配置（后端 fail-closed） */
const allowedMenuIds = ref([])

// 角色表单弹窗（新增 / 编辑企业内角色）
const formShow = ref(false)
const formEditId = ref(null)

const drawerTitle = computed(() => (props.companyName ? `角色管理 - ${props.companyName}` : '角色管理'))
/** 管理员菜单为空：整条新增链路都不可用（与后端 fail-closed 同向） */
const scopeEmpty = computed(() => allowedMenuIds.value.length === 0)

const columns = [
    { title: '角色名称', key: 'roleName', dataIndex: 'roleName', width: 160 },
    { title: '角色类型', key: 'roleType', width: 120, align: 'center' },
    { title: '适用企业等级', key: 'applicableCompanyLevel', width: 120, align: 'center' },
    { title: '绑定账号', key: 'userCount', dataIndex: 'userCount', width: 100, align: 'center' },
    { title: '菜单数', key: 'menuCount', width: 90, align: 'center' },
    { title: '备注', key: 'remark', dataIndex: 'remark', width: 200 },
    { title: '操作', key: 'action', width: 180, align: 'center', fixed: 'right' },
]

const scrollX = columns.reduce((sum, col) => sum + (col.width || 120), 0)

// 打开时初始化：统一 watch(open)，不使用弹窗动画回调或 open 的 update 事件做初始化
watch(open, (val) => {
    if (val) handleOpen()
    else resetDrawer()
})

async function handleOpen() {
    if (!props.companyId) {
        tableData.value = []
        allowedMenuIds.value = []
        return
    }
    // 角色列表（裸数组）与菜单上限集合并发加载，同一个 try/catch/finally 收口
    loading.value = true
    try {
        const [roleRes, menuRes] = await Promise.all([
            getRoleListByCompany(props.companyId),
            getCompanyAdminMenuIds(props.companyId),
        ])
        applyRoleList(roleRes)
        allowedMenuIds.value = (menuRes?.code === 0 && Array.isArray(menuRes.data?.menuIds))
            ? menuRes.data.menuIds
            : []
    } catch (err) {
        message.error(err?.msg || '获取企业内角色失败')
    } finally {
        loading.value = false
    }
}

/** 重新拉取角色列表（增删改后调用）；菜单上限不随角色变化，无需重复请求 */
async function getList() {
    if (!props.companyId) {
        tableData.value = []
        return
    }
    loading.value = true
    try {
        applyRoleList(await getRoleListByCompany(props.companyId))
    } catch (err) {
        message.error(err?.msg || '获取企业内角色失败')
    } finally {
        loading.value = false
    }
}

/** 列表恒为数组（空列表交给 a-table 自带空状态），避免 dataSource 为 null */
function applyRoleList(res) {
    if (Array.isArray(res?.data)) {
        tableData.value = res.data
        return
    }
    if (Array.isArray(res)) {
        tableData.value = res
        return
    }
    tableData.value = []
    message.error(res?.msg || '获取企业内角色失败')
}

/** 删除禁用原因（空字符串 = 可删除），用于按钮 disabled 与 a-tooltip 提示 */
function deleteDisabledReason(record) {
    if (!record) return ''
    if ((record.userCount ?? 0) > 0) return '该角色下存在关联账号，无法删除'
    return ''
}

function handleCreate() {
    if (scopeEmpty.value) return
    formEditId.value = null
    formShow.value = true
}

function handleConfigMenu(record) {
    formEditId.value = record.id
    formShow.value = true
}

function handleDelete(record) {
    if (deleteDisabledReason(record)) return
    modal.confirm({
        title: '删除角色',
        content: `确定要删除角色「${record.roleName}」吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        // 取消/遮罩/ESC 也会 resolve，必须用 onOk 回调执行确认后的操作
        onOk: async () => {
            try {
                const res = await deleteRole(record.id)
                if (res?.code === 0) {
                    message.success('删除成功')
                    await getList()
                    emit('updated')
                } else {
                    // 关联账号等拒绝原因由后端返回，需透出
                    message.error(res?.msg || '删除失败')
                }
            } catch (err) {
                message.error(err?.msg || '删除失败')
            }
        },
    })
}

/** 角色表单操作成功（新增/编辑）：刷新抽屉自身列表，并通知父级刷新统计 */
async function handleFormSuccess() {
    await getList()
    emit('updated')
}

function resetDrawer() {
    tableData.value = []
    allowedMenuIds.value = []
    formShow.value = false
    formEditId.value = null
}
</script>

<template>
    <a-drawer v-model:open="open" :title="drawerTitle" :size="1100" destroy-on-hidden>
        <a-alert v-if="scopeEmpty" type="warning" show-icon class="mb-16"
            title="该企业尚未配置管理员菜单，无法新增企业内角色，请先为企业管理员分配角色" />

        <div class="drawer-toolbar">
            <a-button type="primary" :disabled="scopeEmpty" @click="handleCreate">
                <template #icon><PlusOutlined /></template>新增角色
            </a-button>
            <a-button @click="getList">
                <template #icon><ReloadOutlined /></template>刷新
            </a-button>
        </div>

        <a-table bordered :data-source="tableData" :columns="columns" :loading="loading" row-key="id"
            :pagination="false" :scroll="{ x: scrollX }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'roleType'">
                    <a-tag :color="ROLE_TYPE_MAP[record.roleType]?.color || 'default'">
                        {{ ROLE_TYPE_MAP[record.roleType]?.label || '未知类型' }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'applicableCompanyLevel'">
                    <a-tag :color="COMPANY_LEVEL_MAP[record.applicableCompanyLevel]?.color || 'default'">
                        {{ COMPANY_LEVEL_MAP[record.applicableCompanyLevel]?.label || '未知等级' }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'userCount'">
                    <span>{{ record.userCount ?? 0 }}</span>
                </template>
                <template v-else-if="column.key === 'menuCount'">
                    <a-tag color="blue">{{ record.menuIds?.length ?? 0 }}</a-tag>
                </template>
                <template v-else-if="column.key === 'remark'">
                    <span>{{ record.remark || '-' }}</span>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button type="link" size="small" class="p-0" @click="handleConfigMenu(record)">
                            <template #icon><SettingOutlined /></template>配置菜单
                        </a-button>
                        <a-tooltip :title="deleteDisabledReason(record) || undefined">
                            <span class="action-wrap">
                                <a-button type="link" size="small" class="p-0" danger
                                    :disabled="!!deleteDisabledReason(record)" @click="handleDelete(record)">
                                    <template #icon><DeleteOutlined /></template>删除
                                </a-button>
                            </span>
                        </a-tooltip>
                    </a-space>
                </template>
            </template>
        </a-table>

        <RoleFormModal v-model:open="formShow" :company-id="companyId" :company-name="companyName"
            :edit-id="formEditId" :allowed-menu-ids="allowedMenuIds" @success="handleFormSuccess" />

        <template #footer>
            <div class="drawer-footer">
                <a-button @click="open = false"><template #icon><CloseOutlined /></template>关闭</a-button>
            </div>
        </template>
    </a-drawer>
</template>

<style scoped>
.drawer-toolbar {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
}

.drawer-footer {
    display: flex;
    justify-content: flex-end;
}

.action-wrap {
    display: inline-block;
}
</style>
