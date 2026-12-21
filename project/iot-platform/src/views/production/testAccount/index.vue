<template>
    <hmContainer>
        <a-alert show-icon type="info" :closable="false" class="mb-12"
            title="所有生产工单需绑定产测分组，所有产测账号也要绑定产测分组。若存在代工合作伙伴，可为代工合作伙伴创建产测账号并指定产测分组，再将工单分配到指定产测分组，从而实现工单对账号的权限绑定。" />
        <a-card>
            <div class="layout-wrap">
                <!-- 左侧分组面板 -->
                <TestGroupPanel v-model="activeGroupId" @change="onGroupChange" />

                <!-- 右侧账号内容 -->
                <div class="account-panel">
                    <a-form :model="searchForm" layout="inline" class="mb-12" @submit.prevent>
                        <a-form-item>
                            <a-input
                                v-model:value="searchForm.account"
                                placeholder="请输入登录账号"
                                style="width: 220px"
                                allow-clear
                                @keyup.enter="handleSearch"
                            />
                        </a-form-item>
                        <a-form-item>
                            <a-button type="primary" @click="handleSearch">
                                <template #icon><SearchOutlined /></template>
                                查询
                            </a-button>
                            <a-button class="ml-12" @click="handleReset">
                                <template #icon><ReloadOutlined /></template>
                                重置
                            </a-button>
                        </a-form-item>
                    </a-form>
                    <div class="flex mb-12 items-center">
                        <a-button v-hasPermi="'production:prodTestAccount:add'" type="primary" @click="onAdd">
                            <template #icon><PlusOutlined /></template>
                            添加产测账号
                        </a-button>
                        <a-button v-hasPermi="'production:prodTestAccount:moveGroup'" :disabled="selectedRowKeys.length === 0" class="ml-8" @click="onMoveGroup">
                            <template #icon><SwapOutlined /></template>
                            移动分组
                        </a-button>
                    </div>
                    <a-table
                        :data-source="tableData"
                        :columns="columns"
                        :loading="loading"
                        :row-selection="rowSelection"
                        row-key="id"
                        bordered
                        :scroll="{ x: 900 }"
                        :pagination="tablePagination"
                        @change="handlePageChange"
                    >
                        <template #headerCell="{ column }">
                            <template v-if="column.key === 'accountStatus'">
                                <span>账号状态</span>
                                <a-tooltip title="开启后账号可正常登录产测工具">
                                    <InfoCircleOutlined style="vertical-align: middle; cursor: pointer; margin-left: 3px; color: #999" />
                                </a-tooltip>
                            </template>
                        </template>
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'accountStatus'">
                                <a-switch :checked="record.status === 1" @change="handleStatusChange(record)" />
                            </template>
                            <template v-else-if="column.key === 'remark'">
                                {{ record.remark || '-' }}
                            </template>
                            <template v-else-if="column.key === 'createdAt'">
                                {{ formatDate(record) }}
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-space>
                                    <a-button v-hasPermi="'production:prodTestAccount:resetPassword'" type="link" size="small" @click="onResetPwd(record)">
                                        <template #icon><KeyOutlined /></template>
                                        重置密码
                                    </a-button>
                                    <a-button v-hasPermi="'production:prodTestAccount:delete'" type="link" size="small" danger @click="onDelete(record)">
                                        <template #icon><DeleteOutlined /></template>
                                        删除
                                    </a-button>
                                </a-space>
                            </template>
                        </template>
                    </a-table>
                </div>
            </div>
        </a-card>

        <!-- 重置密码弹窗 -->
        <a-modal v-model:open="showResetPwdDialog" title="重置密码" :width="500" :mask="{ closable: false }" destroy-on-hidden>
            <a-form :label-col="{ span: 5 }">
                <a-form-item label="登录密码">
                    <a-input v-model:value="newPassword" type="password" placeholder="请输入新密码" autocomplete="off" />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="showResetPwdDialog = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="handleResetPwdSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </template>
        </a-modal>

        <!-- 添加/编辑账号 -->
        <AddAccountDialog v-model:open="showAddDialog" :editData="editData" :group="activeGroup" @success="getList" />

        <!-- 移动分组弹窗 -->
        <a-modal v-model:open="showMoveDialog" title="移动分组" :width="460" destroy-on-hidden>
            <a-form :label-col="{ flex: '90px' }">
                <template v-if="isPlatform">
                    <a-form-item label="所属企业">
                        <a-select
                            v-model:value="moveCompanyId"
                            placeholder="请选择企业（可输入企业名称或企业ID查询）"
                            show-search
                            style="width:300px"
                            @change="onMoveCompanyChange"
                            :option-filter-prop="['label', 'value']"
                            :options="moveCompanyOptions.map(item => ({ label: item.companyName, value: item.companyId }))"
                        />
                    </a-form-item>
                    <a-form-item label="目标分组">
                        <a-select
                            v-model:value="moveTargetGroupId"
                            placeholder="请选择目标分组"
                            :disabled="!moveCompanyId"
                            style="width:300px"
                            :options="moveGroupOptions.map(g => ({ label: g.name, value: g.id }))"
                        />
                    </a-form-item>
                </template>
                <a-form-item v-else label="目标分组">
                    <a-select v-model:value="moveTargetGroupId" placeholder="请选择目标分组" style="width:200px"
                        :options="groupList.map(g => ({ label: g.name, value: g.id }))" />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="showMoveDialog = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button class="ml-12" type="primary" :loading="moveLoading" @click="handleMoveGroupSave"><template #icon><CheckOutlined /></template>确定</a-button>
            </template>
        </a-modal>
    </hmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, InfoCircleOutlined, SwapOutlined, KeyOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import AddAccountDialog from './components/addAccountDialog.vue'
