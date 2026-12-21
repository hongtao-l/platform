<script setup>
/**
 * 企业账号管理抽屉 —— 展示单个企业下的账号列表
 *
 * 权限口径（服务端强制执行，前端只做展示层收敛）：
 *   - 企业侧调用者：后端忽略请求里的 companyId，强制当前登录企业，且只返回 companyVisible=1 的账号；
 *   - 平台侧调用者：companyId 生效，全部账号可见。
 * 因此「企业可见」列与其开关属于平台侧独有概念，统一由 isPlatformAdmin 门控。
 */
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import {
    PlusOutlined,
    ReloadOutlined,
    DeleteOutlined,
    KeyOutlined,
    TeamOutlined,
    CloseOutlined,
    SearchOutlined,
} from '@antdv-next/icons'
import AccountFormModal from './AccountFormModal.vue'
import ChangeAccountRoleModal from './ChangeAccountRoleModal.vue'
import BatchChangeAccountRoleModal from './BatchChangeAccountRoleModal.vue'
import ResetAccountPasswordModal from './ResetAccountPasswordModal.vue'
import { isSameAccountType } from './batchRole.js'
import { listSubAccount, deleteSubAccount, updateSubAccount } from '@/api/system/insideAccount.js'
import {
    ACCOUNT_LEVEL_MAP,
    ACCOUNT_TYPE_MAP,
    ACCOUNT_TYPE_OPTIONS,
    COMPANY_VISIBLE_MAP,
    ROLE_TYPE_MAP,
} from '@/views/system/companyAdmin/constants.js'

const { message, modal } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
    companyId: { type: [String, Number], default: '' },
    companyName: { type: String, default: '' },
    /** 该企业的管理员（主账号）用户ID：透传给新增弹窗作为 parent_id（后端必填） */
    adminUserId: { type: Number, default: 0 },
    isPlatformAdmin: { type: Boolean, default: false },
})
const emit = defineEmits(['updated'])

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
/** 账号类型筛选：1-平台内置，2-企业内部，undefined=全部 */
const searchAccountType = ref(undefined)
/** 批量选择：仅当页选择，翻页/查询/刷新后清空 */
const selectedRowKeys = ref([])
/** 正在切换「企业可见」的行 id 集合，保证只有受影响的那一行显示 loading */
const switchingIds = ref(new Set())

// 子弹窗状态
const formShow = ref(false)
const roleShow = ref(false)
const roleRow = ref(null)
const batchRoleShow = ref(false)
const batchRoleAccounts = ref([])
const resetPwdShow = ref(false)
const resetPwdRow = ref(null)

/** 当前已选账号（当页选择，selectedRowKeys 与 tableData 同源） */
const selectedRows = computed(() => tableData.value.filter((row) => selectedRowKeys.value.includes(row.id)))

/** 首个勾选账号的账号类型：决定本次批量操作允许的选择范围 */
const selectedAccountType = computed(() => {
    const first = selectedRows.value[0]
    return first ? Number(first.accountType) : null
})

/**
 * 行多选：首个勾选账号确定账号类型，其他类型的复选框禁用。
 * 不使用跨页保留（preserveSelectedRowKeys），翻页/查询/刷新即清空选择。
 */
const rowSelection = computed(() => ({
    type: 'checkbox',
    selectedRowKeys: selectedRowKeys.value,
    getCheckboxProps: (record) => ({
        disabled: !isSameAccountType(selectedAccountType.value, record),
    }),
    onChange: (keys) => {
        selectedRowKeys.value = keys
    },
}))

const drawerTitle = computed(() => (props.companyName ? `账号管理 - ${props.companyName}` : '账号管理'))

const columns = computed(() => {
    const list = [
        { title: '账号', key: 'account', width: 180 },
        { title: '账号层级', key: 'accountLevel', width: 110, align: 'center' },
        { title: '账号类型', key: 'accountType', width: 110, align: 'center' },
    ]
    // 企业可见：仅平台侧可见/可操作
    if (props.isPlatformAdmin) {
        list.push({ title: '企业可见', key: 'companyVisible', width: 110, align: 'center' })
    }
    list.push({ title: '所属角色', key: 'roleNames', width: 200 })
    list.push({ title: '状态', key: 'status', width: 90, align: 'center' })
    list.push({ title: '操作', key: 'action', width: 300, align: 'center', fixed: 'right' })
    return list
})

const scrollX = computed(() => columns.value.reduce((sum, col) => sum + (col.width || 120), 0))

// a-table 内置分页（后端分页：dataSource 为当前页数据）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 打开时初始化：统一 watch(open)，不使用弹窗动画回调或 open 的 update 事件做初始化
watch(open, (val) => {
    if (val) handleOpen()
    else resetDrawer()
})

function handleOpen() {
    page.value = 1
    searchAccountType.value = undefined
    selectedRowKeys.value = []
    switchingIds.value = new Set()
    getList()
}

function resetDrawer() {
    tableData.value = []
    total.value = 0
    page.value = 1
    searchAccountType.value = undefined
    selectedRowKeys.value = []
    switchingIds.value = new Set()
}

