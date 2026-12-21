<script setup>
import { ref, reactive, computed, watch, onMounted, h } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined } from '@antdv-next/icons'
import {
    getActivityStrategyV2List,
    getActivityStrategyV2Detail,
    addActivityStrategyV2,
    updateActivityStrategyV2,
    deleteActivityStrategyV2,
    changeActivityStrategyV2Status,
    setActivityFallback,
    getComboList,
    getPromoReleaseApps,
    getPromoAddressList,
    getPromoTemplateList,
    getPromoCategoryList,
} from '@/api/operation/promo.js'
import { getActivitySegments } from '@/api/operation/activity.js'
import language from '@/components/multilingual/language.json'
import RuleEditor from './components/RuleEditor.vue'
import PromoCategoryDialog from './components/PromoCategoryDialog.vue'
// P1-5：地址库 / 模版库不再占用一级菜单，收敛为活动位页内 tab
import AddressLib from './address.vue'
import TemplateLib from './template.vue'
import {
    AREA_OPTIONS,
    COUNTRY_OPTIONS,
    ACTIVITY_STATUS_OPTIONS,
    statusMeta,
    buildUnitOptions,
    segmentOptions,
    unitLabel,
    groupOptions,
} from './constants.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const list = ref([])
const filter = reactive({ keyword: '', status: undefined, categoryId: 0 })

// 页内 tab：活动策略 / 活动地址库 / 活跃页模版
const activeTab = ref('strategy')
const categoryDialogVisible = ref(false)
const addressTotal = ref(0)
const templateTotal = ref(0)

// tab 数量角标（原型 ⑬）：地址 / 模版库把总条数回传到页级
function tabLabel(text, count) {
    if (!count) return text
    return h('span', {}, [
        text,
        h('span', { style: 'margin-left: 4px; color: #909399; font-size: 12px' }, String(count)),
    ])
}

const tabItems = computed(() => [
    { key: 'strategy', label: '活动策略' },
    { key: 'address', label: tabLabel('活动地址库', addressTotal.value) },
    { key: 'template', label: tabLabel('活跃页模版', templateTotal.value) },
])

// 筛选状态提到页级，切 tab 回来不重置
const addressFilter = reactive({ keyword: '', categoryId: 0 })
const templateFilter = reactive({ keyword: '', categoryId: 0 })

function onTabChange(key) {
    // 从地址库 / 模版库返回时重拉下拉，保证新建的数据立即可选
    if (key === 'strategy') loadOptions()
}

const segments = ref([])
const combos = ref([])
const appOptions = ref([])
const addressRaw = ref([])
const templateRaw = ref([])
const categoryOptions = ref([])

const drawerVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const form = reactive({
    id: undefined,
    name: '',
    // 活动名称多语言：{ 语言编号: 名称 }，中文项（key=1）与 name 保持同步
    names: {},
    releaseArea: [1],
    countries: [],
    releaseApps: [],
    templateId: undefined,
    categoryId: undefined,
    timeRange: [],
    popupInterval: 24,
    priority: 0,
    fallbackEnabled: 0,
    remark: '',
    rules: [],
    fallbackRules: [],
    categories: [],
})

// 语言编号沿用线上统一口径（language.json：1中文简体 2英语 3中文繁体 … 16印尼语），
// 17 阿拉伯语与后端 packageTranslateLangNames / sceneLanguageNames 对齐，需单独补
const LANGS = [
    ...language.map((l) => ({ code: Number(l.value), label: l.label, rtl: false })),
    { code: 17, label: '阿拉伯语', rtl: true },
]
const OTHER_LANGS = LANGS.filter((l) => l.code !== 1)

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

// 组装提交用的多语言 JSON：中文取主名，其余语言去空值
function buildNameMultilingual() {
    const out = {}
    LANGS.forEach((l) => {
        const v = l.code === 1 ? (form.name || '').trim() : (form.names[l.code] || '').trim()
        if (v) out[String(l.code)] = v
    })
    return JSON.stringify(out)
}

