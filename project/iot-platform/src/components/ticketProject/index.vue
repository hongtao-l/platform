<template>
    <a-drawer v-model:open="visible" title="项目管理" :size="700" destroy-on-hidden>
        <!-- 新增入口 -->
        <div class="flex items-center gap-8 mb-12">
            <a-input
                v-model:value="newName"
                placeholder="请输入项目名称（企业内唯一）"
                allow-clear
                :maxlength="50"
                show-count
                @press-enter="handleAdd"
            />
            <a-button type="primary" :loading="adding" @click="handleAdd">
                <template #icon><PlusOutlined /></template>新增
            </a-button>
        </div>

        <a-table :loading="loading" :data-source="list" :columns="columns" bordered size="middle" :row-key="(r) => r.id" :pagination="false">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'name'">{{ record.name }}</template>
                <template v-else-if="column.key === 'createdAt'">{{ fmtUnix(record.createdAt) }}</template>
                <template v-else-if="column.key === 'updatedAt'">{{ fmtUnix(record.updatedAt) }}</template>
                <template v-else-if="column.key === 'action'">
                    <a-space size="small">
                        <a-button type="link" size="small" @click="openEdit(record)">
                            <template #icon><EditOutlined /></template>编辑
                        </a-button>
                        <a-button type="link" size="small" danger @click="handleDelete(record)">
                            <template #icon><DeleteOutlined /></template>删除
                        </a-button>
                    </a-space>
                </template>
            </template>
            <template #emptyText>
                <a-empty v-if="!loading" description="暂无项目，请先新增" />
            </template>
        </a-table>
    </a-drawer>

    <!-- 编辑弹窗 -->
    <!-- 可从上方抽屉内打开：modal 容器会常驻 body，与抽屉同层时可能被后开的抽屉盖住，故显式抬高 -->
    <a-modal v-model:open="editVisible" title="编辑项目" :width="400" :z-index="1300">
        <a-form :label-col="{ flex: '80px' }" label-align="right">
            <a-form-item label="项目名称">
                <a-input v-model:value="editName" placeholder="请输入项目名称" allow-clear :maxlength="50" show-count />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="editVisible = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="updating" @click="handleUpdate">
                <template #icon><SaveOutlined /></template>保存
            </a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { getTicketProjectList, addTicketProject, updateTicketProject, deleteTicketProject } from '@/api/customer/ticket.js'
import { fmtUnix } from '@/utils/index.js'

const { message, modal } = App.useApp()

// 项目管理抽屉：新增/修改/删除（删除为逻辑删除，不影响已关联工单）
// emits: change（列表变更后通知父页面刷新）
const emit = defineEmits(['change'])

const visible = defineModel({ type: Boolean, default: false })

const columns = [
    { title: '项目名称', key: 'name', dataIndex: 'name', width: 160, ellipsis: true },
    { title: '创建时间', key: 'createdAt', width: 150 },
    { title: '更新时间', key: 'updatedAt', width: 150 },
    { title: '操作', key: 'action', width: 130, align: 'center' },
]

const list = ref([])
const loading = ref(false)
const adding = ref(false)
const updating = ref(false)
const newName = ref('')

// 编辑弹窗
const editVisible = ref(false)
const editId = ref(0)
const editName = ref('')

async function fetchList() {
    loading.value = true
    try {
        const res = await getTicketProjectList({ page: 1, pageSize: 500 })
        if (res.code !== 0) return
        list.value = res.data.list || []
    } catch {
        message.error('加载失败')
    } finally {
        loading.value = false
    }
}

async function handleAdd() {
    const name = newName.value.trim()
    if (!name) { message.warning('请输入项目名称'); return }
    adding.value = true
    try {
        const res = await addTicketProject({ name })
        if (res.code !== 0) return
        message.success('项目已添加')
        newName.value = ''
        await fetchList()
        emit('change')
    } finally {
        adding.value = false
    }
}

function openEdit(row) {
    editId.value = row.id
    editName.value = row.name
    editVisible.value = true
}

async function handleUpdate() {
    const name = editName.value.trim()
    if (!name) { message.warning('请输入项目名称'); return }
    updating.value = true
    try {
        const res = await updateTicketProject({ id: editId.value, name })
        if (res.code !== 0) return
        message.success('项目已更新')
        editVisible.value = false
        await fetchList()
        emit('change')
    } finally {
        updating.value = false
    }
}

function handleDelete(row) {
    modal.confirm({
        title: '确认删除',
        content: `确认删除项目「${row.name}」？删除后不影响已关联工单`,
        okButtonProps: { danger: true },
        onOk: () => deleteTicketProject(row.id).then(res => {
            if (res.code !== 0) return
            message.success('项目已删除')
            fetchList()
            emit('change')
        }),
    })
}

onMounted(() => { fetchList() })
</script>