import TestGroupPanel from './components/testGroupPanel.vue'
import { deleteAccountAPI, getAccountListAPI, updateAccountAPI, batchMoveAccountAPI } from '@/api/production/account.js'
import { getGroupListAllAPI, getProduceTestGroupPlatformTreeAPI } from '@/api/production/group.js'
import { useAppStore } from '@/stores/app.js'
import { useRoute } from 'vue-router'

const { message, modal } = App.useApp()
const route = useRoute()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

// ── 分组 ──────────────────────────────────
const activeGroupId = ref(null)
const activeGroup = ref(null)

function onGroupChange(groupId, group) {
    activeGroupId.value = groupId
    activeGroup.value = group
    page.value = 1
    selectedRowKeys.value = []
    getList()
}

// ── 账号 ──────────────────────────────────
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])
const loading = ref(false)
const selectedRowKeys = ref([])
const searchForm = ref({ account: '' })

const rowSelection = computed(() => ({
    selectedRowKeys: selectedRowKeys.value,
    onChange: (keys) => {
        selectedRowKeys.value = keys
    },
}))

async function getList() {
    if (!activeGroupId.value) return
    try {
        loading.value = true
        const result = await getAccountListAPI({
            page: page.value,
            pageSize: pageSize.value,
            account: searchForm.value.account,
            testGroupId: activeGroupId.value,
        })
        if (result.code === 0) {
            tableData.value = result.data.list
            total.value = result.data.page.totalCount
        }
    } catch (e) {
        console.log(e)
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    page.value = 1
    getList()
}

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

function handleReset() {
    searchForm.value.account = ''
    page.value = 1
    getList()
}

const formatDate = (row) => row.createdAt ? dayjs.unix(row.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-'

const columns = [
    { key: 'account', title: '登录账号', dataIndex: 'account', width: 160 },
    { key: 'accountStatus', title: '账号状态', width: 120, align: 'center' },
    { key: 'remark', title: '备注信息', width: 160, align: 'center' },
    { key: 'createdAt', title: '创建时间', width: 170, align: 'center' },
    { key: 'action', title: '操作', width: 180, align: 'center' },
]

// ── 状态切换 ──
async function handleStatusChange(row) {
    const newStatus = row.status === 1 ? 2 : 1
    await updateAccount(row, { status: newStatus }, newStatus === 1 ? '启用成功' : '禁用成功')
}

async function updateAccount(row, partialData, successMessage) {
    try {
        const updateData = {
            id: row.id,
            account: row.account,
            testGroupID: activeGroupId.value, // 使用当前分组的 ID
            remark: row.remark || '',
            ...partialData
        }
        const result = await updateAccountAPI(updateData)
        if (result.code === 0) {
            message.success(successMessage)
            getList()
            return true
        }
        return false
    } catch (e) {
        console.log(e)
        return false
    }
}

// ── 添加/编辑账号 ──
const showAddDialog = ref(false)
const editData = ref()

function onAdd() {
    editData.value = null
    showAddDialog.value = true
}

// ── 删除账号 ──
function onDelete(row) {
    modal.confirm({
        title: '删除确认',
        content: `你正在删除【${row.account}】产测账号，删除后不可恢复，你还要继续吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            try {
                const result = await deleteAccountAPI(row.id)
                if (result.code == 0) {
                    message.success('删除成功')
                    getList()
                }
            } catch (e) {
                console.log(e)
            }
        },
    })
}

// ── 重置密码 ──
const showResetPwdDialog = ref(false)
const newPassword = ref('')
const currentRow = ref(null)

function onResetPwd(row) {
    currentRow.value = row
    newPassword.value = ''
    showResetPwdDialog.value = true
}

async function handleResetPwdSave() {
    if (!newPassword.value) {
        message.warning('请输入新密码')
        return
    }
    if (newPassword.value.length < 6) {
        message.warning('密码至少6位')
        return
    }
    const success = await updateAccount(
        currentRow.value,
        { password: newPassword.value, status: currentRow.value.status },
        '密码重置成功'
    )
    if (success) showResetPwdDialog.value = false
}

// ── 移动分组 ──
const showMoveDialog = ref(false)
const moveTargetGroupId = ref(null)
const moveLoading = ref(false)
const groupList = ref([])
const moveCompanyId = ref('')
const moveCompanyTree = ref([])
const moveCompanyOptions = computed(() =>
    moveCompanyTree.value.map(c => ({ companyId: c.companyId, companyName: c.companyName }))
)
const moveGroupOptions = computed(() => {
    if (!moveCompanyId.value) return []
    const c = moveCompanyTree.value.find(c => c.companyId === moveCompanyId.value)
    return c ? c.groups : []
})

async function onMoveGroup() {
    moveTargetGroupId.value = null
    moveCompanyId.value = ''
    try {
        if (isPlatform.value) {
            const res = await getProduceTestGroupPlatformTreeAPI()
            if (res.code === 0) {
                moveCompanyTree.value = res.data?.list || []
            }
        } else {
            const res = await getGroupListAllAPI()
            if (res.code === 0) {
                groupList.value = res.data || []
            }
        }
    } catch (e) {
        console.log(e)
    }
    showMoveDialog.value = true
}

function onMoveCompanyChange() {
    moveTargetGroupId.value = null
}

async function handleMoveGroupSave() {
    if (!moveTargetGroupId.value) {
        message.warning('请选择目标分组')
        return
    }
    moveLoading.value = true
    try {
        // 构建批量移动请求数据
        const moveData = {
            ids: selectedRowKeys.value,
            testGroupId: moveTargetGroupId.value
        }
        if (isPlatform.value) {
            moveData.companyId = moveCompanyId.value
        }

        // 调用批量移动接口
        const result = await batchMoveAccountAPI(moveData)
        if (result.code === 0) {
            message.success('移动成功')
            showMoveDialog.value = false
            getList()
        }
    } finally {
        moveLoading.value = false
    }
}
</script>

<style scoped>
.layout-wrap {
    display: flex;
    min-height: 500px;
}

.account-panel {
    flex: 1;
    min-width: 0;
}
</style>
