<script setup>
import { App } from 'antdv-next'
import { CloseOutlined, DeleteOutlined, EditOutlined, GlobalOutlined, SaveOutlined, ThunderboltOutlined } from '@antdv-next/icons'
import {
    getTagList,
    addTag,
    updateTag,
    deleteTag,
} from '@/api/packages/packageTag.js'
import {
    getDescTagList,
    addDescTag,
    updateDescTag,
    deleteDescTag,
} from '@/api/packages/packageDescTag.js'
import MultilingualDialog from '@/components/multilingual/multilingualDialog.vue'
import {
    getPromoLabelList,
    addPromoLabel,
    updatePromoLabel,
    deletePromoLabel,
    translatePromoPackageText,
} from '@/api/operation/promo.js'
import { getTranslateSetting, loadTranslateSetting } from '@/utils/packageTranslateSetting.js'

const { message, modal } = App.useApp()

const props = defineProps({
    type: { type: Number, default: 2 }, // 1=描述标签, 2=套餐标签
    // 投放中心（新套餐体系）才显示 AI 翻译入口；老套餐页不传，保持原有"仅中文维护"的交互
    promoMode: { type: Boolean, default: false }
})

const show = defineModel('show', { default: false })
const emit = defineEmits(['change'])

const dialogTitle = computed(() => props.type === 1 ? '管理描述标签' : '管理套餐标签')

// 投放中心模式：只读写新体系 promo_label（bizType=1），
// 用 labelKind = props.type 隔离「套餐标签」与「套餐描述标签」两套字典，
// 不再落到老 label 表，老套餐配置创建的历史标签不会出现在这里
const promoApiMap = computed(() => ({
    list: () => getPromoLabelList(1, props.type),
    add: (payload) => addPromoLabel({
        bizType: 1,
        labelKind: props.type,
        name: payload.name,
        language: payload.language,
        status: payload.status,
    }),
    update: (payload) => updatePromoLabel({
        id: payload.id,
        bizType: 1,
        labelKind: props.type,
        name: payload.name,
        language: payload.language,
        status: payload.status,
        color: payload.color,
    }),
    delete: (id) => deletePromoLabel(id, 1),
}))

const apiMap = computed(() => {
    if (props.promoMode) return promoApiMap.value
    return props.type === 1
        ? { list: getDescTagList, add: addDescTag, update: updateDescTag, delete: deleteDescTag }
        : { list: getTagList, add: addTag, update: updateTag, delete: deleteTag }
})

// 标签译文长度上限（原型「⚙ 翻译设置」：套餐标签 / 套餐描述标签，默认 20 / 24）
const translateCfg = ref(getTranslateSetting())
watch(show, (v) => {
    if (!v) return
    translateCfg.value = getTranslateSetting()
    loadTranslateSetting().then((cfg) => {
        translateCfg.value = cfg
        // 用户没手动改过开关时，跟随「翻译设置」里的默认值
        if (localStorage.getItem(AUTO_TRANS_KEY) === null) autoTranslate.value = cfg.auto
    })
})
const langMaxLen = computed(() => props.type === 1 ? translateCfg.value.desc : translateCfg.value.label)
// 目标语种数：16 种外语（语言 2~17）
const TARGET_LANG_TOTAL = 16

const columns = computed(() => props.promoMode
    ? [
        { title: '标签名称', key: 'name', width: 240 },
        { title: '多语言覆盖', key: 'cover', width: 170 },
        { title: '操作', key: 'action', width: 200 },
    ]
    : [
        { title: '标签名称', key: 'name', width: 240 },
        { title: '操作', key: 'action', width: 200 },
    ])

const tagList = ref([])
const loading = ref(false)
const saving = ref(false)
const inputName = ref('')
const editingId = ref(null)
const editingName = ref('')
const langDialogVisible = ref(false)
const langEditingRow = ref(null)
const langFormData = ref({})

