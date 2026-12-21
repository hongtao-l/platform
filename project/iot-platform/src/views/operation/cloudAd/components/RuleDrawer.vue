<template>
    <a-drawer
        :open="open"
        :width="760"
        :title="isEdit ? '编辑规则' : '新增规则'"
        destroy-on-close
        @close="handleClose"
    >
        <a-form
            ref="formRef"
            :model="form"
            :rules="formRules"
            :label-col="{ span: 5 }"
            :wrapper-col="{ span: 19 }"
        >
            <a-form-item label="规则名称" name="name">
                <a-input
                    v-model:value="form.name"
                    :maxlength="64"
                    show-count
                    placeholder="1-64 个字符"
                />
            </a-form-item>

            <a-form-item label="广告位标识" name="locationKey">
                <a-input
                    v-model:value="form.locationKey"
                    :maxlength="64"
                    show-count
                    placeholder="请输入广告位标识（location_key），1-64 个字符"
                />
                <div class="field-hint">由业务自定义，用于标记该规则对应的广告位</div>
            </a-form-item>

            <a-form-item label="广告动作">
                <a-radio-group v-model:value="form.action">
                    <a-radio :value="1">展示广告</a-radio>
                    <a-radio :value="2">隐藏广告</a-radio>
                </a-radio-group>
            </a-form-item>

            <a-form-item label="优先级">
                <a-input-number
                    v-model:value="form.priority"
                    :min="0"
                    :max="2147483647"
                    :precision="0"
                    style="width: 220px"
                />
                <span class="field-hint">数值越大越优先命中</span>
            </a-form-item>

            <a-form-item label="注册日期">
                <a-radio-group v-model:value="form.registerDateMode">
                    <a-radio :value="0">全部</a-radio>
                    <a-radio :value="1">按日期区间</a-radio>
                </a-radio-group>
                <div v-if="form.registerDateMode === 1" class="field-block">
                    <a-date-picker
                        v-model:value="form.registerDateStart"
                        value-format="YYYY-MM-DD"
                        placeholder="开始日期"
                        style="width: 150px"
                    />
                    <span class="range-sep">~</span>
                    <a-date-picker
                        v-model:value="form.registerDateEnd"
                        value-format="YYYY-MM-DD"
                        placeholder="结束日期"
                        style="width: 150px"
                    />
                    <div class="field-hint">可只填一端，未填的一端不限制</div>
                </div>
            </a-form-item>

            <a-form-item label="注册相对天数">
                <a-radio-group v-model:value="form.registerDaysMode">
                    <a-radio :value="0">全部</a-radio>
                    <a-radio :value="1">按天数区间</a-radio>
                </a-radio-group>
                <div v-if="form.registerDaysMode === 1" class="field-block">
                    <a-input-number
                        v-model:value="form.registerDaysMin"
                        :min="0"
                        :max="99999"
                        :precision="0"
                        placeholder="下限"
                        style="width: 130px"
                    />
                    <span class="range-sep">~</span>
                    <a-input-number
                        v-model:value="form.registerDaysMax"
                        :min="0"
                        :max="99999"
                        :precision="0"
                        placeholder="上限"
                        style="width: 130px"
                    />
                    <span class="field-hint">天，未填的一端按不限处理</span>
                </div>
            </a-form-item>

            <a-form-item label="国家">
                <a-select
                    v-model:value="form.countries"
                    mode="multiple"
                    show-search
                    allow-clear
                    option-filter-prop="label"
                    :max-tag-count="6"
                    :options="countryOptions"
                    :loading="countryLoading"
                    placeholder="不选=全部国家"
                    style="width: 100%"
                />
                <div class="field-hint">已选 {{ form.countries.length }} 个 / 上限 200</div>
            </a-form-item>

            <a-form-item label="产品">
                <ProductMultiSelect
                    v-model="form.productIds"
                    :selected-options="productSelectedOptions"
                    placeholder="不选=全部产品，可搜索产品名称或ID"
                />
                <div class="field-hint">已选 {{ form.productIds.length }} 个 / 上限 200</div>
            </a-form-item>

            <a-form-item label="设备ID">
                <a-textarea
                    v-model:value="form.didsText"
                    :rows="4"
                    placeholder="每行一个设备ID，也支持逗号分隔；不填=全部设备"
                    @blur="normalizeDids"
                />
                <div class="field-hint">已填 {{ parsedDids.length }} 个 / 上限 500，单个不超过 64 字符</div>
            </a-form-item>

            <a-form-item label="用户ID">
                <a-textarea
                    v-model:value="form.userIdsText"
                    :rows="4"
                    placeholder="每行一个用户ID，也支持逗号分隔；不填=全部用户"
                    @blur="normalizeUserIds"
                />
                <div class="field-hint">已填 {{ parsedUserIds.length }} 个 / 上限 500，单个不超过 64 字符</div>
            </a-form-item>

            <a-form-item label="APP">
                <AppCascadeSelect
                    v-model="form.appGroups"
                    v-model:platform-type="platformType"
                    :options="appCascadeOptions"
                />
                <div class="field-hint">
                    不选=全部 APP；精确到 app_platform.app_id，已选 {{ selectedAppIds.length }} 个 / 上限 200
                </div>
            </a-form-item>

            <a-form-item label="展示频次">
                <a-radio-group v-model:value="form.frequencyType">
                    <a-radio :value="0">一直展示</a-radio>
                    <a-radio :value="1">限制频次</a-radio>
                </a-radio-group>
                <div v-if="form.frequencyType === 1" class="field-block">
                    <span class="field-text">每</span>
                    <a-input-number
                        v-model:value="form.frequencyDays"
                        :min="1"
                        :max="365"
                        :precision="0"
                        style="width: 110px"
                    />
                    <span class="field-text">天内最多展示</span>
                    <a-input-number
                        v-model:value="form.frequencyTimes"
                        :min="1"
                        :max="999"
                        :precision="0"
                        style="width: 110px"
                    />
                    <span class="field-text">次</span>
                </div>
            </a-form-item>

            <a-form-item label="启用状态">
                <a-radio-group v-model:value="form.status">
                    <a-radio :value="1">启用</a-radio>
                    <a-radio :value="0">停用</a-radio>
                </a-radio-group>
            </a-form-item>
        </a-form>

        <template #footer>
            <a-space :size="8">
                <a-button @click="handleClose">取消</a-button>
                <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { message } from 'antdv-next'
