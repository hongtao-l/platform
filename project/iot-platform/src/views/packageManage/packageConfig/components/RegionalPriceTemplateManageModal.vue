<script setup>
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@antdv-next/icons'
import { addRegionalPriceTemplate, updateRegionalPriceTemplate, deleteRegionalPriceTemplate } from '@/api/packages/package.js'
import { getRegionAreaList } from '@/api/common.js'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    // 页面级共享模板库（与套餐抽屉同源）
    templates: { type: Array, default: () => [] },
})
const emit = defineEmits(['changed'])

// 国家/地区列表（与抽屉同源接口）
const countryList = ref([])

// 新增 / 编辑子弹窗
const formShow = ref(false)
const formRef = ref()
const submitting = ref(false)
const editingId = ref(null)
const form = reactive({
    name: '',
    pricingType: undefined, // nonSub | sub
    defaultPriceUsd: undefined, // 分
    overrides: [], // [{ __key, countryCode, priceUsd(分) }]
})

const pricingTypeOptions = [
    { label: '非订阅', value: 'nonSub' },
    { label: '订阅', value: 'sub' },
]

const formRules = {
    name: [
        { required: true, message: '请输入模板名称', trigger: 'blur' },
        { max: 64, message: '模板名称过长', trigger: 'blur' },
    ],
    pricingType: [{ required: true, message: '请选择定价类型', trigger: 'change' }],
}

const overrideColumns = [
    { key: 'countryCode', title: '国家/地区', dataIndex: 'countryCode' },
    { key: 'priceUsd', title: '售价（$）', dataIndex: 'priceUsd', width: 180 },
    { key: 'action', title: '操作', width: 100 },
]

function fen2yuan(v) {
    return (v === undefined || v === null) ? undefined : Number((Number(v) / 100).toFixed(2))
}
function yuan2fen(v) {
    return (v === undefined || v === null || v === '') ? undefined : Math.round(Number(v) * 100)
}

function countrySelectOptions(record) {
    const used = new Set((form.overrides || []).map(r => r.countryCode).filter(Boolean))
    used.delete(record.countryCode)
    return countryList.value.map(c => ({ label: c.name, value: c.code, disabled: used.has(c.code) }))
}
function filterCountry(input, option) {
    return (option?.label || '').toLowerCase().includes(input.toLowerCase())
}

function addOverride() {
    form.overrides.push({ __key: `${Date.now()}-${form.overrides.length}`, countryCode: '', priceUsd: undefined })
}
function removeOverride(record) {
    const idx = form.overrides.indexOf(record)
    if (idx > -1) form.overrides.splice(idx, 1)
}
function handleOverrideCountryChange(record, value) {
    const dup = form.overrides.some(r => r !== record && r.countryCode && r.countryCode === value)
    if (dup) {
        message.warning('该国家已添加')
        record.countryCode = ''
    }
}

async function loadCountryList() {
    try {
        const res = await getRegionAreaList()
        if (res.code === 0) countryList.value = res.data || []
    } catch { /* ignore */ }
}

function resetForm() {
    editingId.value = null
    form.name = ''
    form.pricingType = undefined
    form.defaultPriceUsd = undefined
    form.overrides = []
    formRef.value?.clearValidate()
}

function openCreate() {
    resetForm()
    formShow.value = true
}

function openEdit(row) {
    editingId.value = row.id
    form.name = row.name
    form.pricingType = row.pricingType
    form.defaultPriceUsd = row.regionalPricing?.defaultPriceUsd ?? undefined
    form.overrides = (row.regionalPricing?.overrides || []).map((o, i) => ({
        __key: `${Date.now()}-${i}`,
        countryCode: o.countryCode || '',
        priceUsd: o.priceUsd,
    }))
    formShow.value = true
}

// 提交前校验（沿用套餐内区域定价规则）
function validateForm() {
    const name = form.name.trim()
    // 重名校验（编辑排除自身）
    const dup = props.templates.some(t => t.name === name && Number(t.id) !== Number(editingId.value))
    if (dup) {
        message.warning('模板名称已存在')
        return false
    }
    // 海外默认价与国家覆盖至少配置一项
    if (!(Number(form.defaultPriceUsd) > 0) && !(form.overrides || []).length) {
        message.warning('海外默认价与国家覆盖至少配置一项')
        return false
    }
    const codes = []
    for (const row of form.overrides || []) {
        if (!row.countryCode) { message.warning('请选择国家/地区'); return false }
        if (!(Number(row.priceUsd) > 0)) { message.warning('国家覆盖价必须大于0'); return false }
        if (codes.includes(row.countryCode)) { message.warning('该国家已添加'); return false }
        codes.push(row.countryCode)
    }
    return true
}

async function handleSubmit() {
    await formRef.value?.validate()
    if (!validateForm()) return
    submitting.value = true
    try {
        const payload = {
            name: form.name.trim(),
            pricingType: form.pricingType,
            regionalPricing: {
                defaultPriceUsd: Number(form.defaultPriceUsd) || 0,
                overrides: (form.overrides || []).map(r => ({
                    countryCode: r.countryCode,
                    priceUsd: Number(r.priceUsd) || 0,
                })),
            },
        }
        const isEdit = !!editingId.value
        const res = isEdit
            ? await updateRegionalPriceTemplate({ ...payload, id: editingId.value })
            : await addRegionalPriceTemplate(payload)
        if (res.code === 0) {
            message.success(isEdit ? '保存成功' : '新增成功')
            formShow.value = false
            emit('changed')
        }
    } finally {
        submitting.value = false
    }
}

