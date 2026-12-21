<script setup>
import { computed, ref, reactive, watch, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined } from '@antdv-next/icons'
import {
    getPromoTemplateList,
    getPromoTemplateDetail,
    addPromoTemplate,
    updatePromoTemplate,
    deletePromoTemplate,
    getPromoCategoryList,
} from '@/api/operation/promo.js'
import { COUNTRY_OPTIONS, fmtTime, unitLabel } from './constants.js'
import PromoCategoryDialog from './components/PromoCategoryDialog.vue'
import PromoTemplatePreview from './components/PromoTemplatePreview.vue'
import UploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import UploadImage from '@/components/upload/uploadImage.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const list = ref([])
const categoryOptions = ref([])
const categoryDialogVisible = ref(false)

// 原型为同页视图切换（模版库 ↔ 新建/编辑），不是抽屉
const viewMode = ref('list')
const isEdit = ref(false)
const submitting = ref(false)

// 筛选状态由活动位页持有，切 tab 回来不丢
const filter = defineModel('filter', { default: () => ({ keyword: '', categoryId: 0 }) })
// 总条数回传父组件，用于 tab 数量角标（原型 ⑬）
const total = defineModel('total', { default: 0 })

// 素材语义：背景图 bg / 宣传页图 promo / 按钮图 btn（兼容旧键 backdrop/icon/floatBtn）
const form = reactive({
    id: undefined,
    name: '',
    categoryId: undefined,
    platform: 0,
    status: 1,
    sort: 0,
    remark: '',
    units: { domestic: false, overseas: false },
    countries: [],
    assets: {},
})

const unitKeys = computed(() => {
    const keys = []
    if (form.units.domestic) keys.push('domestic')
    if (form.units.overseas) keys.push('overseas')
    form.countries.forEach((c) => keys.push(c))
    return keys
})

// 宣传页图允许多张：内部统一按字符串数组维护，单图即长度为 1 的数组
function promoToArray(v) {
    if (Array.isArray(v)) return v.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim())
    if (typeof v === 'string' && v.trim()) return [v.trim()]
    return []
}

const emptyAsset = () => ({ bg: '', promo: [], btn: '' })

watch(unitKeys, (keys) => {
    keys.forEach((u) => {
        if (!form.assets[u]) form.assets[u] = emptyAsset()
    })
}, { immediate: true })

// 编辑态预览：素材直接交给预览组件解析
const previewVisible = ref(false)
const previewData = computed(() => form.assets)

function handlePreview() {
    if (!unitKeys.value.length) return message.warning('请先勾选覆盖的投放单元')
    previewVisible.value = true
}

// 列表行预览：行数据的 assets 是 JSON 字符串
const rowPreviewVisible = ref(false)
const rowPreviewAssets = ref({})

function handleRowPreview(record) {
    rowPreviewAssets.value = record.assets || {}
    rowPreviewVisible.value = true
}

