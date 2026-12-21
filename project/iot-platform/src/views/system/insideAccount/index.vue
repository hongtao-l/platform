<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined, KeyOutlined, TagOutlined, InboxOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import AccountDialog from './create.vue'
import ResetPasswordDialog from './resetPassword.vue'
import EditRoleDialog from './editRole.vue'
import { listSubAccount, deleteSubAccount, updateSubAccount } from '@/api/system/insideAccount.js'
import { getRoles } from '@/api/system/role.js'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()

const app = useAppStore()

const searchForm = reactive({
    name: '',
    username: '',
    phone: '',
    roleId: undefined,
})

const roleOptions = ref([])
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
/** 正在切换「状态」的行 id 集合，保证只有受影响的那一行显示 loading，并防止重复提交 */
const switchingIds = ref(new Set())

// 弹窗状态
const dialogShow = ref(false)
const editId = ref(null)
const resetPwdShow = ref(false)
const resetPwdUserId = ref(null)

// 修改角色弹窗状态
const editRoleShow = ref(false)
const editRoleRow = ref(null)

// 获取角色列表
const getRoleOptions = async () => {
    try {
        const res = await getRoles({
            applicableCompanyLevel: app.companyInfo?.level || 0,
        })
        if (res.code === 0) {
            roleOptions.value = res.data
        }
    } catch (error) {
        console.error('获取角色列表失败:', error)
    }
}

// 获取列表数据
const getList = async () => {
    try {
        const res = await listSubAccount({
            name: searchForm.name || undefined,
            username: searchForm.username || undefined,
            phone: searchForm.phone || undefined,
            roleId: searchForm.roleId,
            page: page.value,
            pageSize: pageSize.value,
            companyId: app.companyId
        })
        if (res.code === 0) {
            tableData.value = res.data.list || []
            total.value = res.data.page?.totalCount || 0
        }
    } catch (error) {
        console.error('获取列表失败:', error)
        message.error('获取列表失败')
    }
}

onMounted(() => {
    getRoleOptions()
    getList()
})

const handleSearch = () => {
    page.value = 1
    getList()
}

const handleReset = () => {
    searchForm.name = ''
    searchForm.username = ''
    searchForm.phone = ''
    searchForm.roleId = undefined
    page.value = 1
    getList()
}

const handleAddAccount = () => {
    editId.value = null
    dialogShow.value = true
}

const handleEdit = (row) => {
    editId.value = row.id
    dialogShow.value = true
}

const handleDelete = (row) => {
    // 双保险：按钮已 disabled，入口再拦一次，确保不会发出服务端必然拒绝的删除请求
    if (deleteDisabledReason(row)) return
    modal.confirm({
        title: '删除账号',
        content: '确定要删除该账号吗？',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            try {
                const res = await deleteSubAccount(row.id)
                if (res.code === 0) {
                    message.success('删除成功')
                    getList()
                }
            } catch (error) {
                console.error('删除失败:', error)
                message.error('删除失败')
            }
        },
    })
}

/**
 * 切换账号状态。
 * 失败时不做本地假翻转：重新拉取列表，让 UI 回到服务端权威状态。
 */
const handleStatusChange = async (checked, row) => {
    const newStatus = checked ? 1 : 0
    switchingIds.value.add(row.id)
    try {
        const res = await updateSubAccount({
            id: row.id,
            status: newStatus,
        })
        if (res?.code === 0) {
            message.success(`状态已${newStatus === 1 ? '启用' : '禁用'}`)
        } else {
            message.error(res?.msg || '操作失败')
        }
    } catch (err) {
        message.error(err?.msg || '操作失败')
    } finally {
        switchingIds.value.delete(row.id)
        // 成功/失败都重拉，失败即等价于回滚（绝不保留服务端没有的状态）
        await getList()
    }
}

const handleResetPassword = (row) => {
    resetPwdUserId.value = row.id
    resetPwdShow.value = true
}

/** 删除禁用原因（空字符串 = 可删除），用于按钮 disabled 与 a-tooltip 提示 */
const deleteDisabledReason = (row) => {
    if (!row) return ''
    if (row.accountType === 1) return '平台内置账号不可删除'
    return ''
}

/** 修改角色禁用原因（空字符串 = 可修改）：企业侧不得变更平台内置账号的角色 */
const roleDisabledReason = (row) => {
    if (!row) return ''
    if (row.accountType === 1) return '平台内置账号不可修改角色'
    return ''
}

// 修改角色
const handleEditRole = (row) => {
    // 双保险：入口已置灰，这里再拦一次
    if (roleDisabledReason(row)) return
    editRoleRow.value = row
    editRoleShow.value = true
}