function handleDelete(row) {
    modal.confirm({
        title: '删除模板',
        content: '确定删除该模板？删除后不影响已使用该模板的套餐定价。',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deleteRegionalPriceTemplate(row.id)
            if (res.code === 0) {
                message.success('删除成功')
                emit('changed')
            }
        },
    })
}

function handleOpen() {
    resetForm()
    loadCountryList()
}

watch(show, (val) => {
    if (val) handleOpen()
})

const columns = [
    { title: '模板名称', key: 'name', width: 200 },
    { title: '海外默认价（$）', key: 'defaultPriceUsd', width: 140 },
    { title: '国家覆盖', key: 'overrides', width: 160 },
    { title: '操作', key: 'action', width: 140, align: 'center' },
]
</script>

<template>
    <a-modal v-model:open="show" title="区域定价模板管理" :width="820" :footer="null"
        :mask="{ closable: false }" destroy-on-hidden>
        <div class="mb-16">
            <a-button type="primary" @click="openCreate">
                <template #icon><PlusOutlined /></template>新增模板
            </a-button>
        </div>

        <a-table :data-source="templates" :columns="columns" bordered row-key="id"
            :pagination="false" :scroll="{ x: 640 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'name'">
                    {{ record.name }}
                </template>
                <template v-else-if="column.key === 'defaultPriceUsd'">
                    <span v-if="Number(record.regionalPricing?.defaultPriceUsd) > 0">
                        ${{ fen2yuan(record.regionalPricing.defaultPriceUsd) }}
                    </span>
                    <span v-else class="text-secondary">未配置</span>
                </template>
                <template v-else-if="column.key === 'overrides'">
                    <a-tooltip v-if="(record.regionalPricing?.overrides || []).length">
                        <template #title>
                            <div v-for="o in record.regionalPricing.overrides" :key="o.countryCode">
                                {{ o.countryCode }} · ${{ fen2yuan(o.priceUsd) }}
                            </div>
                        </template>
                        <span>{{ (record.regionalPricing.overrides || []).length }} 国</span>
                    </a-tooltip>
                    <span v-else class="text-secondary">未配置</span>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button type="link" size="small" class="p-0" @click="openEdit(record)">
                            <template #icon><EditOutlined /></template>编辑
                        </a-button>
                        <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">
                            <template #icon><DeleteOutlined /></template>删除
                        </a-button>
                    </a-space>
                </template>
            </template>
            <template #emptyText>
                <a-empty description="暂无模板，点击「新增模板」创建" />
            </template>
        </a-table>

        <div class="text-secondary mt-12">
            模板用于一键填充；修改或删除模板不会改变已保存套餐的定价。
        </div>

        <!-- 新增 / 编辑子弹窗 -->
        <a-modal v-model:open="formShow" :title="editingId ? '编辑模板' : '新增模板'" :width="640"
            :mask="{ closable: false }" :confirm-loading="submitting" ok-text="确定" cancel-text="取消"
            destroy-on-hidden @ok="handleSubmit">
            <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical">
                <a-form-item label="模板名称" name="name">
                    <a-input v-model:value="form.name" placeholder="请输入模板名称" :maxlength="64" show-count />
                </a-form-item>
                <a-form-item label="定价类型" name="pricingType">
                    <a-radio-group v-model:value="form.pricingType" :options="pricingTypeOptions" />
                </a-form-item>
                <a-form-item label="海外默认价（$）">
                    <a-input-number :value="fen2yuan(form.defaultPriceUsd)" :min="0" :precision="2"
                        :controls="false" placeholder="0.00" style="width: 220px"
                        @change="(v) => { form.defaultPriceUsd = yuan2fen(v) }" />
                </a-form-item>
                <div class="regional-override-header">
                    <span class="font-600">国家/地区覆盖</span>
                    <a-button type="link" @click="addOverride">
                        <template #icon><PlusOutlined /></template>添加国家
                    </a-button>
                </div>
                <a-table :data-source="form.overrides" :columns="overrideColumns" :pagination="false"
                    row-key="__key" size="small">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'countryCode'">
                            <a-select v-model:value="record.countryCode" :options="countrySelectOptions(record)"
                                :filter-option="filterCountry" show-search placeholder="请选择国家/地区"
                                style="width: 100%" @change="(v) => handleOverrideCountryChange(record, v)" />
                        </template>
                        <template v-else-if="column.key === 'priceUsd'">
                            <a-input-number :value="fen2yuan(record.priceUsd)" :min="0" :precision="2"
                                :controls="false" placeholder="0.00" style="width: 100%"
                                @change="(v) => { record.priceUsd = yuan2fen(v) }" />
                        </template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" danger @click="removeOverride(record)">
                                <template #icon><DeleteOutlined /></template>删除
                            </a-button>
                        </template>
                    </template>
                    <template #emptyText>
                        <span class="text-secondary">未配置国家覆盖时，海外统一按上方默认价售卖</span>
                    </template>
                </a-table>
            </a-form>
        </a-modal>
    </a-modal>
</template>

<style scoped>
.regional-override-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}
.text-secondary {
    color: #909399;
}
.mt-12 {
    margin-top: 12px;
}
</style>