// 「自动生成多语言」默认勾选（原型改造点④），勾选状态本地记忆
const AUTO_TRANS_KEY = 'pkg_tag_auto_translate'
const savedAutoTranslate = localStorage.getItem(AUTO_TRANS_KEY)
const autoTranslate = ref(savedAutoTranslate === null
    ? getTranslateSetting().auto
    : savedAutoTranslate !== '0')
watch(autoTranslate, (v) => localStorage.setItem(AUTO_TRANS_KEY, v ? '1' : '0'))

/** 已配外语数（不含语言 1 中文） */
function coverCount(row) {
    return Object.entries(row?.langObj || {})
        .filter(([k, v]) => k !== '1' && String(v ?? '').trim()).length
}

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
        const res = await apiMap.value.list()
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

async function handleAdd(withTranslate) {
    const name = inputName.value.trim()
    if (!name) {
        message.warning('请输入标签名称')
        return
    }
    saving.value = true
    try {
        const payload = {
            status: 1,
            name,
            language: JSON.stringify({ '1': name }),
            type: props.type,
            code: '',
            desc: ''
        }
        const res = await apiMap.value.add(payload)
        if (res.code !== 0) return
        inputName.value = ''
        await loadList()
        if (withTranslate) {
            const row = [...tagList.value].filter(i => i.name === name).sort((a, b) => b.id - a.id)[0]
            if (row) await translateTag(row)
            else message.warning('标签已添加，但未取到记录，请手动配置多语言')
        }
        message.success(withTranslate ? '已添加并自动翻译' : '添加成功')
        emit('change')
    } catch { /* ignore */ } finally {
        saving.value = false
    }
}

/** 调 AI 翻译后把 16 种外语写回标签 language */
async function translateTag(row) {
    try {
        const res = await translatePromoPackageText({ text: row.name, maxLen: langMaxLen.value })
        if (res.code !== 0) throw new Error(res.msg || '翻译失败')
        const content = res.data?.content || {}
        const merged = { ...(row.langObj || {}), '1': row.name }
        let n = 0
        for (const [k, v] of Object.entries(content)) {
            if (k === '1') continue
            const t = String(v ?? '').trim()
            if (!t) continue
            merged[k] = t.slice(0, langMaxLen.value)
            n++
        }
        if (!n) {
            message.warning('AI 未返回译文，标签已添加，可稍后手动补翻译')
            return
        }
        const langStr = JSON.stringify(merged)
        const payload = { ...toRaw(row), name: row.name, language: langStr }
        delete payload.langObj
        const up = await apiMap.value.update(payload)
        if (up.code === 0) {
            row.language = langStr
            row.langObj = merged
            await loadList()
        } else {
            message.warning('译文保存失败，可稍后手动补翻译')
        }
    } catch (e) {
        message.warning(`标签已添加，自动翻译失败：${e?.message || '请稍后手动补翻译'}`)
    }
}

/** 供多语言弹窗调用 */
async function aiTranslate(text, maxLen) {
    const res = await translatePromoPackageText({ text, maxLen })
    if (res.code !== 0) throw new Error(res.msg || '翻译失败')
    return res.data?.content || {}
}

function startEdit(row) {
    editingId.value = row.id
    editingName.value = row.name || ''
}

async function handleSaveEdit(row) {
    const name = editingName.value.trim()
    if (!name) {
        message.warning('标签名称不能为空')
        return
    }
    saving.value = true
    try {
        const langStr = JSON.stringify({ '1': name })
        const payload = {
            ...toRaw(row),
            name,
            language: langStr,
        }
        delete payload.langObj
        const res = await apiMap.value.update(payload)
        if (res.code === 0) {
            message.success('编辑成功')
            editingId.value = null
            editingName.value = ''
            loadList()
            emit('change')
        }
    } catch { /* ignore */ } finally {
        saving.value = false
    }
}

function cancelEdit() {
    editingId.value = null
    editingName.value = ''
}

