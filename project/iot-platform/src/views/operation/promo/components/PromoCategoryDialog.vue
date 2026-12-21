<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SaveOutlined } from '@antdv-next/icons'
import {
    getPromoCategoryList,
    addPromoCategory,
    updatePromoCategory,
    deletePromoCategory,
} from '@/api/operation/promo.js'
import language from '@/components/multilingual/language.json'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    // 打开时默认选中的业务类型：1套餐 2活动 3活动地址 4活动模版
    defaultBizType: { type: Number, default: 1 },
})
const emit = defineEmits(['change'])

// 四类业务共用一张分类字典表 promo_category，按 bizType 区分；编码前缀按业务固定
const TABS = [
    { key: 1, label: '套餐分类', prefix: 'PKG' },
    { key: 2, label: '活动分类', prefix: 'ACT' },
    { key: 3, label: '活动地址分类', prefix: 'ADDR' },
    { key: 4, label: '活动模版分类', prefix: 'TPL' },
]

// 语言编号沿用线上统一口径（language.json：1中文简体 2英语 3中文繁体 … 16印尼语），
// 复用同一份字典而不是再硬编码一遍，编号不会与套餐/推荐位多语言错位；
// 17 阿拉伯语与后端 packageTranslateLangNames / sceneLanguageNames 对齐，需单独补
const LANGS = [
    ...language.map((l) => ({ code: Number(l.value), label: l.label, rtl: false })),
    { code: 17, label: '阿拉伯语', rtl: true },
]
const OTHER_LANGS = LANGS.filter((l) => l.code !== 1)

const activeBiz = ref(props.defaultBizType)
const list = ref([])
const loading = ref(false)
const saving = ref(false)

const showForm = ref(false)
const editingRow = ref(null)
const formRef = ref(null)
// names 按语言编号存：{ 1:'中文名', 2:'English', ... }
const form = reactive({ names: {}, sort: 0, status: 1 })

const currentPrefix = computed(() => TABS.find((t) => t.key === activeBiz.value)?.prefix || 'GEN')
// 除中文外已填写的语言数
const filledLangCount = computed(() => OTHER_LANGS.filter((l) => (form.names[l.code] || '').trim()).length)

// 多语言 JSON → { 语言编号: 名称 }
function parseMultilingual(raw) {
    if (!raw) return {}
    try {
        const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
        const out = {}
        Object.keys(obj || {}).forEach((k) => {
            if (obj[k]) out[String(k)] = String(obj[k])
        })
        return out
    } catch {
        return {}
    }
}

function pickEn(raw) {
    return parseMultilingual(raw)['2'] || ''
}

// 重置表单语言区，输入源为空时全部清空
function resetNames(src) {
    const next = {}
    LANGS.forEach((l) => {
        next[l.code] = src?.[l.code] || src?.[String(l.code)] || ''
    })
    form.names = next
}

const columns = [
    { key: 'name', title: '分类名称', dataIndex: 'name', width: 240 },
    { key: 'code', title: '编码', width: 140 },
    { key: 'sort', title: '排序', width: 80 },
    { key: 'refCount', title: '引用数', width: 90 },
    { key: 'status', title: '状态', width: 100 },
    { key: 'action', title: '操作', width: 160 },
]

async function loadList() {
    loading.value = true
    try {
        const res = await getPromoCategoryList(activeBiz.value)
        if (res.code === 0) list.value = res.data?.list || []
    } catch {
        message.error('获取分类失败')
    } finally {
        loading.value = false
    }
}

function openCreate() {
    editingRow.value = null
    resetNames()
    Object.assign(form, { sort: 0, status: 1 })
    showForm.value = true
}

function openEdit(row) {
    editingRow.value = row
    resetNames(parseMultilingual(row.nameMultilingual))
    // 多语言缺失时以主名称兜底中文
    if (!form.names[1]) form.names[1] = row.name || ''
    Object.assign(form, { sort: row.sort || 0, status: row.status ?? 1 })
    showForm.value = true
}

async function submit() {
    const nameCn = (form.names[1] || '').trim()
    if (!nameCn) {
        return message.warning('请输入中文名称')
    }
    saving.value = true
    try {
        // 只提交有值的语言，中文始终带上
        const multilingual = {}
        LANGS.forEach((l) => {
            const v = (form.names[l.code] || '').trim()
            if (v) multilingual[l.code] = v
        })
        const payload = {
            bizType: activeBiz.value,
            name: nameCn,
            nameMultilingual: JSON.stringify(multilingual),
            sort: form.sort || 0,
            status: form.status ?? 1,
            parentId: 0,
        }
        const isEdit = !!editingRow.value
        const res = isEdit
            ? await updatePromoCategory({ id: editingRow.value.id, ...payload })
            : await addPromoCategory(payload)
        if (res.code === 0) {
            message.success(isEdit ? '保存成功' : '创建成功')
            showForm.value = false
            await loadList()
            // 新建时回传刚建的分类，调用方可直接自动选中（原型 ⑭：编辑区新建后自动选中）
            let created
            if (!isEdit) {
                created = list.value.find((c) => c.name === nameCn)
                if (created) created = { id: created.id, name: created.name, bizType: activeBiz.value }
            }
            emit('change', created)
        }
    } catch { /* 拦截器已提示 */ } finally {
        saving.value = false
    }
}

