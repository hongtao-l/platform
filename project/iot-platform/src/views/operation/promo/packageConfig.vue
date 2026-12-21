<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, ExportOutlined, SettingOutlined } from '@antdv-next/icons'
import PromoPackageDrawer from '@/views/packageManage/packageConfig/components/PromoPackageDrawer.vue'
import PromoCategoryDialog from './components/PromoCategoryDialog.vue'
import {
    getPromoPackageList,
    deletePromoPackage,
    getComboList,
    getPromoCategoryList,
} from '@/api/operation/promo.js'
import { updatePackageStatus, exportPackageList } from '@/api/packages/package.js'
import { getPackageTemplateList } from '@/api/packages/packageTemplate.js'
import { saveAs } from '@/utils/download.js'
import { getTranslateSetting, loadTranslateSetting, saveTranslateSetting } from '@/utils/packageTranslateSetting.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const filter = reactive({
    name: '',
    packageId: '',
    categoryId: undefined,
    applicationDirection: undefined,
    status: undefined,
    comboId: undefined,
    templateId: undefined,
    page: 1,
    pageSize: 10,
})

const categoryOptions = ref([])
const comboOptions = ref([])
const templateOptions = ref([])

const drawerVisible = ref(false)
const drawerEditData = ref(null)
const categoryDialogVisible = ref(false)

// 列表列与原型 legend ⑩ 对齐
const columns = [
    { key: 'info', title: '套餐信息', width: 260 },
    { key: 'combo', title: '所属套餐组合', width: 150 },
    { key: 'categoryName', title: '套餐分类', dataIndex: 'categoryName', width: 120 },
    { key: 'templates', title: '套餐模板', width: 180 },
    { key: 'serviceDays', title: '生效时长', dataIndex: 'serviceDays', width: 100 },
    { key: 'applicationDirection', title: '应用方向', width: 100 },
    { key: 'subType', title: '订阅类型', width: 110 },
    { key: 'priceCN', title: '售价（国内）', width: 150 },
    { key: 'priceUS', title: '售价（海外）', width: 150 },
    { key: 'status', title: '状态', width: 90 },
    { key: 'createdAt', title: '创建时间', width: 160 },
    { key: 'action', title: '操作', width: 200, fixed: 'right' },
]

