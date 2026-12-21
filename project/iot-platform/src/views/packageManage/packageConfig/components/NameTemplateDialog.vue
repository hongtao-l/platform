<script setup>
import { App } from 'antdv-next'
import { CloseOutlined, DeleteOutlined, EditOutlined, GlobalOutlined, PlusOutlined, SaveOutlined } from '@antdv-next/icons'
import {
    getPackageNameTemplateList,
    addPackageNameTemplate,
    updatePackageNameTemplate,
    deletePackageNameTemplate,
} from '@/api/packages/packageNameTemplate.js'
import MultilingualDialog from '@/components/multilingual/multilingualDialog.vue'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['change'])

const columns = [
    { title: '模板名称', key: 'templateName', width: 180 },
    { title: '套餐名称', key: 'name', width: 180 },
    { title: '引用套餐数', key: 'packageCount', width: 110 },
    { title: '操作', key: 'action', width: 200 },
]

const list = ref([])
const loading = ref(false)
const saving = ref(false)
const inputTemplateName = ref('')
const inputName = ref('')
const editingId = ref(null)
const editingTemplateName = ref('')
const editingName = ref('')
const langDialogVisible = ref(false)
const langEditingRow = ref(null)
const langFormData = ref({})

/** 将后端 language JSON字符串 解析为对象，默认把 name 填入 key "1"（中文） */
function parseLang(row) {
    let lang = {}
    try {
        if (row.language) lang = JSON.parse(row.language)
    } catch { /* ignore */ }
    if (row.name) lang['1'] = row.name
    return lang
}

