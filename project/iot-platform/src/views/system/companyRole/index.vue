<script setup>
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { EditOutlined, DeleteOutlined, PlusOutlined, SettingOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import RoleDialog from './create.vue'
import { deleteRole, getCompanyRoleList } from '@/api/system/role.js'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()

const router = useRouter()
const appStore = useAppStore()
const dialogShow = ref(false)
const editId = ref(null)

const activeTab = ref('1')
const tabItems = [
  { key: '1', label: '一级企业' },
  { key: '2', label: '二级企业' },
  { key: '3', label: '三级企业' },
]
const tableData = ref([])
const loading = ref(false)

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const tabLabelMap = { 1: '一级', 2: '二级', 3: '三级' }
const createBtnText = computed(() => `${tabLabelMap[activeTab.value]}企业角色`)

function handleTabChange() {
    page.value = 1
    loadRoleList()
}

function handleCreateRole() {
    editId.value = null
    dialogShow.value = true
}

function handleEdit(row) {
    editId.value = row.id
    dialogShow.value = true
}

/** 查看关联企业：跳转企业账号管理，并携带角色参数自动选中该角色 */
function handleViewCompanies(row) {
    router.push({
        path: '/companyAdmin',
        query: {
            roleId: row.id,
            roleName: row.roleName || '',
        },
    })
}

function handleDelete(row) {
    modal.confirm({
        title: '删除角色',
        content: '确定要删除该角色吗？',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            try {
                const res = await deleteRole(row.id)
                if (res.code === 0) {
                    message.success('删除成功')
                }
                loadRoleList()
            } catch {
                message.error('删除失败')
            }
        },
    })
}

async function loadRoleList() {
    try {
        loading.value = true
        const res = await getCompanyRoleList({
            page: page.value,
            pageSize: pageSize.value,
            applicableCompanyLevel: Number(activeTab.value),
        })
        if (res.data?.list) {
            tableData.value = res.data.list
            total.value = res.data.page?.totalCount || 0
        }
    } catch (error) {
        console.error('加载角色列表失败:', error)
    } finally {
        loading.value = false
    }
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
    loadRoleList()
}

const columns = [
    { title: '角色名称', key: 'roleName', dataIndex: 'roleName', width: 150 },
    { title: '包含菜单数', key: 'menuCount', width: 120, align: 'center' },
    { title: '备注', key: 'remark', dataIndex: 'remark', width: 250 },
    { title: '关联企业', key: 'companyCount', width: 100, align: 'center' },
    { title: '操作', key: 'action', width: 150, align: 'center', fixed: 'right' },
]

onMounted(() => {
    loadRoleList()
})
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <!-- Tabs -->
            <a-tabs v-model:active-key="activeTab" :items="tabItems" @change="handleTabChange" />

            <!-- 创建按钮 -->
            <div class="mb-16" style="display: flex; justify-content: flex-end;">
                <a-button type="primary" @click="handleCreateRole"><template #icon><PlusOutlined /></template>{{ createBtnText }}</a-button>
            </div>

            <!-- 表格 -->
            <a-table bordered :data-source="tableData" :columns="columns" :loading="loading" :pagination="tablePagination"
                row-key="id" :scroll="{ x: 770 }" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'menuCount'">
                        <a-tag color="blue">{{ record.menuCount || 0 }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'remark'">
                        <span>{{ record.remark || '-' }}</span>
                    </template>
                    <template v-else-if="column.key === 'companyCount'">
                        <a-button type="link" size="small" class="p-0" @click="handleViewCompanies(record)"><template #icon><SettingOutlined /></template>{{ record.companyCount || 0 }}</a-button>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button v-hasPermi="'companyRole:list:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-button v-hasPermi="'companyRole:list:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <RoleDialog v-model:show="dialogShow" :edit-id="editId" :applicable-company-level="Number(activeTab)"
            @success="loadRoleList" />
    </hmContainer>
</template>

<style scoped>
.page-title {
    font-size: 18px;
    font-weight: 500;
    color: #303133;
    margin-bottom: 20px;
}
</style>