import { getRegionAreaList } from '@/api/common.js'
import { getAdStrategyAppOptions } from '@/api/ad/strategy.js'
import {
    createCloudAdRule,
    getCloudAdRuleDetail,
    updateCloudAdRule,
} from '@/api/operation/cloudAd.js'
import AppCascadeSelect from '@/views/ad/strategy/global/components/AppCascadeSelect.vue'
import ProductMultiSelect from './ProductMultiSelect.vue'

const props = defineProps({
    open: { type: Boolean, default: false },
    // 当前企业ID：规则的查询与保存都限定在该企业下
    companyId: { type: String, default: '' },
    // 列表行数据（编辑时用于产品名称回显，避免再查一次产品目录）
    rule: { type: Object, default: null },
})
const emit = defineEmits(['update:open', 'saved'])

const formRef = ref(null)
const saving = ref(false)
const isEdit = computed(() => !!form.value.id)

const form = ref(defaultForm())
const formRules = {
    name: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
    locationKey: [{ required: true, message: '请输入广告位标识', trigger: 'blur' }],
}

const countryOptions = ref([])
const countryLoading = ref(false)

const allAppGroups = ref([])
const platformType = ref(null)

const parsedDids = computed(() => parseText(form.value.didsText))
const parsedUserIds = computed(() => parseText(form.value.userIdsText))
const selectedAppIds = computed(() =>
    (form.value.appGroups || []).flatMap((g) => g.appIds || [])
)
// 编辑时列表行已带出产品名称，作为下拉回显兜底
const productSelectedOptions = computed(() => {
    const row = props.rule
    if (!row || row.id !== form.value.id) return []
    return (row.productIds || []).map((p) => ({ id: p.id, name: p.name }))
})