async function handleDelete(row) {
    modal.confirm({
        title: '提示',
        content: '确定删除该标签？',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await apiMap.value.delete(row.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (editingId.value === row.id) cancelEdit()
                loadList()
                emit('change')
            }
        },
    })
}

function openLangDialog(row) {
    langEditingRow.value = row
    langFormData.value = { ...row.langObj }
    langDialogVisible.value = true
}

async function handleLangSave(langData) {
    const row = langEditingRow.value
    if (!row) return
    try {
        const name = langData['1'] || row.name
        const langStr = JSON.stringify(langData)
        const payload = {
            ...toRaw(row),
            name,
            language: langStr,
        }
        delete payload.langObj
        const res = await apiMap.value.update(payload)
        if (res.code === 0) {
            row.name = name
            row.language = langStr
            row.langObj = { ...langData }
            message.success('多语言配置已保存')
            emit('change')
        }
    } catch { /* ignore */ }
}

watch(show, (val) => {
    if (val) loadList()
})
</script>

<template>
    <!-- antdv Modal 的确定按钮只 emit ok、不会 emit update:open，需手动关闭 -->
    <a-modal v-model:open="show" :title="dialogTitle" :width="600"
        :mask="{ closable: false }" destroy-on-hidden @ok="show = false">
        <div class="flex items-center gap-12 mb-16">
            <a-input v-model:value="inputName" placeholder="请输入标签名称" class="flex-1"
                @keyup.enter="props.promoMode ? handleAdd(autoTranslate) : handleAdd(false)" allow-clear />
            <template v-if="props.promoMode">
                <a-checkbox v-model:checked="autoTranslate" class="whitespace-nowrap">自动生成多语言</a-checkbox>
                <a-button type="primary" :loading="saving && !editingId" @click="handleAdd(true)">
                    <template #icon><ThunderboltOutlined /></template>添加并翻译
                </a-button>
                <a-button :loading="saving && !editingId" @click="handleAdd(false)">仅添加中文</a-button>
            </template>
            <a-button v-else type="primary" :loading="saving && !editingId" @click="handleAdd(false)">添加</a-button>
        </div>

        <a-table :data-source="tagList" :columns="columns" :loading="loading" :row-key="row => row.id"
            :pagination="false" :scroll="{ x: 610 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'name'">
                    <template v-if="editingId === record.id">
                        <a-input maxlength="50" v-model:value="editingName" size="small"
                            @keyup.enter="handleSaveEdit(record)" />
                    </template>
                    <span v-else class="text-primary">{{ record.name }}</span>
                </template>
                <template v-else-if="column.key === 'cover'">
                    <a-tag :bordered="false"
                        :color="coverCount(record) >= TARGET_LANG_TOTAL ? 'green' : (coverCount(record) > 0 ? 'blue' : 'default')">
                        已配 {{ coverCount(record) }} / {{ TARGET_LANG_TOTAL }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'action'">
                    <template v-if="editingId === record.id">
                        <a-button type="link" size="small" class="p-0" @click="handleSaveEdit(record)"><template #icon><SaveOutlined /></template>保存</a-button>
                        <a-button type="link" size="small" class="p-0 ml-12" @click="cancelEdit"><template #icon><CloseOutlined /></template>取消</a-button>
                    </template>
                    <template v-else>
                        <a-button type="link" size="small" class="p-0" @click="openLangDialog(record)">
                            <template #icon><GlobalOutlined /></template>
                        </a-button>
                        <a-button type="link" size="small" class="p-0 ml-12" @click="startEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                        <a-button type="link" size="small" class="p-0 ml-12" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                    </template>
                </template>
            </template>
        </a-table>

        <MultilingualDialog v-model="langDialogVisible" v-model:data="langFormData" show-word-limit
            :maxlength="langMaxLen" :ai-translate="props.promoMode ? aiTranslate : null" :dialog-title="dialogTitle + '—多语言翻译'"
            @change="handleLangSave" />
    </a-modal>
</template>
