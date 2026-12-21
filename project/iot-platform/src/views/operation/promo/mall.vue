<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import {
    getMallStrategyV2List,
    getMallStrategyV2Detail,
    addMallStrategyV2,
    updateMallStrategyV2,
    deleteMallStrategyV2,
    changeMallStrategyV2Status,
    getComboList,
    getPromoReleaseApps,
} from '@/api/operation/promo.js'
import { getActivitySegments } from '@/api/operation/activity.js'
import RuleEditor from './components/RuleEditor.vue'
import {
    AREA_OPTIONS,
    COUNTRY_OPTIONS,
    MALL_STATUS_OPTIONS,
    statusMeta,
    buildUnitOptions,
    unitLabel,
    fmtTime,
    segmentOptions,
} from './constants.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const list = ref([])
const filter = reactive({ keyword: '', status: undefined })

const segments = ref([])
const combos = ref([])
const appOptions = ref([])

const drawerVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref()
const form = reactive({
    id: undefined,
    name: '',
    isDefault: 0,
    releaseArea: [1],
    countries: [],
    releaseApps: [],
    remark: '',
    rules: [],
    // 策略私有目标分类：[{ name, packageIds }]（原型 ⑲）
    categories: [],
})

const unitOptions = computed(() => buildUnitOptions(form.releaseArea, form.countries))
const segmentOpts = computed(() => segmentOptions(segments.value))

const columns = [
    { key: 'strategyNo', title: '策略编号', dataIndex: 'strategyNo', width: 170 },
    { key: 'name', title: '策略名称', width: 200 },
    { key: 'units', title: '投放单元', width: 170 },
    { key: 'apps', title: '投放应用', width: 180 },
    { key: 'content', title: '投放内容', width: 200 },
    { key: 'status', title: '状态', width: 100 },
    { key: 'createdAt', title: '创建时间', width: 160 },
    { key: 'action', title: '操作', width: 230, fixed: 'right' },
]

// 默认策略系统内置且唯一，已存在时不再提供新建入口
const hasDefault = computed(() => list.value.some((d) => d.isDefault === 1))

async function fetchList() {
    loading.value = true
    try {
        const res = await getMallStrategyV2List({
            keyword: filter.keyword || undefined,
            status: filter.status || undefined,
        })
        if (res.code === 0) {
            // 原型 ⑪：默认策略常驻置顶
            const rows = res.data?.list || []
            list.value = [...rows].sort((a, b) => (b.isDefault || 0) - (a.isDefault || 0))
        }
    } catch {
        message.error('获取商城位策略失败')
    } finally {
        loading.value = false
    }
}