// 按平台类型过滤 APP 选项（不同平台类型的 app_id 不可混选）
const appCascadeOptions = computed(() => {
    if (platformType.value == null) return allAppGroups.value
    return allAppGroups.value
        .map((g) => ({
            ...g,
            platforms: (g.platforms || []).filter(
                (p) => Number(p.platformType) === Number(platformType.value)
            ),
        }))
        .filter((g) => g.platforms.length)
})

// appId → { appCode, appName, platformType }，用于把详情里的 appId 列表还原成分组树
const appIdMeta = computed(() => {
    const map = {}
    for (const g of allAppGroups.value || []) {
        for (const p of g.platforms || []) {
            map[p.appId] = { appCode: g.appCode, appName: g.appName, platformType: p.platformType }
        }
    }
    return map
})

function defaultForm() {
    return {
        id: undefined,
        version: 0,
        name: '',
        locationKey: '',
        action: 1,
        priority: 1,
        registerDateMode: 0,
        registerDateStart: '',
        registerDateEnd: '',
        registerDaysMode: 0,
        registerDaysMin: null,
        registerDaysMax: null,
        countries: [],
        productIds: [],
        didsText: '',
        userIdsText: '',
        appGroups: [],
        frequencyType: 0,
        frequencyDays: null,
        frequencyTimes: null,
        status: 1,
    }
}

