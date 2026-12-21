<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { EditOutlined, DeleteOutlined, PlusOutlined } from '@antdv-next/icons'
import RoleDialog from './create.vue'
import { deleteRole, getRoleList } from '@/api/system/role.js'
import { useAppStore } from '@/stores/app.js'
import { formatDateTime } from '@/utils'

const { message, modal } = App.useApp()

const dialogShow = ref(false)
const editId = ref(null)

const tableData = ref([])
const loading = ref(false)

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const handleCreateRole = () => {
    editId.value = null
    dialogShow.value = true
}

const handleEdit = (row) => {
    editId.value = row.id
    dialogShow.value = true
}

const handleDelete = (row) => {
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

const appStore = useAppStore()
const loadRoleList = async () => {
    try {
        loading.value = true
        const res = await getRoleList({
            page: page.value,
            pageSize: pageSize.value,
            companyId: appStore.companyId
        })

        if (res.data && res.data.list) {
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
    { title: '序号', key: 'index', width: 80, align: 'center' },
    { title: '角色名称', key: 'roleName', dataIndex: 'roleName', width: 150 },
    { title: '关联账号', key: 'userCount', dataIndex: 'userCount', width: 100, align: 'center' },
    { title: '备注说明', key: 'remark', dataIndex: 'remark', width: 250 },
    { title: '创建时间', key: 'createdAt', dataIndex: 'createdAt', width: 180 },
    { title: '操作', key: 'action', width: 150, align: 'center', fixed: 'right' },
]

onMounted(() => {
    loadRoleList()
})
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <!-- 创建按钮 -->
            <div class="mb-16" style="display: flex; justify-content: flex-end;">
                <a-button v-hasPermi="'insideRole:list:add'" type="primary" @click="handleCreateRole"><template #icon><PlusOutlined /></template>新增角色</a-button>
            </div>

            <!-- 表格 -->
            <a-table bordered :data-source="tableData" :columns="columns" :loading="loading" :pagination="tablePagination"
                row-key="id" :scroll="{ x: 910 }" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        <span>{{ (page - 1) * pageSize + index + 1 }}</span>
                    </template>
                    <template v-else-if="column.key === 'remark'">
                        <span>{{ record.remark || '-' }}</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatDateTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button v-hasPermi="'insideRole:list:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-button v-hasPermi="'insideRole:list:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <RoleDialog v-model:show="dialogShow" :edit-id="editId" @success="loadRoleList" />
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