async function loadOptions() {
    const [segRes, comboRes, appRes] = await Promise.all([
        getActivitySegments().catch(() => ({})),
        getComboList().catch(() => ({})),
        getPromoReleaseApps().catch(() => ({})),
    ])
    if (segRes.code === 0) segments.value = segRes.data || []
    if (comboRes.code === 0) {
        combos.value = (comboRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
    if (appRes.code === 0) {
        appOptions.value = (appRes.data?.list || []).map((a) => ({ label: a.appName, value: a.appId }))
    }
}

function resetForm() {
    form.id = undefined
    form.name = ''
    form.isDefault = 0
    form.releaseArea = [1]
    form.countries = []
    form.releaseApps = []
    form.remark = ''
    form.rules = []
    form.categories = []
}

function openCreate(defaultFlag = 0) {
    isEdit.value = false
    resetForm()
    form.isDefault = defaultFlag
    drawerVisible.value = true
}

async function openEdit(row) {
    isEdit.value = true
    resetForm()
    drawerVisible.value = true
    const res = await getMallStrategyV2Detail(row.id)
    if (res.code === 0) {
        const d = res.data || {}
        form.id = d.id
        form.name = d.name || ''
        form.isDefault = d.isDefault || 0
        form.releaseArea = d.releaseArea || []
        form.countries = d.countries || []
        form.releaseApps = d.releaseApps || []
        form.remark = d.remark || ''
        form.categories = d.categories || []
        form.rules = (d.rules || []).map((r) => ({
            unit: r.unit,
            segmentId: r.segmentId || '',
            contentMode: r.contentMode,
            comboId: r.comboId || undefined,
            packageIds: r.packageIds || [],
            categoryNames: r.categoryNames || [],
            sortOrder: r.sortOrder || 0,
        }))
    }
}

function buildRulesPayload() {
    return (form.rules || []).map((r) => ({
        unit: r.unit,
        segmentId: form.isDefault === 1 ? '' : (r.segmentId || ''),
        contentMode: r.contentMode,
        comboId: r.contentMode === 1 ? Number(r.comboId) || 0 : 0,
        packageIds: r.contentMode === 2 ? (r.packageIds || []) : [],
        categoryNames: r.contentMode === 2 ? (r.categoryNames || []) : [],
        sortOrder: r.sortOrder || 0,
    }))
}

async function handleSubmit() {
    if (!form.name.trim()) {
        message.warning('请输入策略名称')
        return
    }
    if (!form.releaseArea.length && !form.countries.length) {
        message.warning('请至少选择一个投放单元')
        return
    }
    if (!form.rules.length) {
        message.warning('请至少配置一条投放内容')
        return
    }
    // 原型 ⑪：用户分群多选且必选（默认策略为全部分群兜底，不需要分群）
    if (form.isDefault !== 1 && form.rules.some((r) => !r.segmentId)) {
        message.warning('每条投放内容都需要选择用户分群')
        return
    }
    submitting.value = true
    try {
        const payload = {
            name: form.name.trim(),
            isDefault: form.isDefault,
            releaseArea: form.releaseArea,
            countries: form.countries,
            releaseApps: form.isDefault === 1 ? [] : form.releaseApps,
            remark: form.remark,
            rules: buildRulesPayload(),
            categories: form.categories || [],
        }
        const res = isEdit.value
            ? await updateMallStrategyV2({ id: form.id, ...payload })
            : await addMallStrategyV2(payload)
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
    1: [{ key: 'publish', label: '发布', type: 'primary' }],
    2: [
        { key: 'pause', label: '暂停' },
        { key: 'end', label: '结束', danger: true },
    ],
    3: [
        { key: 'resume', label: '恢复', type: 'primary' },
        { key: 'end', label: '结束', danger: true },
    ],
    4: [],
}

function statusActions(row) {
    // 原型 ⑪：默认策略由系统内置，不可停用 / 不可结束
    if (row.isDefault === 1) return []
    return statusActionMap[row.status] || []
}

async function handleStatus(row, action) {
    const doChange = async () => {
        try {
            const res = await changeMallStrategyV2Status(row.id, action)
            if (res.code === 0) {
                message.success('操作成功')
                fetchList()
            }
        } catch {
            message.error('操作失败')
        }
    }
    if (action === 'end') {
        modal.confirm({
            title: '确认结束该策略？',
            content: '结束后不可再恢复，C 端将不再命中该策略。',
            onOk: doChange,
        })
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
                const res = await deleteMallStrategyV2(row.id)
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

function unitsText(row) {
    const areas = (row.releaseArea || []).map((a) => (a === 1 ? '国内' : '海外'))
    return [...areas, ...(row.countries || [])].join(' / ') || '-'
}

onMounted(() => {
    loadOptions()
    fetchList()
})
</script>

<template>
    <div class="promo-page">
        <a-card :bordered="false">
            <div class="toolbar">
                <a-space>
                    <a-input v-model:value="filter.keyword" placeholder="策略名称 / 编号" allow-clear
                        style="width: 220px" @keyup.enter="fetchList" />
                    <a-select v-model:value="filter.status" placeholder="全部状态" allow-clear
                        :options="MALL_STATUS_OPTIONS" style="width: 140px" @change="fetchList" />
                    <a-button type="primary" @click="fetchList">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button @click="fetchList">
                        <template #icon><ReloadOutlined /></template>刷新
                    </a-button>
                </a-space>
                <a-space>
                    <a-button type="primary" @click="openCreate(0)">
                        <template #icon><PlusOutlined /></template>新建策略
                    </a-button>
                    <a-button v-if="!hasDefault" @click="openCreate(1)">
                        <template #icon><PlusOutlined /></template>新建默认策略
                    </a-button>
                </a-space>
            </div>

            <a-table :data-source="list" :columns="columns" :loading="loading" row-key="id" bordered
                size="middle" :pagination="false" :scroll="{ x: 1400 }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'name'">
                        <a-space>
                            <span>{{ record.name }}</span>
                            <a-tag v-if="record.isDefault === 1" color="blue">默认</a-tag>
                        </a-space>
                    </template>
                    <template v-else-if="column.key === 'units'">
                        {{ unitsText(record) }}
                    </template>
                    <template v-else-if="column.key === 'apps'">
                        <span v-if="record.isDefault === 1" class="muted">不限（默认承接）</span>
                        <span v-else>{{ (record.appNames || []).join('、') || '-' }}</span>
                    </template>
                    <template v-else-if="column.key === 'content'">
                        <div>{{ record.contentBrief || '-' }}</div>
                        <div class="muted">共 {{ record.ruleCount || 0 }} 份内容</div>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="statusMeta(MALL_STATUS_OPTIONS, record.status).color">
                            {{ statusMeta(MALL_STATUS_OPTIONS, record.status).label }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ fmtTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
                            <a-button v-for="act in statusActions(record)" :key="act.key" type="link" size="small"
                                :danger="act.danger" @click="handleStatus(record, act.key)">{{ act.label }}</a-button>
                            <a-button v-if="record.isDefault !== 1" type="link" size="small" danger
                                @click="handleDelete(record)">删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <a-drawer v-model:open="drawerVisible" :title="isEdit ? '编辑商城位策略' : '新建商城位策略'" :size="880"
            :mask="{ closable: false }" destroy-on-close>
            <a-form ref="formRef" :model="form" layout="vertical">
                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="策略名称" required>
                            <a-input v-model:value="form.name" placeholder="请输入策略名称" :maxlength="50" show-count
                                :disabled="form.isDefault === 1" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="策略类型">
                            <a-radio-group v-model:value="form.isDefault" :disabled="isEdit">
                                <a-radio :value="0">普通策略（按分群投放）</a-radio>
                                <a-radio :value="1">默认策略（承接未命中）</a-radio>
                            </a-radio-group>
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

                <a-form-item v-if="form.isDefault !== 1" label="投放应用">
                    <a-select v-model:value="form.releaseApps" mode="multiple" allow-clear show-search
                        option-filter-prop="label" :options="appOptions" placeholder="留空表示不限应用"
                        style="width: 100%" />
                </a-form-item>

                <a-form-item label="备注">
                    <a-textarea v-model:value="form.remark" :rows="2" :maxlength="200" placeholder="选填" />
                </a-form-item>

                <a-divider orientation="left">投放内容</a-divider>
                <RuleEditor v-model:rules="form.rules" v-model:categories="form.categories" :units="unitOptions"
                    :segments="segmentOpts" :combos="combos" :fallback-mode="form.isDefault === 1" />
            </a-form>

            <template #footer>
                <a-space>
                    <a-button @click="drawerVisible = false">取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="handleSubmit">保存</a-button>
                </a-space>
            </template>
        </a-drawer>
    </div>
</template>

<style scoped>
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
</style>