function parseText(text) {
    const arr = String(text || '')
        .split(/[\s,，;；]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    return [...new Set(arr)]
}

function normalizeDids() {
    form.value.didsText = parseText(form.value.didsText).join('\n')
}

function normalizeUserIds() {
    form.value.userIdsText = parseText(form.value.userIdsText).join('\n')
}

async function loadCountries() {
    if (countryOptions.value.length) return
    countryLoading.value = true
    try {
        const res = await getRegionAreaList()
        if (res.code === 0) {
            countryOptions.value = (res.data || []).map((c) => ({ label: c.name, value: c.code }))
        }
    } finally {
        countryLoading.value = false
    }
}

async function loadAppGroups() {
    if (allAppGroups.value.length) return
    const res = await getAdStrategyAppOptions({})
    if (res.code === 0) {
        allAppGroups.value = res.data || []
    }
}

async function initForm() {
    form.value = defaultForm()
    platformType.value = null
    const row = props.rule
    if (!row?.id) {
        await Promise.all([loadCountries(), loadAppGroups()])
        return
    }

    await Promise.all([loadCountries(), loadAppGroups()])
    const res = await getCloudAdRuleDetail(row.id, props.companyId)
    if (res.code !== 0) return
    const d = res.data
    const f = defaultForm()
    f.id = d.id
    f.version = d.version
    f.name = d.name
    f.locationKey = d.locationKey || ''
    f.action = d.action
    f.priority = d.priority
    f.registerDateMode = d.registerDateStart || d.registerDateEnd ? 1 : 0
    f.registerDateStart = d.registerDateStart || ''
    f.registerDateEnd = d.registerDateEnd || ''
    f.registerDaysMode = d.registerDaysMin >= 0 || d.registerDaysMax >= 0 ? 1 : 0
    f.registerDaysMin = d.registerDaysMin >= 0 ? d.registerDaysMin : null
    f.registerDaysMax = d.registerDaysMax >= 0 ? d.registerDaysMax : null
    f.countries = d.countries || []
    f.productIds = d.productIds || []
    f.didsText = (d.dids || []).join('\n')
    f.userIdsText = (d.userIds || []).join('\n')
    f.frequencyType = d.frequencyType
    f.frequencyDays = d.frequencyDays || null
    f.frequencyTimes = d.frequencyTimes || null
    f.status = d.status
    f.appGroups = buildAppGroups(d.appIds || [])
    form.value = f
}

function buildAppGroups(appIds) {
    const map = appIdMeta.value
    const byApp = {}
    let firstPlatformType = null
    for (const appId of appIds) {
        const meta = map[appId]
        if (!meta) continue
        if (firstPlatformType == null && meta.platformType) {
            firstPlatformType = Number(meta.platformType)
        }
        if (!byApp[meta.appCode]) {
            byApp[meta.appCode] = { appCode: meta.appCode, appName: meta.appName, appIds: [] }
        }
        byApp[meta.appCode].appIds.push(appId)
    }
    platformType.value = firstPlatformType
    return Object.values(byApp)
}

function validateCount(list, limit, label) {
    if (list.length > limit) {
        message.warning(`${label}最多 ${limit} 个`)
        return false
    }
    const invalid = list.find((s) => s.length > 64)
    if (invalid) {
        message.warning(`${label}「${invalid}」超过 64 个字符`)
        return false
    }
    return true
}

function buildPayload() {
    const f = form.value
    const dids = parseText(f.didsText)
    const userIds = parseText(f.userIdsText)
    if (!validateCount(f.countries, 200, '国家')) return null
    if (!validateCount(f.productIds, 200, '产品')) return null
    if (!validateCount(selectedAppIds.value, 200, 'APP')) return null
    if (!validateCount(dids, 500, '设备ID')) return null
    if (!validateCount(userIds, 500, '用户ID')) return null

    if (f.registerDateMode === 1 && !f.registerDateStart && !f.registerDateEnd) {
        message.warning('请至少填写一个注册日期')
        return null
    }
    let daysMin = 0
    let daysMax = 0
    if (f.registerDaysMode === 1) {
        daysMin = f.registerDaysMin ?? 0
        daysMax = f.registerDaysMax ?? 99999
        if (daysMin > daysMax) {
            message.warning('注册相对天数下限不能大于上限')
            return null
        }
    }
    if (f.frequencyType === 1) {
        if (!f.frequencyDays || !f.frequencyTimes) {
            message.warning('请填写完整的展示频次')
            return null
        }
    }

    return {
        id: f.id,
        version: f.version,
        companyId: props.companyId,
        locationKey: f.locationKey.trim(),
        name: f.name.trim(),
        action: f.action,
        priority: f.priority,
        registerDateMode: f.registerDateMode,
        registerDateStart: f.registerDateMode === 1 ? f.registerDateStart || '' : '',
        registerDateEnd: f.registerDateMode === 1 ? f.registerDateEnd || '' : '',
        registerDaysMode: f.registerDaysMode,
        registerDaysMin: daysMin,
        registerDaysMax: daysMax,
        countries: f.countries,
        productIds: f.productIds,
        dids,
        appIds: selectedAppIds.value,
        userIds,
        frequencyType: f.frequencyType,
        frequencyDays: f.frequencyType === 1 ? f.frequencyDays : 0,
        frequencyTimes: f.frequencyType === 1 ? f.frequencyTimes : 0,
        status: f.status,
    }
}

async function handleSave() {
    if (!formRef.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    const payload = buildPayload()
    if (!payload) return

    saving.value = true
    try {
        const api = isEdit.value ? updateCloudAdRule : createCloudAdRule
        const res = await api(payload)
        if (res.code === 0) {
            message.success(isEdit.value ? '保存成功' : '新增成功')
            emit('saved')
            handleClose()
        } else if (res.code === 41202) {
            // 乐观锁冲突：回读最新数据，避免基于旧快照反复覆盖
            await initForm()
        }
    } finally {
        saving.value = false
    }
}

function handleClose() {
    emit('update:open', false)
}

watch(
    () => props.open,
    (val) => {
        if (val) initForm()
    }
)
</script>

<style scoped>
.field-hint {
    margin-left: 8px;
    color: #909399;
    font-size: 12px;
}
.field-block {
    margin-top: 8px;
}
.range-sep {
    margin: 0 8px;
    color: #909399;
}
.field-text {
    margin: 0 6px;
}
</style>