async function getList() {
    if (!props.companyId) {
        tableData.value = []
        total.value = 0
        return
    }
    loading.value = true
    try {
        const res = await listSubAccount({
            companyId: props.companyId,
            accountType: searchAccountType.value || undefined,
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res?.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        } else {
            message.error(res?.msg || '获取账号列表失败')
        }
    } catch (err) {
        message.error(err?.msg || '获取账号列表失败')
    } finally {
        loading.value = false
    }
}

function handleTableChange(pager) {
    page.value = pager?.current || 1
    pageSize.value = pager?.pageSize || 10
    selectedRowKeys.value = []
    getList()
}

/** 账号类型筛选查询：回到第一页并清空选择 */
function handleSearch() {
    page.value = 1
    selectedRowKeys.value = []
    getList()
}

/** 重置筛选条件 */
function handleResetQuery() {
    searchAccountType.value = undefined
    page.value = 1
    selectedRowKeys.value = []
    getList()
}

/** 刷新列表：清空当页选择 */
function handleRefresh() {
    selectedRowKeys.value = []
    getList()
}

/**
 * 切换「企业可见」（平台侧独有）。
 * 失败时不做本地假翻转：重新拉取列表，让 UI 回到服务端权威状态。
 */
async function handleCompanyVisibleChange(checked, record) {
    const next = checked ? 1 : 0
    switchingIds.value.add(record.id)
    try {
        const res = await updateSubAccount({ id: record.id, companyVisible: next })
        if (res?.code === 0) {
            message.success(`企业可见已设为${COMPANY_VISIBLE_MAP[next]?.label || next}`)
            emit('updated')
        } else {
            message.error(res?.msg || '操作失败')
        }
    } catch (err) {
        message.error(err?.msg || '操作失败')
    } finally {
        switchingIds.value.delete(record.id)
        // 成功/失败都重拉，失败即等价于回滚（绝不保留服务端没有的状态）
        await getList()
    }
}

/** 删除禁用原因（空字符串 = 可删除），用于按钮 disabled 与 a-tooltip 提示 */
function deleteDisabledReason(record) {
    if (!record) return ''
    if (record.accountType === 1) return '平台内置账号不可删除'
    if (record.accountLevel === 2) return '企业主账号不可删除'
    return ''
}

function handleDelete(record) {
    if (deleteDisabledReason(record)) return
    modal.confirm({
        title: '删除账号',
        content: `确定要删除账号「${record.name || record.username}」吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        // 取消/遮罩/ESC 也会 resolve，必须用 onOk 回调执行确认后的操作
        onOk: async () => {
            try {
                const res = await deleteSubAccount(record.id)
                if (res?.code === 0) {
                    message.success('删除成功')
                    emit('updated')
                    // 删掉当前页最后一条时回退一页，避免停在空页
                    if (tableData.value.length === 1 && page.value > 1) page.value -= 1
                    await getList()
                } else {
                    message.error(res?.msg || '删除失败')
                }
            } catch (err) {
                message.error(err?.msg || '删除失败')
            }
        },
    })
}

function handleAdd() {
    formShow.value = true
}

function handleChangeRole(record) {
    roleRow.value = record
    roleShow.value = true
}

/** 打开批量修改角色弹窗：账号类型在勾选阶段已收敛，此处再做一次防御性校验 */
function handleBatchChangeRole() {
    if (!selectedRows.value.length) return
    const type = selectedAccountType.value
    if (selectedRows.value.some((row) => !isSameAccountType(type, row))) {
        message.warning('请选择相同账号类型的账号进行批量操作')
        return
    }
    batchRoleAccounts.value = selectedRows.value.slice()
    batchRoleShow.value = true
}

/** 批量修改角色成功：清空选择并刷新列表 */
function handleBatchRoleSuccess() {
    selectedRowKeys.value = []
    handleMutationSuccess()
}

function handleResetPassword(record) {
    resetPwdRow.value = record
    resetPwdShow.value = true
}

/** 任意子弹窗操作成功：清空选择，通知父级刷新，同时刷新抽屉自身列表 */
function handleMutationSuccess() {
    selectedRowKeys.value = []
    emit('updated')
    getList()
}
</script>

<template>
    <a-drawer v-model:open="open" :title="drawerTitle" :size="1100" destroy-on-hidden>
        <a-form :model="{ accountType: searchAccountType }" layout="inline" class="drawer-filter" @submit.prevent>
            <a-form-item name="accountType">
                <a-select v-model:value="searchAccountType" placeholder="请选择账号类型" allow-clear
                    :options="ACCOUNT_TYPE_OPTIONS" style="width: 160px" />
            </a-form-item>
            <a-form-item>
                <a-button type="primary" @click="handleSearch">
                    <template #icon><SearchOutlined /></template>查询
                </a-button>
                <a-button class="ml-8" @click="handleResetQuery">
                    <template #icon><ReloadOutlined /></template>重置
                </a-button>
            </a-form-item>
        </a-form>

        <div class="drawer-toolbar">
            <div class="toolbar-left">
                <a-button :disabled="!selectedRowKeys.length" @click="handleBatchChangeRole">
                    <template #icon><TeamOutlined /></template>批量修改角色
                </a-button>
                <span v-if="selectedRowKeys.length" class="selection-tip">
                    已选 {{ selectedRowKeys.length }} 个账号
                    <template v-if="selectedAccountType !== null">
                        （{{ ACCOUNT_TYPE_MAP[selectedAccountType]?.label || '未知类型' }}）
                    </template>
                    ，仅支持同账号类型
                </span>
            </div>
            <div class="toolbar-right">
                <a-button type="primary" :disabled="!companyId" @click="handleAdd">
                    <template #icon><PlusOutlined /></template>新增账号
                </a-button>
                <a-button @click="handleRefresh">
                    <template #icon><ReloadOutlined /></template>刷新
                </a-button>
            </div>
        </div>

        <a-table bordered :data-source="tableData" :columns="columns" :loading="loading" row-key="id"
            :row-selection="rowSelection" :pagination="tablePagination" :scroll="{ x: scrollX }"
            @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'account'">
                    <div>{{ record.name || '-' }}</div>
                    <div class="sub-text">{{ record.username }}</div>
                </template>
                <template v-else-if="column.key === 'accountLevel'">
                    <a-tag :color="ACCOUNT_LEVEL_MAP[record.accountLevel]?.color || 'default'">
                        {{ ACCOUNT_LEVEL_MAP[record.accountLevel]?.label || '未知层级' }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'accountType'">
                    <a-tag :color="ACCOUNT_TYPE_MAP[record.accountType]?.color || 'default'">
                        {{ ACCOUNT_TYPE_MAP[record.accountType]?.label || '未知类型' }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'companyVisible'">
                    <!--
                        ⚠️ :checked 必须是「数值」而非布尔：antdv-next 的 Switch 用 isValueEqual 比较
                        （见 node_modules/antdv-next/dist/_util/isEqual.js），其中 `typeof a !== typeof b`
                        → false。写成 :checked="record.companyVisible === 1"（布尔 true）与
                        :checked-value="1"（数值）永判不等，开关会**恒显示为关**。
                        故此处用 `=== 1 ? 1 : 0` 与 checked-value 保持同类型（数值）。
                    -->
                    <a-switch :checked="record.companyVisible === 1 ? 1 : 0" :checked-value="1" :un-checked-value="0"
                        :loading="switchingIds.has(record.id)" checked-children="可见" un-checked-children="隐藏"
                        @change="(checked) => handleCompanyVisibleChange(checked, record)" />
                </template>
                <template v-else-if="column.key === 'roleNames'">
                    <template v-if="record.roleNames?.length">
                        <a-space :size="4" wrap>
                            <a-tag v-for="(roleName, i) in record.roleNames" :key="i"
                                :color="ROLE_TYPE_MAP[record.roleTypes?.[i]]?.color || 'blue'">{{ roleName }}</a-tag>
                        </a-space>
                    </template>
                    <span v-else>-</span>
                </template>
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="record.status === 1 ? 'green' : 'default'">{{ record.status === 1 ? '启用' : '禁用' }}</a-tag>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button type="link" size="small" class="p-0" @click="handleChangeRole(record)">
                            <template #icon><TeamOutlined /></template>修改角色
                        </a-button>
                        <a-button type="link" size="small" class="p-0" @click="handleResetPassword(record)">
                            <template #icon><KeyOutlined /></template>重置密码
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

        <AccountFormModal v-model:open="formShow" :company-id="companyId" :company-name="companyName"
            :admin-user-id="adminUserId" :is-platform-admin="isPlatformAdmin" @success="handleMutationSuccess" />
        <ChangeAccountRoleModal v-model:open="roleShow" :account="roleRow" :company-id="companyId"
            :company-name="companyName" :is-platform-admin="isPlatformAdmin" @success="handleMutationSuccess" />
        <BatchChangeAccountRoleModal v-model:open="batchRoleShow" :accounts="batchRoleAccounts"
            :company-id="companyId" :company-name="companyName" @success="handleBatchRoleSuccess" />
        <ResetAccountPasswordModal v-model:open="resetPwdShow" :account="resetPwdRow" @success="handleMutationSuccess" />

        <template #footer>
            <div class="drawer-footer">
                <a-button @click="open = false"><template #icon><CloseOutlined /></template>关闭</a-button>
            </div>
        </template>
    </a-drawer>
</template>

<style scoped>
.drawer-filter {
    margin-bottom: 12px;
}

.drawer-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
}

.toolbar-left,
.toolbar-right {
    display: flex;
    align-items: center;
    gap: 8px;
}

.selection-tip {
    font-size: 12px;
    color: #909399;
}

.drawer-footer {
    display: flex;
    justify-content: flex-end;
}

.sub-text {
    font-size: 12px;
    color: #909399;
    margin-top: 2px;
}

.action-wrap {
    display: inline-block;
}
</style>