// a-table 内置分页
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '登录账号', key: 'username', dataIndex: 'username', width: 130 },
    { title: '姓名', key: 'name', dataIndex: 'name', width: 100 },
    { title: '手机号', key: 'phone', dataIndex: 'phone', width: 130 },
    { title: '邮箱', key: 'email', dataIndex: 'email', width: 180 },
    { title: '角色', key: 'role', width: 180 },
    { title: '状态', key: 'status', width: 100, align: 'center' },
    { title: '操作', key: 'action', width: 160, align: 'center', fixed: 'right' },
]

const roleSelectOptions = computed(() => roleOptions.value.map(r => ({ value: r.id, label: r.roleName })))
</script>

<template>
    <hm-container>
        <a-card variant="borderless">
            <!-- 创建按钮 右对齐 -->
            <div class="mb-16" style="display: flex; justify-content: flex-end;">
                <a-button v-hasPermi="'insideAccount:list:add'" type="primary" @click="handleAddAccount"><template #icon><PlusOutlined /></template>创建账号</a-button>
            </div>

            <!-- 搜索区域 -->
            <a-form :model="searchForm" layout="inline" class="mb-16" @submit.prevent>
                <a-form-item>
                    <a-input v-model:value="searchForm.username" placeholder="输入登录账号" allow-clear style="width: 180px" @keyup.enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="searchForm.name" placeholder="输入用户名" allow-clear style="width: 180px" @keyup.enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="searchForm.phone" placeholder="输入手机号" allow-clear style="width: 180px" @keyup.enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchForm.roleId" placeholder="选择角色" allow-clear style="width: 180px"
                        :options="roleSelectOptions" @change="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-space size="small">
                        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
                        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
                    </a-space>
                </a-form-item>
            </a-form>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :pagination="tablePagination"
                row-key="id" bordered :scroll="{ x: 1080 }" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        <span>{{ (page - 1) * pageSize + index + 1 }}</span>
                    </template>
                    <template v-else-if="column.key === 'role'">
                        <!-- 平台内置账号：角色由平台侧维护，企业侧不提供修改入口 -->
                        <a-tooltip :title="roleDisabledReason(record) || undefined">
                            <div class="role-cell" :class="{ 'role-cell-disabled': !!roleDisabledReason(record) }"
                                @click="handleEditRole(record)">
                                <template v-if="record.roleNames?.length">
                                    <a-tag v-for="(roleName, i) in record.roleNames" :key="i" class="mr-4 mb-4" color="blue">{{ roleName }}</a-tag>
                                </template>
                                <span v-else class="role-empty">-</span>
                                <TagOutlined v-if="!roleDisabledReason(record)" class="role-edit-icon" />
                            </div>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-switch :checked="record.status === 1 ? 1 : 0" :checked-value="1" :un-checked-value="0"
                            :loading="switchingIds.has(record.id)" checked-children="启用" un-checked-children="禁用"
                            @change="(checked) => handleStatusChange(checked, record)" />
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button v-hasPermi="'insideAccount:list:resetPassword'" type="link" size="small" class="p-0" @click="handleResetPassword(record)"><template #icon><KeyOutlined /></template>修改密码</a-button>
                            <a-tooltip :title="deleteDisabledReason(record) || undefined">
                                <span class="action-wrap">
                                    <a-button v-hasPermi="'insideAccount:list:delete'" type="link" size="small" class="p-0" danger
                                        :disabled="!!deleteDisabledReason(record)" @click="handleDelete(record)">
                                        <template #icon><DeleteOutlined /></template>删除
                                    </a-button>
                                </span>
                            </a-tooltip>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 新增/编辑弹窗 -->
        <AccountDialog v-model:show="dialogShow" :edit-id="editId" @success="getList" />
        <ResetPasswordDialog v-model:show="resetPwdShow" :user-id="resetPwdUserId" />

        <!-- 修改角色弹窗 -->
        <EditRoleDialog v-model:show="editRoleShow" :account-id="editRoleRow?.id"
            :account-type="editRoleRow?.accountType"
            :current-role-ids="editRoleRow?.roleIds || []" @success="getList" />
    </hm-container>
</template>

<style scoped>
.page-title {
    font-size: 18px;
    font-weight: 500;
    color: #303133;
    margin-bottom: 20px;
}

.role-cell {
    display: flex;
    align-items: center;
    cursor: pointer;
    min-height: 32px;
}

.role-cell-disabled {
    cursor: not-allowed;
    opacity: 0.65;
}

.role-edit-icon {
    margin-left: 4px;
    color: #409eff;
    font-size: 14px;
    flex-shrink: 0;
}

.role-empty {
    color: #c0c4cc;
}

.action-wrap {
    display: inline-block;
}
</style>
