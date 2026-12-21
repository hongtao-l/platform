<script setup>
import { App } from 'antdv-next'
import { CloseOutlined, DeleteOutlined, EditOutlined, PictureOutlined, SaveOutlined } from '@antdv-next/icons'
import {
    getDescTagList,
    addDescTag,
    updateDescTag,
    deleteDescTag,
} from '@/api/packages/packageDescTag.js'
import Multilingual from '@/components/multilingual/index.vue'
import UploadOnceImage from '@/components/upload/uploadOnceImage.vue'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['change'])

const tagList = ref([])
const loading = ref(false)
const inputVal = ref('')
const imageUrl = ref('')
const saving = ref(false)
const editingId = ref(null)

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
        const res = await getDescTagList()
        if (res.code === 0) {
            tagList.value = res.data.list.map(item => ({
                ...item,
                langObj: parseLang(item),
            }))
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

async function handleSave() {
    const val = inputVal.value.trim()
    if (!val) return message.warning('请输入描述内容')
    saving.value = true
    try {
        const isEdit = !!editingId.value
        const langStr = JSON.stringify({ '1': val })
        const payload = {status:1, name: val, language: langStr, type: 1, image: imageUrl.value || '' }
        const res = isEdit
            ? await updateDescTag({ ...payload, id: editingId.value })
            : await addDescTag(payload)
        if (res.code === 0) {
            message.success(isEdit ? '编辑成功' : '添加成功')
            inputVal.value = ''
            imageUrl.value = ''
            editingId.value = null
            loadList()
            emit('change')
        }
    } catch { /* ignore */ } finally {
        saving.value = false
    }
}

function startEdit(row) {
    editingId.value = row.id
    inputVal.value = row.name
    imageUrl.value = row.image || ''
}

function cancelEdit() {
    editingId.value = null
    inputVal.value = ''
    imageUrl.value = ''
}

async function handleDelete(row) {
    modal.confirm({
        title: '提示',
        content: '确定删除该标签？',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deleteDescTag(row.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (editingId.value === row.id) cancelEdit()
                loadList()
                emit('change')
            }
        },
    })
}

async function handleLangChange(row) {
    try {
        const name = row.langObj['1'] || row.name
        const langStr = JSON.stringify(row.langObj)
        const payload = {
            ...toRaw(row),
            name,
            language: langStr,
        }
        delete payload.langObj
        const res = await updateDescTag(payload)
        if (res.code === 0) {
            row.name = name
            row.language = langStr
            message.success('多语言配置已保存')
            emit('change')
        }
    } catch { /* ignore */ }
}

function handleOpen() {
    cancelEdit()
    loadList()
}

watch(show, (val) => {
    if (val) handleOpen()
})

const columns = [
    { title: '缩略图', key: 'image', width: 80, align: 'center' },
    { title: '描述内容 (默认中文)', key: 'name', width: 260 },
    { title: '多语言', key: 'lang', width: 100, align: 'center' },
    { title: '操作', key: 'action', width: 140, align: 'center' },
]
</script>

<template>
    <a-modal v-model:open="show" title="管理标签描述" :width="780"
        :mask="{ closable: false }" destroy-on-hidden>
        <div class="flex items-start mb-16 gap-8">
            <UploadOnceImage v-model="imageUrl" size="50" />
            <a-textarea v-model:value="inputVal" placeholder="请输入标签描述文案" class="flex-1"
                :rows="2" @keyup.enter="handleSave" />
            <a-button type="primary" :loading="saving" @click="handleSave">
                <template #icon><SaveOutlined /></template>{{ editingId ? '保存' : '添加' }}
            </a-button>
            <a-button v-if="editingId" @click="cancelEdit"><template #icon><CloseOutlined /></template>取消</a-button>
        </div>

        <a-table :data-source="tagList" :columns="columns" :loading="loading" bordered
            :row-key="row => row.id" :pagination="false" :scroll="{ x: 700 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'image'">
                    <a-image v-if="record.image" :src="record.image" :width="36" :height="36"
                        style="border-radius: 4px; object-fit: cover;" />
                    <PictureOutlined v-else :style="{ fontSize: '28px', color: '#c0c4cc' }" />
                </template>
                <template v-else-if="column.key === 'name'">
                    {{ record.name }}
                </template>
                <template v-else-if="column.key === 'lang'">
                    <Multilingual v-model="record.langObj" button-text="配置"
                        @save="handleLangChange(record)" />
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button type="link" size="small" class="p-0" @click="startEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                        <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                    </a-space>
                </template>
            </template>
        </a-table>
    </a-modal>
</template>
