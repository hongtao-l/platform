<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
    getComboList,
    getComboDetail,
    addCombo,
    updateCombo,
    deleteCombo,
} from '@/api/operation/promo.js'
import PackagePicker from './components/PackagePicker.vue'
import { fmtTime } from './constants.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const list = ref([])
const filter = reactive({ keyword: '' })

const drawerVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const pickerVisible = ref(false)

// 套餐明细：按套餐分类分组展示成员（名称 / 类型 / ID / 售价 / 上架状态）
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref({})
const detailColumns = [
    { key: 'name', title: '套餐名称', dataIndex: 'name', ellipsis: true },
    { key: 'subType', title: '套餐类型', width: 100 },
    { key: 'packageId', title: '套餐ID', dataIndex: 'packageId', width: 210 },
    { key: 'price', title: '售价', width: 150 },
    { key: 'status', title: '上架状态', width: 100 },
]
const form = reactive({
    id: undefined,
    name: '',
    description: '',
    packageIds: [],
    packages: [],
})

const columns = [
    { key: 'comboNo', title: '组合编号', dataIndex: 'comboNo', width: 180 },
    { key: 'name', title: '组合名称', dataIndex: 'name', width: 200 },
    { key: 'packageCount', title: '成员套餐', dataIndex: 'packageCount', width: 100 },
    { key: 'categoryCount', title: '套餐分类', dataIndex: 'categoryCount', width: 100 },
    { key: 'priceRange', title: '价格区间', dataIndex: 'priceRange', width: 200 },
    { key: 'segmentBrief', title: '被引用', dataIndex: 'segmentBrief', width: 120 },
    { key: 'createdAt', title: '创建时间', width: 160 },
    { key: 'action', title: '操作', width: 200, fixed: 'right' },
]

async function fetchList() {
    loading.value = true
    try {
        const res = await getComboList({ keyword: filter.keyword || undefined })
        if (res.code === 0) list.value = res.data?.list || []
    } catch {
        message.error('获取套餐组合失败')
    } finally {
        loading.value = false
    }
}

function resetForm() {
    form.id = undefined
    form.name = ''
    form.description = ''
    form.packageIds = []
    form.packages = []
}

function openCreate() {
    isEdit.value = false
    resetForm()
    drawerVisible.value = true
}

async function openEdit(row) {
    isEdit.value = true
    resetForm()
    drawerVisible.value = true
    const res = await getComboDetail(row.id)
    if (res.code !== 0) return
    const d = res.data || {}
    form.id = d.id
    form.name = d.name || ''
    form.description = d.description || ''
    form.packages = []
    form.packageIds = []
    ;(d.categories || []).forEach((cat) => {
        ;(cat.packages || []).forEach((p) => {
            form.packages.push(p)
            form.packageIds.push(p.packageId)
        })
    })
}

function onPick(ids) {
    form.packageIds = ids
    // 保留已选套餐的展示信息，移除未选中项
    form.packages = form.packages.filter((p) => ids.includes(p.packageId))
}

function removePackage(packageId) {
    form.packageIds = form.packageIds.filter((id) => id !== packageId)
    form.packages = form.packages.filter((p) => p.packageId !== packageId)
}