const categoryPills = computed(() => {
    const counts = new Map()
    list.value.forEach((t) => {
        const key = t.categoryId || 0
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

const filteredList = computed(() => {
    const kw = (filter.value.keyword || '').trim().toLowerCase()
    return list.value.filter((t) => {
        const cid = t.categoryId || 0
        const hitCat = !filter.value.categoryId
            || (filter.value.categoryId === -1 ? cid === 0 : cid === filter.value.categoryId)
        if (!hitCat) return false
        if (!kw) return true
        return `${t.name || ''} ${t.id || ''}`.toLowerCase().includes(kw)
    })
})

const columns = [
    { key: 'name', title: '模版名称 / 分类', width: 200 },
    { key: 'bg', title: '背景图', width: 210 },
    { key: 'promo', title: '宣传页图', width: 210 },
    { key: 'btn', title: '按钮图', width: 210 },
    { key: 'updatedAt', title: '更新时间', width: 160 },
    { key: 'action', title: '操作', width: 160, fixed: 'right' },
]

async function fetchList() {
    loading.value = true
    try {
        const res = await getPromoTemplateList()
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = list.value.length
        }
    } catch {
        message.error('获取模版列表失败')
    } finally {
        loading.value = false
    }
}

async function loadOptions() {
    const catRes = await getPromoCategoryList(4).catch(() => ({}))
    if (catRes.code === 0) {
        categoryOptions.value = (catRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
}

function resetForm() {
    form.id = undefined
    form.name = ''
    form.categoryId = undefined
    form.platform = 0
    form.status = 1
    form.sort = 0
    form.remark = ''
    form.units = { domestic: false, overseas: false }
    form.countries = []
    form.assets = {}
}

// 抽屉内「管理分类」入口：新建后自动回填到当前表单（原型 ⑭）
const drawerCategoryVisible = ref(false)

async function onDrawerCategoryChange(created) {
    await loadOptions()
    if (created?.id) form.categoryId = created.id
}

function openCreate() {
    isEdit.value = false
    resetForm()
    viewMode.value = 'edit'
}

function goBackList() {
    viewMode.value = 'list'
}

function normalizeAsset(o) {
    return {
        bg: o?.bg || o?.backdrop || '',
        // 历史数据 promo 是单图字符串，新数据可能是数组
        promo: promoToArray(o?.promo ?? o?.icon),
        btn: o?.btn || o?.floatBtn || '',
    }
}

function applyAssets(raw) {
    let obj = {}
    try { obj = raw ? JSON.parse(raw) : {} } catch { obj = {} }
    const assets = {}
    Object.keys(obj).forEach((unit) => { assets[unit] = normalizeAsset(obj[unit]) })
    form.assets = assets
    form.units = { domestic: !!obj.domestic, overseas: !!obj.overseas }
    form.countries = Object.keys(obj).filter((k) => k !== 'domestic' && k !== 'overseas')
}

async function openEdit(row) {
    isEdit.value = true
    resetForm()
    viewMode.value = 'edit'
    const res = await getPromoTemplateDetail(row.id)
    if (res.code !== 0) return
    const d = res.data || {}
    form.id = d.id
    form.name = d.name || ''
    form.categoryId = d.categoryId || undefined
    form.platform = d.platform || 0
    form.status = d.status ?? 1
    form.sort = d.sort || 0
    form.remark = d.remark || ''
    applyAssets(d.assets)
}

const ASSET_LABEL = { bg: '背景图', promo: '宣传页图', btn: '按钮图' }

// 原型「填充示例素材」：仅用于快速预览布局，正式素材仍需逐个上传
const SAMPLE_ASSETS = {
    bg: '/default-enterprise-logo.png',
    promo: '/default-enterprise-logo.png',
    btn: '/default-enterprise-logo.png',
}

function fillSample() {
    if (!unitKeys.value.length) return message.warning('请先选择覆盖的投放单元')
    unitKeys.value.forEach((u) => {
        form.assets[u] = { bg: SAMPLE_ASSETS.bg, promo: [SAMPLE_ASSETS.promo], btn: SAMPLE_ASSETS.btn }
    })
    message.success('已填入示例素材，请替换为正式图片')
}

async function handleSubmit() {
    if (!form.name.trim()) return message.warning('请输入模版名称')
    if (!unitKeys.value.length) return message.warning('请选择覆盖的投放单元')
    // 每个单元：按钮图必传；背景图与宣传页图至少上传一张（宣传页图最多 9 张）
    const missing = []
    for (const unit of unitKeys.value) {
        const a = form.assets[unit] || {}
        const lack = []
        if (!a.btn?.trim()) lack.push(`${ASSET_LABEL.btn}（必传）`)
        if (!a.bg?.trim() && !promoToArray(a.promo).length) lack.push('背景图与宣传页图至少上传一张')
        if (lack.length) missing.push(`${unitLabel(unit)}（${lack.join('、')}）`)
    }
    if (missing.length) return message.warning(`以下单元素材未配置完整：${missing.join('；')}`)

    const assets = {}
    for (const unit of unitKeys.value) {
        const a = form.assets[unit] || {}
        const promo = promoToArray(a.promo)
        assets[unit] = {
            bg: (a.bg || '').trim(),
            // 单张仍存字符串，保证旧版 C 端可解析；多张存数组，C 端按轮播展示
            promo: promo.length > 1 ? promo : promo[0] || '',
            btn: (a.btn || '').trim(),
        }
    }

    submitting.value = true
    try {
        // 原型无平台 / 状态 / 排序 / 备注字段，提交时固定为后端兼容的默认值
        const payload = {
            name: form.name.trim(),
            categoryId: form.categoryId || 0,
            platform: 0,
            assets: JSON.stringify(assets),
            status: 1,
            sort: 0,
        }
        const res = isEdit.value
            ? await updatePromoTemplate({ id: form.id, ...payload })
            : await addPromoTemplate(payload)
        if (res.code === 0) {
            message.success(isEdit.value ? '保存成功' : '保存模版成功')
            goBackList()
            fetchList()
        }
    } catch {
        message.error('保存失败')
    } finally {
        submitting.value = false
    }
}

function handleDelete(row) {
    modal.confirm({
        title: '确认删除该模版？',
        content: '已被活动位策略引用的模版无法删除。',
        onOk: async () => {
            try {
                const res = await deletePromoTemplate(row.id)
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

// 列表缩略图：按投放单元逐行列出指定素材；背景图与宣传页图至少一张，两者都缺才标红「缺」
function assetList(raw, key) {
    try {
        const obj = raw ? JSON.parse(raw) : {}
        return Object.keys(obj).map((k) => {
            const a = obj[k] || {}
            const bg = a.bg || a.backdrop || ''
            const pv = a.promo ?? a.icon
            const promoUrl = Array.isArray(pv) ? pv[0] || '' : pv || ''
            const promoCount = Array.isArray(pv) ? pv.filter(Boolean).length : promoUrl ? 1 : 0
            const btn = a.btn || a.floatBtn || ''
            let url = ''
            let count = 0
            if (key === 'bg') {
                url = bg
                count = bg ? 1 : 0
            } else if (key === 'promo') {
                url = promoUrl
                count = promoCount
            } else if (key === 'btn') {
                url = btn
                count = btn ? 1 : 0
            }
            // 按钮图必传；背景图与宣传页图任一存在即视为已配置
            const missing = key === 'btn' ? !btn : !bg && !promoUrl
            return { unit: unitLabel(k), url, count, missing }
        })
    } catch {
        return []
    }
}

function toggleCountry(code) {
    const idx = form.countries.indexOf(code)
    if (idx >= 0) form.countries.splice(idx, 1)
    else form.countries.push(code)
}

onMounted(() => {
    loadOptions()
    fetchList()
})
</script>

<template>
    <div class="promo-page">
        <!-- 模版库 -->
        <a-card v-show="viewMode === 'list'" :bordered="false">
            <a-alert type="info" show-icon :closable="false" style="margin-bottom: 14px"
                title="模版说明：素材（背景图 / 宣传页图 / 按钮图）按投放单元分别配置；按钮图必传，背景图与宣传页图至少一张；宣传页图可多张，多张时 C 端轮播展示；活动只能关联覆盖其全部已选单元的模版" />
            <div class="filbar">
                <div class="filrow">
                    <span class="k">分类</span>
                    <div class="pillbar">
                        <button v-for="p in categoryPills" :key="p.id" type="button" class="pill"
                            :class="{ on: (filter.categoryId || 0) === p.id }"
                            @click="filter.categoryId = p.id">{{ p.name }} {{ p.count }}</button>
                    </div>
                    <span class="grow"></span>
                    <a-input v-model:value="filter.keyword" placeholder="搜索模版名称 / 编号" allow-clear
                        style="width: 216px" />
                    <a-button @click="categoryDialogVisible = true">管理分类</a-button>
                    <a-button type="primary" @click="openCreate">
                        <template #icon><PlusOutlined /></template>新建模版
                    </a-button>
                </div>
            </div>

            <div class="list-row">
                <a-tag :color="filteredList.length ? 'green' : 'default'">
                    {{ filteredList.length ? `共 ${filteredList.length} 个模版` : '暂无模版' }}
                </a-tag>
                <span class="grow"></span>
                <span class="list-tip">缩略图按投放单元排列；背景图与宣传页图至少一张，红框「缺」为两者都未上传</span>
            </div>

            <a-table :data-source="filteredList" :columns="columns" :loading="loading" row-key="id" bordered
                size="middle" :pagination="false" :scroll="{ x: 1120 }"
                :locale="{ emptyText: list.length ? '筛选无结果' : '模版库为空，点击「新建模版」开始配置' }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'name'">
                        <div class="tpl-name">{{ record.name }}</div>
                        <div class="tpl-sub">
                            <a-tag v-if="record.categoryName" color="blue">{{ record.categoryName }}</a-tag>
                            <span v-else class="muted">未分类</span>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'bg' || column.key === 'promo' || column.key === 'btn'">
                        <div class="cell-thumbs">
                            <div v-for="t in assetList(record.assets, column.key)" :key="t.unit" class="cell-thumb">
                                <img v-if="t.url" :src="t.url" class="thumb-img" />
                                <div v-else-if="t.missing" class="thumb-miss">缺</div>
                                <div v-else class="thumb-opt">可选</div>
                                <div class="thumb-unit">{{ t.unit }}{{ t.count > 1 ? ` · ${t.count}图` : '' }}</div>
                            </div>
                            <span v-if="!assetList(record.assets, column.key).length" class="muted">-</span>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'updatedAt'">
                        {{ fmtTime(record.updatedAt || record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4" style="white-space: nowrap">
                            <a-button type="link" size="small" @click="handleRowPreview(record)">预览</a-button>
                            <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
                            <a-button type="link" size="small" danger @click="handleDelete(record)">删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 新建 / 编辑模版：原型为同页编辑视图 -->
        <a-card v-if="viewMode === 'edit'" :bordered="false">
            <div class="edit-head">
                <a-button type="link" size="small" class="p-0" @click="goBackList">← 返回模版列表</a-button>
                <span class="grow"></span>
                <a-space>
                    <a-button @click="fillSample">填充示例素材</a-button>
                    <a-button @click="handlePreview">预览效果</a-button>
                    <a-button @click="goBackList">取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="handleSubmit">保存模版</a-button>
                </a-space>
            </div>

            <a-form :model="form" layout="vertical">
                <a-form-item required>
                    <template #label>
                        <span>模版名称</span>
                        <span class="label-hint">同一活跃页内模版名称不可重复</span>
                    </template>
                    <a-input v-model:value="form.name" placeholder="如：双十一狂欢模版" :maxlength="30" show-count
                        style="max-width: 420px" />
                </a-form-item>

                <a-form-item>
                    <template #label>
                        <span>模版分类</span>
                        <a-button type="link" size="small" style="padding: 0 4px; height: auto"
                            @click="drawerCategoryVisible = true">管理分类</a-button>
                    </template>
                    <a-select v-model:value="form.categoryId" allow-clear :options="categoryOptions"
                        placeholder="选填，没有合适的可点「管理分类」新建" style="max-width: 420px" />
                </a-form-item>

                <a-form-item label="覆盖投放单元" required>
                    <div class="unit-row">
                        <span class="unit-k">区域</span>
                        <div class="chipbar">
                            <button type="button" class="chip" :class="{ on: form.units.domestic }"
                                @click="form.units.domestic = !form.units.domestic">国内（中文版）</button>
                            <button type="button" class="chip" :class="{ on: form.units.overseas }"
                                @click="form.units.overseas = !form.units.overseas">海外（英文版）</button>
                        </div>
                    </div>
                    <div class="unit-row">
                        <span class="unit-k">国家</span>
                        <div class="chipbar country-bar">
                            <button v-for="c in COUNTRY_OPTIONS" :key="c.value" type="button" class="chip"
                                :class="{ on: form.countries.includes(c.value) }"
                                @click="toggleCountry(c.value)">{{ c.label }}</button>
                        </div>
                    </div>
                    <div class="unit-tip">区域与国家可同时勾选，下方按已选单元分别配置素材</div>
                </a-form-item>

                <a-form-item label="素材（背景图 / 宣传页图 / 按钮图）" required>
                    <div v-for="u in unitKeys" :key="u" class="asset-block">
                        <div class="asset-head">
                            <a-tag color="blue">{{ unitLabel(u) }}</a-tag>
                        </div>
                        <div class="asset-slots">
                            <div v-for="k in ['bg', 'promo', 'btn']" :key="k" class="asset-slot" :class="{
                                missing: k === 'btn'
                                    ? !form.assets[u]?.btn
                                    : !form.assets[u]?.bg && !form.assets[u]?.promo?.length
                            }">
                                <div class="asset-slot-label">
                                    {{ ASSET_LABEL[k] }}
                                    <span v-if="k === 'bg'" class="label-hint">与宣传页图至少一张</span>
                                    <span v-if="k === 'promo'" class="label-hint">可多张，≥1 张即可</span>
                                    <span v-if="k === 'btn'" class="label-hint">必传</span>
                                </div>
                                <UploadImage v-if="k === 'promo'" v-model="form.assets[u].promo" :limit="9" size="88" />
                                <UploadOnceImage v-else v-model="form.assets[u][k]" size="88" />
                            </div>
                        </div>
                    </div>
                    <div v-if="!unitKeys.length" class="unit-tip">请先选择区域或国家</div>
                    <div class="unit-tip" style="margin-top: 8px">
                        按钮图必传；背景图与宣传页图至少上传一张（只有背景图时整屏铺满，只有宣传页图时该图铺满整屏，两者都有时背景图铺满、宣传页图居中展示）；宣传页图最多 9 张，多张时 C 端滑动轮播。图片支持 JPG / PNG，单张不超过 2MB；替换或删除后需重新点击「保存模版」生效
                    </div>
                </a-form-item>
            </a-form>
        </a-card>

        <!-- 效果预览：编辑态与列表行共用同一预览组件 -->
        <PromoTemplatePreview v-model:open="previewVisible" :assets="previewData" />
        <PromoTemplatePreview v-model:open="rowPreviewVisible" :assets="rowPreviewAssets" />

        <PromoCategoryDialog v-model:show="categoryDialogVisible" :default-biz-type="4"
            @change="() => { loadOptions(); fetchList() }" />

        <PromoCategoryDialog v-model:show="drawerCategoryVisible" :default-biz-type="4"
            @change="onDrawerCategoryChange" />
    </div>
</template>

<style scoped>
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
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;
}

.muted {
    color: #909399;
    font-size: 12px;
}

.thumb-row {
    display: flex;
    flex-wrap: nowrap;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 2px;
}

.thumb-cell {
    flex: 0 0 auto;
    text-align: center;
}

.thumb-img {
    display: block;
    width: 40px;
    height: 54px;
    object-fit: cover;
    border-radius: 4px;
    border: 1px solid #ebeef5;
}

.thumb-unit {
    max-width: 48px;
    margin-top: 2px;
    font-size: 10px;
    color: #909399;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.asset-block {
    border: 1px dashed #dcdfe6;
    border-radius: 6px;
    padding: 10px;
    margin-bottom: 10px;
}

.asset-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

/* 同页编辑视图 */
.edit-head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 12px;
    margin-bottom: 16px;
    border-bottom: 1px solid #ebeef5;
}

.p-0 {
    padding: 0;
}

/* 投放单元 chips */
.unit-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 8px;
}

.unit-k {
    flex: 0 0 36px;
    color: #606266;
    font-size: 13px;
    line-height: 26px;
}

.chipbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.country-bar {
    max-height: 96px;
    overflow-y: auto;
}

.chip {
    padding: 4px 12px;
    font-size: 12px;
    color: #606266;
    background: #fff;
    border: 1px solid #dcdfe6;
    border-radius: 14px;
    cursor: pointer;
    transition: all 0.2s;
}

.chip:hover {
    border-color: #1677ff;
    color: #1677ff;
}

.chip.on {
    color: #1677ff;
    border-color: #1677ff;
    background: #e6f4ff;
}

.unit-tip {
    margin-top: 4px;
    color: #909399;
    font-size: 12px;
}

/* 素材槽位 */
.asset-slots {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
}

.asset-slot {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px;
    border: 1px solid transparent;
    border-radius: 6px;
}

.asset-slot.missing {
    border: 1px dashed #ff4d4f;
    background: #fff1f0;
}

.asset-slot-label {
    width: 88px;
    font-size: 12px;
    color: #606266;
    text-align: center;
    line-height: 1.5;
}

/* 槽位内的补充说明独占一行，避免撑宽 88px 的缩略图列 */
.asset-slot-label .label-hint {
    display: block;
    margin-left: 0;
    font-size: 11px;
    line-height: 1.35;
}

/* 列表缩略图 */
.cell-thumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.cell-thumb {
    text-align: center;
}

.thumb-miss {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 54px;
    color: #ff4d4f;
    font-size: 12px;
    border: 1px dashed #ff4d4f;
    border-radius: 4px;
    background: #fff1f0;
    box-sizing: border-box;
}

/* 背景图与宣传页图二选一：未配置的那个展示「可选」而不是报错 */
.thumb-opt {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 54px;
    color: #c0c4cc;
    font-size: 12px;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    box-sizing: border-box;
}

.tpl-name {
    font-weight: 500;
    color: #303133;
}

.tpl-sub {
    margin-top: 4px;
}

.label-hint {
    margin-left: 8px;
    color: #909399;
    font-size: 12px;
    font-weight: 400;
}

.list-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}

.list-row :deep(.ant-tag) {
    margin-inline-end: 0;
}

.list-tip {
    color: #909399;
    font-size: 12px;
}

</style>
