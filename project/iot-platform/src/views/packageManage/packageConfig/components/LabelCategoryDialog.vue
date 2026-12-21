<script setup>
import { App } from 'antdv-next'
import { CloseOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SaveOutlined } from '@antdv-next/icons'
import {
    getPackageCategoryList,
    addPackageLabelCategory,
    updatePackageLabelCategory,
    deletePackageLabelCategory,
} from '@/api/packages/packageLabelConfig.js'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['change'])

const list = ref([])
const loading = ref(false)
const saving = ref(false)

// 内嵌新增/编辑 dialog
const showFormDialog = ref(false)
const editingId = ref(null)
const formRef = ref(null)
const formData = ref({ name: '' })
const rules = {
    name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
}

async function loadList() {
    loading.value = true
    try {
        const res = await getPackageCategoryList()
        if (res.code === 0) list.value = res.data?.list || []
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

function openAdd() {
    editingId.value = null
    formData.value = { name: '' }
    showFormDialog.value = true
}

function openEdit(row) {
    editingId.value = row.id
    formData.value = { name: row.name || '' }
    showFormDialog.value = true
}

async function handleSave() {
    if (!formRef.value) return
    await formRef.value.validate()
    saving.value = true
    try {
        const isEdit = !!editingId.value
        const payload = { name: formData.value.name }
        if (isEdit) payload.id = editingId.value
        const res = isEdit
            ? await updatePackageLabelCategory(payload)
            : await addPackageLabelCategory(payload)
        if (res.code === 0) {
            message.success(isEdit ? '编辑成功' : '添加成功')
            showFormDialog.value = false
            loadList()
            emit('change')
        }
    } catch { /* ignore */ } finally {
        saving.value = false
    }
}

async function handleDelete(row) {
    modal.confirm({
        title: '提示',
        content: '确定删除该分类？',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deletePackageLabelCategory(row.id)
            if (res.code === 0) {
                message.success('删除成功')
                loadList()
                emit('change')
            }
        },
    })
}

watch(show, (val) => {
    if (val) loadList()
})

const columns = [
    { title: '分类名称', key: 'name', width: 260 },
    { title: '操作', key: 'action', width: 160, align: 'center' },
]
</script>

<template>
    <a-modal v-model:open="show" title="套餐分类管理" :width="600"
        :mask="{ closable: false }" destroy-on-hidden>
        <div class="flex justify-end mb-16">
            <a-button type="primary" @click="openAdd">
                <template #icon><PlusOutlined /></template>添加分类
            </a-button>
        </div>

        <a-table :data-source="list" :columns="columns" :loading="loading" bordered
            :row-key="row => row.id" :pagination="false" :scroll="{ x: 560 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'name'">
                    {{ record.name }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button type="link" size="small" class="p-0" @click="openEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                        <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                    </a-space>
                </template>
            </template>
        </a-table>

        <!-- 新增/编辑分类 -->
        <a-modal v-model:open="showFormDialog" :title="editingId ? '编辑分类' : '添加分类'" :width="420"
            :mask="{ closable: false }">
            <a-form ref="formRef" :model="formData" :rules="rules" layout="vertical">
                <a-form-item label="分类名称" name="name">
                    <a-input v-model:value="formData.name" placeholder="请输入分类名称" :maxlength="20"
                        show-count />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="showFormDialog = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="saving" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </template>
        </a-modal>
    </a-modal>
</template>