async function handleSubmit() {
    if (!form.name.trim()) return message.warning('请输入组合名称')
    if (!form.packageIds.length) return message.warning('请至少选择一个套餐')
    // 原型 ⑨：一个组合挂「服务内容相同、定价 / 服务形式不同」的套餐
    // 现有数据可判定的服务内容口径为应用方向（设备 / 用户），不一致时拦截并提示
    const directions = [...new Set(form.packages.map((p) => p.applicationDirection).filter(Boolean))]
    if (directions.length > 1) {
        return message.warning('同一组合内只能挂服务内容相同的套餐，当前应用方向不一致')
    }
    submitting.value = true
    try {
        const payload = {
            name: form.name.trim(),
            description: form.description,
            packageIds: form.packageIds,
        }
        const res = isEdit.value
            ? await updateCombo({ id: form.id, ...payload })
            : await addCombo(payload)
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

async function openDetail(row) {
    detailVisible.value = true
    detailLoading.value = true
    detailData.value = { name: row.name }
    try {
        const res = await getComboDetail(row.id)
        if (res.code === 0) detailData.value = res.data || {}
    } catch {
        message.error('获取套餐明细失败')
    } finally {
        detailLoading.value = false
    }
}

// 套餐类型：非订阅优先（两者互斥，都为 0 说明既非订阅也非非订阅，如纯免费套餐）
function fmtSubType(record) {
    if (record.isNoSubscription === 1) return '非订阅'
    if (record.isSubscription === 1) return '订阅'
    return '—'
}

function subTypeColor(record) {
    if (record.isNoSubscription === 1) return 'orange'
    if (record.isSubscription === 1) return 'blue'
    return 'default'
}

// 售价：国内 / 海外分列展示，为 0 不显示
function fmtPricePair(record) {
    const cny = Number(record.salePriceCny || 0)
    const usd = Number(record.salePriceUsd || 0)
    const parts = []
    if (cny) parts.push(`¥${(cny / 100).toFixed(2)}`)
    if (usd) parts.push(`$${(usd / 100).toFixed(2)}`)
    return parts.length ? parts.join(' / ') : '-'
}

function handleDelete(row) {
    modal.confirm({
        title: '确认删除该组合？',
        content: `组合「${row.name}」若被商城位/活动位引用将无法删除。`,
        onOk: async () => {
            try {
                const res = await deleteCombo(row.id)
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

onMounted(fetchList)
</script>

<template>
    <div class="promo-page">
        <a-card :bordered="false">
            <div class="toolbar">
                <a-space>
                    <a-input v-model:value="filter.keyword" placeholder="组合名称 / 编号" allow-clear
                        style="width: 220px" @keyup.enter="fetchList" />
                    <a-button type="primary" @click="fetchList">
                        <template #icon><SearchOutlined /></template>查询
                    </a-button>
                    <a-button @click="fetchList">
                        <template #icon><ReloadOutlined /></template>刷新
                    </a-button>
                </a-space>
                <a-button type="primary" @click="openCreate">
                    <template #icon><PlusOutlined /></template>新建组合
                </a-button>
            </div>

            <a-table :data-source="list" :columns="columns" :loading="loading" row-key="id" bordered
                size="middle" :pagination="false" :scroll="{ x: 1200 }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'priceRange'">
                        <template v-if="record.priceRange || record.priceRangeUsd">
                            <div v-if="record.priceRange" class="price-line">{{ record.priceRange }}</div>
                            <div v-if="record.priceRangeUsd" class="price-line">{{ record.priceRangeUsd }}</div>
                        </template>
                        <span v-else class="price-empty">—</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ fmtTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button type="link" size="small" @click="openDetail(record)">套餐明细</a-button>
                            <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
                            <a-button type="link" size="small" danger @click="handleDelete(record)">删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <a-drawer v-model:open="drawerVisible" :title="isEdit ? '编辑套餐组合' : '新建套餐组合'" :size="720"
            :mask="{ closable: false }" destroy-on-close>
            <a-form :model="form" layout="vertical">
                <a-form-item label="组合名称" required>
                    <a-input v-model:value="form.name" placeholder="请输入组合名称" :maxlength="50" show-count />
                </a-form-item>
                <a-form-item label="组合说明">
                    <a-textarea v-model:value="form.description" :rows="2" :maxlength="200" placeholder="选填" />
                </a-form-item>
                <a-form-item label="成员套餐" required>
                    <a-space direction="vertical" style="width: 100%">
                        <a-button type="dashed" @click="pickerVisible = true">
                            <template #icon><PlusOutlined /></template>选择套餐（已选 {{ form.packageIds.length }} 个）
                        </a-button>
                        <div v-if="form.packages.length" class="package-list">
                            <a-tag v-for="p in form.packages" :key="p.packageId" closable
                                @close="removePackage(p.packageId)">
                                {{ p.name }}
                            </a-tag>
                        </div>
                    </a-space>
                </a-form-item>
            </a-form>
            <template #footer>
                <a-space>
                    <a-button @click="drawerVisible = false">取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="handleSubmit">保存</a-button>
                </a-space>
            </template>
        </a-drawer>

        <a-modal v-model:open="detailVisible" title="套餐明细" :width="920" :footer="null"
            :mask="{ closable: false }">
            <a-spin :spinning="detailLoading">
                <div v-if="!(detailData.categories || []).length" class="detail-empty">
                    该组合还没有挂载套餐，请到「套餐配置」里选择该组合
                </div>
                <div v-for="cat in detailData.categories" :key="cat.categoryId" class="detail-group">
                    <div class="detail-group-title">
                        {{ cat.categoryName || '未分类' }}
                        <span class="muted">（{{ (cat.packages || []).length }} 个）</span>
                    </div>
                    <a-table :data-source="cat.packages || []" :columns="detailColumns" row-key="packageId"
                        size="small" bordered :pagination="false">
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'subType'">
                                <a-tag :color="subTypeColor(record)">{{ fmtSubType(record) }}</a-tag>
                            </template>
                            <template v-else-if="column.key === 'packageId'">
                                <span class="id-cell">{{ record.packageId }}</span>
                            </template>
                            <template v-else-if="column.key === 'price'">
                                {{ fmtPricePair(record) }}
                            </template>
                            <template v-else-if="column.key === 'status'">
                                <a-tag :color="record.status === 1 ? 'green' : 'default'">
                                    {{ record.status === 1 ? '上架中' : '已下架' }}
                                </a-tag>
                            </template>
                        </template>
                    </a-table>
                </div>
            </a-spin>
        </a-modal>

        <PackagePicker v-model="form.packageIds" v-model:show="pickerVisible" title="选择组合成员套餐"
            :include-offline="true" @update:model-value="onPick" />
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

.package-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.price-line {
    font-size: 12px;
    line-height: 1.6;
    white-space: nowrap;
}

.id-cell {
    white-space: nowrap;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
}

.price-empty {
    color: #909399;
}

.detail-empty {
    padding: 30px;
    text-align: center;
    color: #909399;
    font-size: 12px;
}

.detail-group + .detail-group {
    margin-top: 16px;
}

.detail-group-title {
    margin-bottom: 8px;
    font-weight: 600;
    color: #303133;
}

.detail-group-title .muted {
    font-weight: 400;
    color: #909399;
    font-size: 12px;
}
</style>