// 启停切换：停用会被后端按策略引用拦截，失败时刷新列表把开关恢复成服务端状态
async function toggleStatus(row, checked) {
    try {
        const res = await updatePromoCategory({
            id: row.id,
            bizType: row.bizType,
            name: row.name,
            parentId: row.parentId || 0,
            sort: row.sort || 0,
            status: checked ? 1 : 0,
        })
        if (res.code === 0) {
            message.success(checked ? '已启用' : '已停用')
            loadList()
            emit('change')
            return
        }
        loadList()
    } catch {
        loadList()
    }
}

function removeRow(row) {
    if ((row.refCount || 0) > 0) {
        return message.warning(`该分类正被 ${row.refCount} 条记录引用，无法删除`)
    }
    modal.confirm({
        title: '确认删除该分类？',
        content: `编码 ${row.code || '-'} 删除后不可恢复，其下未引用记录将变为未分类。`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deletePromoCategory(row.id, row.bizType)
            if (res.code === 0) {
                message.success('删除成功')
                loadList()
                emit('change')
            }
        },
    })
}

watch(show, (val) => {
    if (val) {
        activeBiz.value = props.defaultBizType
        loadList()
    }
})

watch(activeBiz, () => {
    if (show.value) loadList()
})
</script>

<template>
    <a-modal v-model:open="show" title="分类管理" :width="1000" :mask="{ closable: false }" destroy-on-hidden>
        <a-tabs v-model:activeKey="activeBiz">
            <a-tab-pane v-for="tab in TABS" :key="tab.key" :tab="tab.label" />
        </a-tabs>

        <div class="flex items-center justify-between mb-16">
            <span class="text-12 text-gray-500">
                四类业务共用一张分类字典表，编码按业务类型自动生成（{{ currentPrefix }}_0001），创建后不可修改；
                停用前会校验投放策略引用，被引用时不允许停用
            </span>
            <a-button type="primary" @click="openCreate">
                <template #icon><PlusOutlined /></template>新建分类
            </a-button>
        </div>

        <a-table :data-source="list" :columns="columns" :loading="loading" bordered :row-key="row => row.id"
            :pagination="false" :scroll="{ x: 900 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'name'">
                    <div>{{ record.name }}</div>
                    <div v-if="pickEn(record.nameMultilingual)" class="text-12 text-gray-400">
                        {{ pickEn(record.nameMultilingual) }}
                    </div>
                </template>
                <template v-else-if="column.key === 'code'">
                    <a-tag v-if="record.code" class="font-mono">{{ record.code }}</a-tag>
                    <span v-else class="text-gray-400">-</span>
                </template>
                <template v-else-if="column.key === 'refCount'">
                    <a-tag v-if="(record.refCount || 0) > 0" color="blue">{{ record.refCount }}</a-tag>
                    <span v-else class="text-gray-400">0</span>
                </template>
                <template v-else-if="column.key === 'status'">
                    <a-switch :checked="record.status === 1" checked-children="启用" un-checked-children="停用"
                        @change="(checked) => toggleStatus(record, checked)" />
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button type="link" size="small" class="p-0" @click="openEdit(record)">
                            <template #icon><EditOutlined /></template>编辑
                        </a-button>
                        <a-button type="link" size="small" class="p-0" danger @click="removeRow(record)">
                            <template #icon><DeleteOutlined /></template>删除
                        </a-button>
                    </a-space>
                </template>
            </template>
        </a-table>

        <a-modal v-model:open="showForm" :title="editingRow ? '编辑分类' : '新建分类'" :width="560"
            :mask="{ closable: false }">
            <a-form ref="formRef" :model="form" layout="vertical">
                <a-form-item label="分类名称（中文简体）" required>
                    <a-input v-model:value="form.names[1]" placeholder="输入分类名称，如：事件存储" :maxlength="64"
                        show-count />
                </a-form-item>
                <a-form-item label="其他语言名称">
                    <a-collapse ghost>
                        <a-collapse-panel key="langs">
                            <template #header>
                                <span class="text-13">已填 {{ filledLangCount }} / {{ OTHER_LANGS.length }} 种语言</span>
                            </template>
                            <div class="max-h-320 overflow-y-auto pr-8">
                                <div v-for="lang in OTHER_LANGS" :key="lang.code" class="flex items-center mb-8">
                                    <span class="w-80 flex-shrink-0 text-13 text-gray-600">{{ lang.label }}</span>
                                    <a-input v-model:value="form.names[lang.code]" :placeholder="`选填，${lang.label}名称`"
                                        :maxlength="64" size="small" :style="lang.rtl ? 'direction: rtl' : ''" />
                                </div>
                            </div>
                        </a-collapse-panel>
                    </a-collapse>
                </a-form-item>
                <a-form-item label="排序">
                    <a-input-number v-model:value="form.sort" :min="0" :precision="0" style="width: 100%"
                        placeholder="数字越小越靠前" />
                </a-form-item>
                <a-form-item label="编码">
                    <a-input :value="editingRow?.code || `${currentPrefix}_自动生成`" disabled />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="showForm = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="saving" @click="submit">
                    <template #icon><SaveOutlined /></template>保存
                </a-button>
            </template>
        </a-modal>
    </a-modal>
</template>