async function loadList() {
    loading.value = true
    try {
        const res = await getPackageNameTemplateList()
        if (res.code === 0) {
            list.value = (res.data?.list || []).map(item => ({
                ...item,
                langObj: parseLang(item),
            }))
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

function successMessage(affected) {
    if (affected > 0) {
        message.success(`保存成功，已同步更新 ${affected} 个引用套餐`)
    } else {
        message.success('保存成功')
    }
}

async function handleAdd() {
    const templateName = inputTemplateName.value.trim()
    const name = inputName.value.trim()
    if (!templateName) {
        message.warning('请输入模板名称')
        return
    }
    if (!name) {
        message.warning('请输入套餐名称')
        return
    }
    saving.value = true
    try {
        const res = await addPackageNameTemplate({
            templateName,
            name,
            language: JSON.stringify({ '1': name }),
        })
        if (res.code === 0) {
            message.success('添加成功')
            inputTemplateName.value = ''
            inputName.value = ''
            await loadList()
            emit('change')
        }
    } catch { /* ignore */ } finally {
        saving.value = false
    }
}

function startEdit(row) {
    editingId.value = row.id
    editingTemplateName.value = row.templateName || ''
    editingName.value = row.name || ''
}

function cancelEdit() {
    editingId.value = null
    editingTemplateName.value = ''
    editingName.value = ''
}

async function persistUpdate(row, templateName, name, langObj) {
    saving.value = true
    try {
        const res = await updatePackageNameTemplate({
            id: row.id,
            templateName,
            name,
            language: JSON.stringify({ ...langObj, '1': name }),
        })
        if (res.code === 0) {
            successMessage(res.data?.affectedPackageCount || 0)
            cancelEdit()
            await loadList()
            emit('change')
        }
    } catch { /* ignore */ } finally {
        saving.value = false
    }
}

// 模板被套餐引用时，修改套餐名称/多语言会联动批量更新，保存前二次确认
function confirmBeforeSync(row, action) {
    const count = row.packageCount || 0
    if (count <= 0) {
        action()
        return
    }
    modal.confirm({
        title: '同步确认',
        content: `保存后将同步更新 ${count} 个引用套餐的套餐名称，是否继续？`,
        okText: '确定同步',
        cancelText: '取消',
        onOk: action,
    })
}

function handleSaveEdit(row) {
    const templateName = editingTemplateName.value.trim()
    const name = editingName.value.trim()
    if (!templateName) {
        message.warning('模板名称不能为空')
        return
    }
    if (!name) {
        message.warning('套餐名称不能为空')
        return
    }
    // 仅改模板别名不影响套餐，无需二次确认/联动
    if (name === (row.name || '')) {
        persistUpdate(row, templateName, name, row.langObj)
        return
    }
    confirmBeforeSync(row, () => persistUpdate(row, templateName, name, row.langObj))
}

function openLangDialog(row) {
    langEditingRow.value = row
    langFormData.value = { ...row.langObj }
    langDialogVisible.value = true
}

function handleLangSave(langData) {
    const row = langEditingRow.value
    if (!row) return
    const name = (langData['1'] || row.name || '').trim()
    if (!name) {
        message.warning('套餐中文名称不能为空')
        return
    }
    confirmBeforeSync(row, () => persistUpdate(row, row.templateName, name, langData))
}

function handleDelete(row) {
    modal.confirm({
        title: '提示',
        content: `删除后，${row.packageCount || 0} 个引用套餐将解除模板关联，名称保持不变。确认删除？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deletePackageNameTemplate(row.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (editingId.value === row.id) cancelEdit()
                await loadList()
                emit('change')
            }
        },
    })
}

watch(show, (val) => {
    if (val) loadList()
})
</script>

<template>
    <a-modal v-model:open="show" title="管理名称模板" :width="760" :footer="null"
        :mask="{ closable: false }" destroy-on-hidden>
        <div class="flex items-center gap-8 mb-16">
            <a-input v-model:value="inputTemplateName" placeholder="模板名称（别名）" class="flex-1"
                :maxlength="30" @keyup.enter="handleAdd" allow-clear />
            <a-input v-model:value="inputName" placeholder="套餐名称" class="flex-1"
                :maxlength="30" @keyup.enter="handleAdd" allow-clear />
            <a-button type="primary" :loading="saving && !editingId" @click="handleAdd">
                <template #icon><PlusOutlined /></template>添加
            </a-button>
        </div>

        <a-table :data-source="list" :columns="columns" :loading="loading" :row-key="row => row.id"
            :pagination="false" :scroll="{ x: 700 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'templateName'">
                    <template v-if="editingId === record.id">
                        <a-input maxlength="30" v-model:value="editingTemplateName" size="small"
                            placeholder="模板名称" @keyup.enter="handleSaveEdit(record)" />
                    </template>
                    <span v-else class="text-primary">{{ record.templateName }}</span>
                </template>
                <template v-else-if="column.key === 'name'">
                    <template v-if="editingId === record.id">
                        <a-input maxlength="30" v-model:value="editingName" size="small"
                            placeholder="套餐名称" @keyup.enter="handleSaveEdit(record)" />
                    </template>
                    <span v-else>{{ record.name }}</span>
                </template>
                <template v-else-if="column.key === 'packageCount'">
                    {{ record.packageCount || 0 }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <template v-if="editingId === record.id">
                        <a-button type="link" size="small" class="p-0" @click="handleSaveEdit(record)">
                            <template #icon><SaveOutlined /></template>保存
                        </a-button>
                        <a-button type="link" size="small" class="p-0 ml-12" @click="cancelEdit">
                            <template #icon><CloseOutlined /></template>取消
                        </a-button>
                    </template>
                    <template v-else>
                        <a-button type="link" size="small" class="p-0" @click="openLangDialog(record)">
                            <template #icon><GlobalOutlined /></template>
                        </a-button>
                        <a-button type="link" size="small" class="p-0 ml-12" @click="startEdit(record)">
                            <template #icon><EditOutlined /></template>编辑
                        </a-button>
                        <a-button type="link" size="small" class="p-0 ml-12" danger @click="handleDelete(record)">
                            <template #icon><DeleteOutlined /></template>删除
                        </a-button>
                    </template>
                </template>
            </template>
        </a-table>

        <MultilingualDialog v-model="langDialogVisible" v-model:data="langFormData"
            :maxlength="30" show-word-limit @change="handleLangSave" />
    </a-modal>
</template>