const unitOptions = computed(() => buildUnitOptions(form.releaseArea, form.countries))
const segmentOpts = computed(() => segmentOptions(segments.value))

/* ---- 投放单元联动：地址 / 模版必须覆盖用到的单元（原型 ⑬） ---- */

// 解析地址 urls / 模版 assets，得出已配置的单元 key 集合
function parseUnitKeys(raw) {
    let obj = {}
    try {
        obj = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {})
    } catch {
        obj = {}
    }
    return Object.keys(obj).filter((k) => {
        const v = obj[k]
        if (v === null || v === undefined) return false
        if (typeof v === 'string') return v.trim() !== ''
        if (typeof v === 'object') return Object.values(v).some((x) => x && String(x).trim() !== '')
        return true
    })
}

// 地址下拉：未含当前行单元的地址由 RuleEditor 置灰；按分类分组（原型 ⑭）
const addressOptions = computed(() => addressRaw.value.map((a) => ({
    label: a.name,
    value: a.id,
    units: parseUnitKeys(a.urls),
    group: a.categoryName || '未分类',
})))

// 模版下拉：未覆盖全部已选单元的置灰，并标注缺哪个单元；按分类分组（原型 ⑭）
const templateOptions = computed(() => {
    const need = unitOptions.value.map((u) => u.value)
    const rows = templateRaw.value.map((t) => {
        const has = parseUnitKeys(t.assets)
        const miss = need.filter((u) => !has.includes(u))
        const group = t.categoryName || '未分类'
        if (!miss.length) return { label: t.name, value: t.id, units: has, group }
        return {
            label: `${t.name}（缺${miss.map(unitLabel).join('、')}）`,
            value: t.id,
            disabled: true,
            units: has,
            group,
        }
    })
    return groupOptions(rows)
})

// 单元增删后，已选模版若不再全覆盖则自动清空并提示
watch(unitOptions, (units) => {
    if (!form.templateId) return
    const tpl = templateRaw.value.find((t) => t.id === form.templateId)
    if (!tpl) return
    const has = parseUnitKeys(tpl.assets)
    const miss = units.map((u) => u.value).filter((u) => !has.includes(u))
    if (miss.length) {
        form.templateId = undefined
        message.warning(`当前活动模版未覆盖 ${miss.map(unitLabel).join('、')}，请重新选择`)
    }
})

// 顶部提示条：存在未覆盖单元的模版时说明原因
const templateHint = computed(() => {
    if (!unitOptions.value.length) return ''
    const need = unitOptions.value.map((u) => u.value)
    const uncovered = templateRaw.value.filter((t) => {
        const has = parseUnitKeys(t.assets)
        return need.some((u) => !has.includes(u))
    })
    if (!uncovered.length) return ''
    return `有 ${uncovered.length} 个模版未覆盖当前已选投放单元，已在列表中置灰；请先在「活动模版」里补齐对应单元的素材`
})
const timeValue = computed({
    get: () => form.timeRange,
    set: (val) => { form.timeRange = val },
})

const columns = [
    { key: 'name', title: '活动名称 / 分类', width: 220 },
    { key: 'time', title: '活动周期 / 状态', width: 180 },
    { key: 'units', title: '投放单元', width: 160 },
    { key: 'apps', title: '投放应用', width: 150 },
    { key: 'template', title: '活跃页模版', width: 150 },
    { key: 'content', title: '投放内容', width: 260 },
    { key: 'action', title: '操作', width: 230, fixed: 'right' },
]

// 分类 pill：全部 + 各分类（含条数）+ 未分类兜底，按服务端返回的全量数据统计
const categoryPills = computed(() => {
    const counts = new Map()
    list.value.forEach((row) => {
        const key = row.categoryId || 0
        counts.set(key, (counts.get(key) || 0) + 1)
    })
    const pills = [{ id: 0, name: '全部', count: list.value.length }]
    categoryOptions.value.forEach((c) => {
        const count = counts.get(c.value) || 0
        if (count > 0) pills.push({ id: c.value, name: c.label, count })
    })
    if (counts.get(0)) pills.push({ id: -1, name: '未分类', count: counts.get(0) })
    return pills
})