async function fetchList() {
    loading.value = true
    try {
        const res = await getPromoPackageList({
            name: filter.name || undefined,
            packageId: filter.packageId || undefined,
            categoryId: filter.categoryId || undefined,
            applicationDirection: filter.applicationDirection || undefined,
            status: filter.status || undefined,
            comboId: filter.comboId || undefined,
            templateId: filter.templateId || undefined,
            page: filter.page,
            pageSize: filter.pageSize,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.total || 0
        }
    } catch {
        message.error('获取套餐列表失败')
    } finally {
        loading.value = false
    }
}

async function loadOptions() {
    // 套餐分类读 promo_category(bizType=1)，停用的不出现在筛选下拉
    const [catRes, comboRes, tplRes] = await Promise.all([
        getPromoCategoryList(1).catch(() => ({})),
        getComboList().catch(() => ({})),
        getPackageTemplateList({}).catch(() => ({})),
    ])
    if (catRes.code === 0) {
        categoryOptions.value = (catRes.data?.list || [])
            .filter((c) => c.status === 1)
            .map((c) => ({ label: c.name, value: c.id }))
    }
    if (comboRes.code === 0) {
        comboOptions.value = (comboRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
    if (tplRes.code === 0) {
        templateOptions.value = (tplRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
}

const exporting = ref(false)

function handleSearch() {
    filter.page = 1
    fetchList()
}

function handleReset() {
    Object.assign(filter, {
        name: '',
        packageId: '',
        categoryId: undefined,
        applicationDirection: undefined,
        status: undefined,
        comboId: undefined,
        templateId: undefined,
        page: 1,
    })
    fetchList()
}

// 复制：复用抽屉回填详情，提交时走新增（名称自动带「（副本）」）
function handleCopy(row) {
    drawerEditData.value = { packageId: row.packageId, copyMode: true }
    drawerVisible.value = true
}

function handleToggleStatus(row) {
    const next = row.status === 1 ? 2 : 1
    const actionText = next === 1 ? '上架' : '下架'
    modal.confirm({
        title: `确认${actionText}该套餐？`,
        content: next === 2
            ? `下架后商城位 / 活动位将不再展示「${row.name}」，已购用户不受影响。`
            : `上架后「${row.name}」将在命中的商城位 / 活动位展示。`,
        onOk: async () => {
            try {
                const res = await updatePackageStatus({ packageId: row.packageId, status: next })
                if (res.code === 0) {
                    message.success(`${actionText}成功`)
                    fetchList()
                }
            } catch {
                message.error(`${actionText}失败`)
            }
        },
    })
}

async function handleExport() {
    exporting.value = true
    try {
        const result = await exportPackageList({
            name: filter.name || undefined,
            packageId: filter.packageId || undefined,
            applicationDirection: filter.applicationDirection || undefined,
        })
        if (result instanceof Blob) {
            const today = new Date().toISOString().slice(0, 10)
            saveAs(result, `套餐列表-${today}.csv`)
            message.success('导出成功')
        }
    } catch {
        message.error('导出失败')
    } finally {
        exporting.value = false
    }
}

function handleCreate() {
    drawerEditData.value = null
    drawerVisible.value = true
}

// 翻译设置（原型「⚙ 翻译设置」）：一键翻译固定 16 种外语，这里只改各场景译文长度上限
// 配置落库到后端 sys_setting，这里先渲染缓存值，再拉后端最新值覆盖
const translateCfgVisible = ref(false)
const translateCfgSaving = ref(false)
const translateCfg = reactive({ ...getTranslateSetting() })

async function openTranslateCfg() {
    Object.assign(translateCfg, getTranslateSetting())
    translateCfgVisible.value = true
    const latest = await loadTranslateSetting({ force: true })
    if (translateCfgVisible.value) Object.assign(translateCfg, latest)
}

async function handleSaveTranslateCfg() {
    translateCfgSaving.value = true
    try {
        const saved = await saveTranslateSetting(translateCfg)
        Object.assign(translateCfg, saved)
        translateCfgVisible.value = false
        message.success(`已保存：名称 ${saved.name} / 标签 ${saved.label} / 描述 ${saved.desc} / 订阅文案 ${saved.sub} 字`)
    } catch (e) {
        if (e?.message) message.error(e.message)
    } finally {
        translateCfgSaving.value = false
    }
}

function handleEdit(row) {
    drawerEditData.value = { packageId: row.packageId }
    drawerVisible.value = true
}

function handleDrawerSuccess() {
    fetchList()
}

// 所属组合在抽屉里维护（原型 ⑨），列表只做展示：已分组显示组合名，未分组显示灰色标签
function comboLabel(comboId) {
    return comboOptions.value.find((c) => c.value === comboId)?.label || `组合#${comboId}`
}

function handleDelete(row) {
    modal.confirm({
        title: '确认删除该套餐？',
        content: `套餐「${row.name}」被商城位/活动位引用时将无法删除。`,
        onOk: async () => {
            try {
                const res = await deletePromoPackage(row.packageId)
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

function fmtCny(cent) {
    return cent ? `¥${(cent / 100).toFixed(2)}` : '-'
}

function fmtUsd(cent) {
    return cent ? `$${(cent / 100).toFixed(2)}` : '-'
}

// 售价列：区分国内 / 海外，订阅制取订阅售价，非订阅取非订阅售价，免费套餐直接展示「免费」
function priceText(record, cur) {
    if (record.isFree === 1) return { line: '', sale: '免费' }
    const isSub = record.isSubscription === 1
    const f = cur === 'CNY' ? fmtCny : fmtUsd
    const sale = isSub
        ? (cur === 'CNY' ? record.salePriceCny : record.salePriceUsd)
        : (cur === 'CNY' ? record.noSubscriptionPriceCny : record.noSubscriptionPriceUsd)
    const line = isSub
        ? (cur === 'CNY' ? record.saleLinePriceCny : record.saleLinePriceUsd)
        : (cur === 'CNY' ? record.noSubscriptionLinePriceCny : record.noSubscriptionLinePriceUsd)
    return { line: line ? f(line) : '', sale: f(sale) }
}

function splitNames(v) {
    return String(v || '').split('、').map((s) => s.trim()).filter(Boolean)
}

function fmtTime(ts) {
    if (!ts) return '-'
    const d = new Date(ts * 1000)
    const p = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function handlePageChange(page, size) {
    filter.page = page
    filter.pageSize = size
    fetchList()
}

onMounted(() => {
    loadOptions()
    fetchList()
    // 翻译设置影响抽屉/标签弹窗的字数上限，进页面先静默拉一次
    loadTranslateSetting()
})
</script>

<template>
    <div class="promo-page">
        <a-card :bordered="false">
            <div class="toolbar">
                <a-space wrap>
                    <a-input v-model:value="filter.name" placeholder="套餐名称" allow-clear style="width: 150px"
                        @keyup.enter="handleSearch" />
                    <a-input v-model:value="filter.packageId" placeholder="套餐ID" allow-clear style="width: 140px"
                        @keyup.enter="handleSearch" />
                    <a-select v-model:value="filter.applicationDirection" placeholder="应用方向" allow-clear
                        :options="[{ label: '设备套餐', value: 1 }, { label: '用户套餐', value: 2 }]" style="width: 130px"
                        @change="handleSearch" />
                    <a-select v-model:value="filter.comboId" placeholder="套餐组合" allow-clear :options="comboOptions"
                        style="width: 160px" @change="handleSearch" />
                    <a-select v-model:value="filter.templateId" placeholder="套餐模板" allow-clear
                        :options="templateOptions" style="width: 160px" @change="handleSearch" />
                    <a-select v-model:value="filter.categoryId" placeholder="套餐分类" allow-clear
                        :options="categoryOptions" style="width: 140px" @change="handleSearch" />
                    <a-select v-model:value="filter.status" placeholder="全部状态" allow-clear
                        :options="[{ label: '上架', value: 1 }, { label: '下架', value: 2 }]" style="width: 120px"
                        @change="handleSearch" />
                    <a-button type="primary" @click="handleSearch">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon><ReloadOutlined /></template>重置
                    </a-button>
                    <a-button @click="categoryDialogVisible = true">管理分类</a-button>
                </a-space>
                <a-space>
                    <a-button type="primary" @click="handleCreate">
                        <template #icon><PlusOutlined /></template>创建套餐
                    </a-button>
                    <a-button :loading="exporting" @click="handleExport">
                        <template #icon><ExportOutlined /></template>导出
                    </a-button>
                    <a-button @click="openTranslateCfg">
                        <template #icon><SettingOutlined /></template>翻译设置
                    </a-button>
                </a-space>
            </div>

            <a-table :data-source="tableData" :columns="columns" :loading="loading" row-key="packageId" bordered
                size="middle" :scroll="{ x: 1780 }"
                :pagination="{ current: filter.page, pageSize: filter.pageSize, total, showSizeChanger: true }"
                @change="(p) => handlePageChange(p.current, p.pageSize)">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'info'">
                        <div class="pkg-name">{{ record.name }}</div>
                        <div class="pkg-sub">
                            <span class="mono">{{ record.packageId }}</span>
                            <a-tag v-for="t in splitNames(record.tagNames)" :key="t" color="blue">{{ t }}</a-tag>
                        </div>
                        <div v-if="splitNames(record.descTagNames).length" class="pkg-sub">
                            <a-tag v-for="t in splitNames(record.descTagNames)" :key="t">{{ t }}</a-tag>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'combo'">
                        <a-tag v-if="record.comboId" color="blue">{{ comboLabel(record.comboId) }}</a-tag>
                        <span v-else class="muted">未分组</span>
                    </template>
                    <template v-else-if="column.key === 'templates'">
                        <span v-if="record.templateNames">{{ record.templateNames }}</span>
                        <span v-else class="muted">-</span>
                    </template>
                    <template v-else-if="column.key === 'serviceDays'">
                        {{ record.serviceDays ? `${record.serviceDays} 天` : '无过期' }}
                    </template>
                    <template v-else-if="column.key === 'applicationDirection'">
                        {{ record.applicationDirection === 1 ? '设备' : '用户' }}
                    </template>
                    <template v-else-if="column.key === 'subType'">
                        <a-tag v-if="record.isFree === 1" color="purple">免费</a-tag>
                        <a-tag v-else-if="record.isSubscription === 1" color="blue">订阅制</a-tag>
                        <a-tag v-else color="default">非订阅</a-tag>
                    </template>
                    <template v-else-if="column.key === 'priceCN'">
                        <div class="price-cell">
                            <span v-if="priceText(record, 'CNY').line" class="price-line">
                                划线 {{ priceText(record, 'CNY').line }}
                            </span>
                            <a-tag color="red">{{ priceText(record, 'CNY').sale }}</a-tag>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'priceUS'">
                        <div class="price-cell">
                            <span v-if="priceText(record, 'USD').line" class="price-line">
                                划线 {{ priceText(record, 'USD').line }}
                            </span>
                            <a-tag color="red">{{ priceText(record, 'USD').sale }}</a-tag>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="record.status === 1 ? 'green' : 'default'">
                            {{ record.status === 1 ? '上架中' : '已下架' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        <span class="muted">{{ fmtTime(record.createdAt) }}</span>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="0">
                            <a-button type="link" size="small" @click="handleEdit(record)">编辑</a-button>
                            <a-button type="link" size="small" @click="handleToggleStatus(record)">
                                {{ record.status === 1 ? '下架' : '上架' }}
                            </a-button>
                            <a-button type="link" size="small" @click="handleCopy(record)">复制</a-button>
                            <a-button type="link" size="small" danger @click="handleDelete(record)">删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <PromoPackageDrawer v-model:show="drawerVisible" :edit-data="drawerEditData"
            @success="handleDrawerSuccess" />

        <!-- 翻译设置：一键翻译固定覆盖 16 种外语，此处只控制各场景译文长度上限 -->
        <a-modal v-model:open="translateCfgVisible" title="多语言翻译设置" :width="520" ok-text="保存"
            cancel-text="取消" :confirm-loading="translateCfgSaving" @ok="handleSaveTranslateCfg">
            <a-alert type="info" show-icon :closable="false" class="mb-16"
                title="一键翻译固定覆盖全部 16 种外语，此处只控制各场景的译文长度上限。" />
            <div class="len-row">
                <span class="len-k">套餐名称</span>
                <a-input-number v-model:value="translateCfg.name" :min="4" :max="200" style="width: 96px" />
                <span class="len-u">字符</span>
            </div>
            <div class="len-row">
                <span class="len-k">套餐标签</span>
                <a-input-number v-model:value="translateCfg.label" :min="4" :max="200" style="width: 96px" />
                <span class="len-u">字符</span>
            </div>
            <div class="len-row">
                <span class="len-k">套餐描述标签</span>
                <a-input-number v-model:value="translateCfg.desc" :min="4" :max="200" style="width: 96px" />
                <span class="len-u">字符</span>
            </div>
            <div class="len-row">
                <span class="len-k">订阅文案</span>
                <a-input-number v-model:value="translateCfg.sub" :min="4" :max="200" style="width: 96px" />
                <span class="len-u">字符</span>
            </div>
            <a-checkbox v-model:checked="translateCfg.auto" class="auto-row">新增标签时默认勾选「自动生成多语言」</a-checkbox>
        </a-modal>

        <PromoCategoryDialog v-model:show="categoryDialogVisible" :default-biz-type="1"
            @change="() => { loadOptions(); fetchList() }" />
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

.pkg-name {
    font-weight: 600;
    color: #1f2329;
    margin-bottom: 4px;
    word-break: break-all;
}

.pkg-sub {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    margin-bottom: 4px;
}

.pkg-sub :deep(.ant-tag) {
    margin-inline-end: 0;
}

.mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: #909399;
}

.price-cell {
    display: flex;
    flex-direction: column;
    line-height: 1.35;
}

.price-line {
    color: #909399;
    font-size: 12px;
}

.price-cell :deep(.ant-tag) {
    margin-inline-end: 0;
    margin-top: 2px;
    width: fit-content;
}

.len-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
}

.len-k {
    width: 112px;
    font-size: 13px;
    color: #1f2329;
}

.len-u {
    font-size: 12px;
    color: #909399;
}

.auto-row {
    margin-top: 4px;
}
</style>