// 搜索与分类在本地过滤，输入即时生效（列表接口全量返回，不分页）
const filteredList = computed(() => {
    const kw = (filter.keyword || '').trim().toLowerCase()
    return list.value.filter((row) => {
        const cid = row.categoryId || 0
        const hitCat = !filter.categoryId
            || (filter.categoryId === -1 ? cid === 0 : cid === filter.categoryId)
        if (!hitCat) return false
        if (!kw) return true
        return `${row.name || ''} ${row.strategyNo || ''}`.toLowerCase().includes(kw)
    })
})

async function fetchList() {
    loading.value = true
    try {
        const res = await getActivityStrategyV2List({
            status: filter.status || undefined,
        })
        if (res.code === 0) list.value = res.data?.list || []
    } catch {
        message.error('获取活动位策略失败')
    } finally {
        loading.value = false
    }
}

async function loadOptions() {
    const [segRes, comboRes, appRes, addrRes, tplRes, catRes] = await Promise.all([
        getActivitySegments().catch(() => ({})),
        getComboList().catch(() => ({})),
        getPromoReleaseApps().catch(() => ({})),
        getPromoAddressList().catch(() => ({})),
        getPromoTemplateList().catch(() => ({})),
        getPromoCategoryList(2).catch(() => ({})),
    ])
    if (segRes.code === 0) segments.value = segRes.data || []
    if (comboRes.code === 0) {
        combos.value = (comboRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
    if (appRes.code === 0) {
        appOptions.value = (appRes.data?.list || []).map((a) => ({ label: a.appName, value: a.appId }))
    }
    if (addrRes.code === 0) {
        addressRaw.value = addrRes.data?.list || []
        // 子 tab 未激活时不挂载，先用父级拉到的全量回填角标（原型 ⑬）
        addressTotal.value = addressRaw.value.length
    }
    if (tplRes.code === 0) {
        templateRaw.value = tplRes.data?.list || []
        templateTotal.value = templateRaw.value.length
    }
    if (catRes.code === 0) {
        categoryOptions.value = (catRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
}

function resetForm() {
    form.id = undefined
    form.name = ''
    form.names = {}
    form.releaseArea = [1]
    form.countries = []
    form.releaseApps = []
    form.templateId = undefined
    form.categoryId = undefined
    form.timeRange = []
    form.popupInterval = 24
    form.priority = 0
    form.fallbackEnabled = 0
    form.remark = ''
    form.rules = []
    form.fallbackRules = []
    form.categories = []
}

function openCreate() {
    isEdit.value = false
    resetForm()
    drawerVisible.value = true
}

function mapRule(r) {
    return {
        unit: r.unit,
        segmentId: r.segmentId || '',
        contentMode: r.contentMode,
        comboId: r.comboId || undefined,
        packageIds: r.packageIds || [],
        categoryNames: r.categoryNames || [],
        addressId: r.addressId || undefined,
        sortOrder: r.sortOrder || 0,
    }
}

async function openEdit(row) {
    isEdit.value = true
    resetForm()
    drawerVisible.value = true
    const res = await getActivityStrategyV2Detail(row.id)
    if (res.code !== 0) return
    const d = res.data || {}
    form.id = d.id
    form.name = d.name || ''
    // 中文项兜底：老数据未存多语言时也要能回显主名
    const names = parseMultilingual(d.nameMultilingual)
    if (!names['1']) names['1'] = form.name
    form.names = names
    form.releaseArea = decodeReleaseArea(d.releaseArea)
    form.countries = d.countries || []
    form.releaseApps = d.releaseApps || []
    form.templateId = d.templateId || undefined
    form.categoryId = d.categoryId || undefined
    form.timeRange = d.startTime && d.endTime ? [d.startTime, d.endTime] : []
    form.popupInterval = d.popupInterval || 0
    form.priority = d.priority || 0
    form.fallbackEnabled = d.fallbackEnabled || 0
    form.remark = d.remark || ''
    form.categories = d.categories || []
    const rules = d.rules || []
    form.rules = rules.filter((r) => r.fallback !== 1).map(mapRule)
    form.fallbackRules = rules.filter((r) => r.fallback === 1).map(mapRule)
}

function buildRulePayload(rule, fallback) {
    return {
        unit: rule.unit,
        segmentId: fallback ? '' : (rule.segmentId || ''),
        fallback: fallback ? 1 : 0,
        contentMode: rule.contentMode,
        comboId: rule.contentMode === 1 ? Number(rule.comboId) || 0 : 0,
        packageIds: rule.contentMode === 2 ? (rule.packageIds || []) : [],
        categoryNames: rule.contentMode === 2 ? (rule.categoryNames || []) : [],
        addressId: Number(rule.addressId) || 0,
        sortOrder: rule.sortOrder || 0,
    }
}

async function handleSubmit() {
    if (!form.name.trim()) return message.warning('请输入策略名称')
    if (!form.templateId) return message.warning('请选择活动模版')
    if (!form.releaseArea.length && !form.countries.length) return message.warning('请至少选择一个投放单元')
    if (!form.timeRange || form.timeRange.length !== 2) return message.warning('请选择活动时间')
    if (!form.rules.length) return message.warning('请至少配置一条投放内容')
    if (form.rules.some((r) => !r.segmentId)) return message.warning('每条投放内容都需要选择用户分群')
    if (form.fallbackEnabled === 1) {
        const missing = unitOptions.value
            .map((u) => u.value)
            .filter((u) => !form.fallbackRules.some((r) => r.unit === u))
        if (missing.length) {
            return message.warning(`已开启未命中兜底，请为每个投放单元配置兜底内容（缺少：${missing.join('、')}）`)
        }
    }

    const ruleList = [
        ...form.rules.map((r) => buildRulePayload(r, false)),
        ...(form.fallbackEnabled === 1 ? form.fallbackRules.map((r) => buildRulePayload(r, true)) : []),
    ]
    const missingAddress = ruleList.find((r) => !r.addressId)
    if (missingAddress) return message.warning('每条投放内容都需要选择落地页地址')

    submitting.value = true
    try {
        const payload = {
            name: form.name.trim(),
            nameMultilingual: buildNameMultilingual(),
            releaseArea: form.releaseArea,
            countries: form.countries,
            releaseApps: form.releaseApps,
            templateId: form.templateId,
            categoryId: form.categoryId || 0,
            startTime: form.timeRange[0],
            endTime: form.timeRange[1],
            popupInterval: form.popupInterval || 0,
            priority: form.priority || 0,
            fallbackEnabled: form.fallbackEnabled,
            remark: form.remark,
            rules: ruleList,
            categories: form.categories || [],
        }
        const res = isEdit.value
            ? await updateActivityStrategyV2({ id: form.id, ...payload })
            : await addActivityStrategyV2(payload)
        if (res.code === 0) {
            message.success(isEdit.value ? '保存成功' : '创建成功')
            drawerVisible.value = false
            fetchList()
        }
    } catch {
        message.error('保存失败')
    } finally {
        submitting.value = false
    }
}

const statusActionMap = {
    1: [{ key: 'publish', label: '发布' }],
    2: [
        { key: 'pause', label: '暂停' },
        { key: 'end', label: '结束', danger: true },
    ],
    3: [
        { key: 'resume', label: '恢复' },
        { key: 'end', label: '结束', danger: true },
    ],
    4: [],
    5: [],
}

function statusActions(row) {
    return statusActionMap[row.status] || []
}

async function handleStatus(row, action) {
    const doChange = async () => {
        try {
            const res = await changeActivityStrategyV2Status(row.id, action)
            if (res.code === 0) {
                message.success('操作成功')
                fetchList()
            }
        } catch {
            message.error('操作失败')
        }
    }
    if (action === 'end') {
        modal.confirm({ title: '确认结束该活动？', content: '结束后不可恢复，C 端不再命中。', onOk: doChange })
        return
    }
    doChange()
}

function handleDelete(row) {
    modal.confirm({
        title: '确认删除该策略？',
        content: `策略「${row.name}」及其规则将被删除。`,
        onOk: async () => {
            try {
                const res = await deleteActivityStrategyV2(row.id)
                if (res.code === 0) {
                    message.success('删除成功')
                    fetchList()
                }
            } catch {
                message.error('删除失败')
            }
        },
    })
}

// 开启兜底需要在编辑抽屉中为每个单元配置兜底内容，列表仅支持关闭
function handleFallbackClose(row) {
    modal.confirm({
        title: '确认关闭兜底？',
        content: '关闭后该策略的兜底内容将被清除，未命中分群的用户将不展示活动。',
        onOk: async () => {
            try {
                const res = await setActivityFallback(row.id, { enabled: 0 })
                if (res.code === 0) {
                    message.success('已关闭兜底')
                    fetchList()
                }
            } catch {
                message.error('操作失败')
            }
        },
    })
}

// 后端 releaseArea 是 []byte，JSON 序列化后为 base64（如 "AQ==" 表示 [1]），
// 直接 .map() 会抛 "releaseArea.map is not a function" 导致整行渲染崩溃
function decodeReleaseArea(v) {
    if (Array.isArray(v)) return v
    if (typeof v === 'string' && v) {
        try {
            return Array.from(atob(v)).map(c => c.charCodeAt(0))
        } catch {
            return []
        }
    }
    return []
}

// 活动周期：秒级精度对运营无意义，整分时间去掉秒位（2026-11-23 00:00:00 → 2026-11-23 00:00）
function fmtPeriodTime(v) {
    const s = String(v || '').replace('T', ' ').trim()
    return s ? s.replace(/:00$/, '') : '-'
}

function unitsText(row) {
    const areas = decodeReleaseArea(row.releaseArea).map((a) => (a === 1 ? '国内' : '海外'))
    return [...areas, ...(row.countries || [])].join(' / ') || '-'
}

// 投放内容：后端摘要按「；」分隔，逐条渲染 chip（原型 ⑬）
function contentChips(row) {
    const brief = row.contentBrief || ''
    if (!brief || brief === '未配置内容') return []
    return brief.split('；').filter(Boolean)
}

onMounted(() => {
    loadOptions()
    fetchList()
})
</script>

<template>
    <div class="promo-page">
        <a-tabs v-model:active-key="activeTab" :items="tabItems" class="promo-tabs" @change="onTabChange">
            <template #contentRender="{ item }">
        <template v-if="item.key === 'strategy'">
        <a-card :bordered="false">
            <div class="filbar">
                <div class="filrow">
                    <span class="k">分类</span>
                    <div class="pillbar">
                        <button v-for="p in categoryPills" :key="p.id" type="button" class="pill"
                            :class="{ on: (filter.categoryId || 0) === p.id }"
                            @click="filter.categoryId = p.id">{{ p.name }} {{ p.count }}</button>
                    </div>
                </div>
                <div class="filrow" style="margin-top: 8px">
                    <a-input v-model:value="filter.keyword" placeholder="搜索活动名称 / 编号" allow-clear
                        style="width: 216px" />
                    <a-select v-model:value="filter.status" placeholder="全部状态" allow-clear
                        :options="ACTIVITY_STATUS_OPTIONS" style="width: 140px" @change="fetchList" />
                    <a-button @click="fetchList">
                        <template #icon><ReloadOutlined /></template>刷新
                    </a-button>
                    <span class="grow"></span>
                    <a-button @click="categoryDialogVisible = true">管理分类</a-button>
                    <a-button type="primary" @click="openCreate">
                        <template #icon><PlusOutlined /></template>添加活动
                    </a-button>
                </div>
            </div>

            <a-table :data-source="filteredList" :columns="columns" :loading="loading" row-key="id" bordered
                size="middle" :pagination="false" :scroll="{ x: 1350 }"
                :locale="{ emptyText: list.length ? '筛选无结果' : '暂无活动，点击「添加活动」开始配置' }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'name'">
                        <div>{{ record.name }}</div>
                        <div v-if="parseMultilingual(record.nameMultilingual)['2']" class="muted">
                            {{ parseMultilingual(record.nameMultilingual)['2'] }}
                        </div>
                        <a-tag v-if="record.categoryId" color="blue" style="margin-top: 2px">
                            {{ record.categoryName }}
                        </a-tag>
                        <span v-else class="muted">未分类</span>
                    </template>
                    <template v-else-if="column.key === 'apps'">
                        {{ (record.appNames || []).join('、') || '-' }}
                    </template>
                    <template v-else-if="column.key === 'units'">
                        {{ unitsText(record) }}
                    </template>
                    <template v-else-if="column.key === 'template'">
                        {{ record.templateName || '-' }}
                    </template>
                    <template v-else-if="column.key === 'time'">
                        <div class="period-line"><span class="period-tip">起</span>{{ fmtPeriodTime(record.startTime) }}</div>
                        <div class="period-line"><span class="period-tip">止</span>{{ fmtPeriodTime(record.endTime) }}</div>
                        <a-tag :color="statusMeta(ACTIVITY_STATUS_OPTIONS, record.status).color"
                            style="margin-top: 4px; margin-right: 0">
                            {{ statusMeta(ACTIVITY_STATUS_OPTIONS, record.status).label }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'content'">
                        <div v-if="contentChips(record).length" class="chip-wrap">
                            <a-tag v-for="(c, i) in contentChips(record)" :key="i" class="chip">{{ c }}</a-tag>
                        </div>
                        <span v-else class="muted">-</span>
                        <div class="muted" style="margin-top: 2px">
                            共 {{ record.ruleCount || 0 }} 份内容
                            <a-tag v-if="record.fallbackEnabled === 1" color="purple" style="margin-left: 4px">兜底</a-tag>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4" style="white-space: nowrap">
                            <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
                            <a-button v-for="act in statusActions(record)" :key="act.key" type="link" size="small"
                                :danger="act.danger" @click="handleStatus(record, act.key)">{{ act.label }}</a-button>
                            <a-button v-if="record.fallbackEnabled === 1" type="link" size="small"
                                @click="handleFallbackClose(record)">关闭兜底</a-button>
                            <a-button type="link" size="small" danger @click="handleDelete(record)">删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <a-drawer v-model:open="drawerVisible" :title="isEdit ? '编辑活动位策略' : '新建活动位策略'" :width="1180"
            :mask="{ closable: false }" destroy-on-close>
            <a-form :model="form" layout="vertical">
                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="活动名称（中文简体）" required>
                            <a-input v-model:value="form.name" placeholder="请输入活动名称" :maxlength="50" show-count />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="活动模版" required>
                            <a-select v-model:value="form.templateId" allow-clear show-search option-filter-prop="label"
                                :options="templateOptions" placeholder="请选择活动模版" style="width: 100%" />
                            <div v-if="templateHint" class="unit-hint">{{ templateHint }}</div>
                        </a-form-item>
                    </a-col>
                </a-row>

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
                                        :maxlength="50" size="small" :style="lang.rtl ? 'direction: rtl' : ''" />
                                </div>
                            </div>
                        </a-collapse-panel>
                    </a-collapse>
                </a-form-item>

                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="活动分类">
                            <a-select v-model:value="form.categoryId" allow-clear :options="categoryOptions"
                                placeholder="选填" style="width: 100%" />
                        </a-form-item>
                    </a-col>

                </a-row>

                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="投放区域">
                            <a-checkbox-group v-model:value="form.releaseArea" :options="AREA_OPTIONS" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="投放国家/地区（海外细化单元）">
                            <a-select v-model:value="form.countries" mode="multiple" allow-clear show-search
                                option-filter-prop="label" :options="COUNTRY_OPTIONS" placeholder="可留空只按区域投放"
                                style="width: 100%" />
                        </a-form-item>
                    </a-col>
                </a-row>

                <a-form-item label="投放应用">
                    <a-select v-model:value="form.releaseApps" mode="multiple" allow-clear show-search
                        option-filter-prop="label" :options="appOptions" placeholder="留空表示不限应用"
                        style="width: 100%" />
                </a-form-item>

                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="活动时间" required>
                            <a-range-picker v-model:value="timeValue" show-time style="width: 100%"
                                value-format="YYYY-MM-DD HH:mm:ss" :placeholder="['开始时间', '结束时间']" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="6">
                        <a-form-item label="弹窗间隔（小时）">
                            <a-input-number v-model:value="form.popupInterval" :min="0" style="width: 100%" />
                        </a-form-item>
                        <a-form-item>
                            <template #label>
                                <div class="inline-flex items-center">
                                    <span>优先级</span>
                                    <span class="ml-8" style="color: #909399; font-size: 12px">
                                        数字越大越优先，同一用户命中多个活动时按此排序
                                    </span>
                                </div>
                            </template>
                            <a-input-number v-model:value="form.priority" :min="0" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="6">
                        <a-form-item label="未命中兜底">
                            <a-switch v-model:value="form.fallbackEnabled" :checked-value="1" :un-checked-value="0" />
                        </a-form-item>
                    </a-col>
                </a-row>

                <a-form-item label="备注">
                    <a-textarea v-model:value="form.remark" :rows="2" :maxlength="200" placeholder="选填" />
                </a-form-item>

                <a-divider orientation="left">分群投放内容</a-divider>
                <RuleEditor v-model:rules="form.rules" v-model:categories="form.categories" :units="unitOptions"
                    :segments="segmentOpts" :combos="combos" :addresses="addressOptions" show-address combo-only />

                <template v-if="form.fallbackEnabled === 1">
                    <a-divider orientation="left">未命中兜底内容（覆盖所有分群）</a-divider>
                    <RuleEditor v-model:rules="form.fallbackRules" v-model:categories="form.categories"
                        :units="unitOptions" :combos="combos" :addresses="addressOptions" show-address combo-only
                        fallback-mode />
                </template>
            </a-form>

            <template #footer>
                <a-space>
                    <a-button @click="drawerVisible = false">取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="handleSubmit">保存</a-button>
                </a-space>
            </template>
        </a-drawer>
        </template>

                <AddressLib v-else-if="item.key === 'address'" v-model:filter="addressFilter"
                    v-model:total="addressTotal" />
                <TemplateLib v-else v-model:filter="templateFilter" v-model:total="templateTotal" />
            </template>
        </a-tabs>

        <PromoCategoryDialog v-model:show="categoryDialogVisible" :default-biz-type="2" @change="loadOptions" />
    </div>
</template>

<style scoped>
.promo-tabs :deep(.ant-tabs-nav) {
    margin-bottom: 12px;
}

.filbar {
    margin-bottom: 12px;
}

.filrow {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.filrow .k {
    color: #909399;
    font-size: 12px;
}

.pillbar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.pill {
    border: 1px solid #e4e7ed;
    background: #fff;
    border-radius: 12px;
    padding: 0 10px;
    height: 24px;
    line-height: 22px;
    font-size: 12px;
    color: #606266;
    cursor: pointer;
}

.pill.on {
    border-color: #409eff;
    color: #409eff;
    background: #ecf5ff;
}

.grow {
    flex: 1;
}

.toolbar {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;
}

.muted {
    color: #909399;
    font-size: 12px;
}

/* 活动周期：起止两行等宽数字对齐，避免日期长短不一 */
.period-line {
    color: #909399;
    font-size: 12px;
    line-height: 20px;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}

.period-tip {
    display: inline-block;
    width: 16px;
    color: #c0c4cc;
}

.chip-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.chip {
    max-width: 100%;
    margin: 0;
    overflow: hidden;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.unit-hint {
    margin-top: 4px;
    padding: 4px 8px;
    border-radius: 4px;
    background: #fdf6ec;
    color: #e6a23c;
    font-size: 12px;
    line-height: 1.5;
}
</style>
