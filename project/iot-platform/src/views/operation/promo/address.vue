<script setup>
import { computed, ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
    getPromoAddressList,
    getPromoAddressDetail,
    addPromoAddress,
    updatePromoAddress,
    deletePromoAddress,
    getPromoCategoryList,
} from '@/api/operation/promo.js'
import { COUNTRY_OPTIONS, fmtTime, unitLabel } from './constants.js'
import PromoCategoryDialog from './components/PromoCategoryDialog.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const list = ref([])
const categoryOptions = ref([])
const categoryDialogVisible = ref(false)

// 筛选状态由活动位页持有，切 tab 回来不丢
const filter = defineModel('filter', { default: () => ({ keyword: '', categoryId: 0 }) })
// 总条数回传父组件，用于 tab 数量角标（原型 ⑬）
const total = defineModel('total', { default: 0 })

// 分类 pill：全部 + 各分类（含条数），按全量数据算
const categoryPills = computed(() => {
    const counts = new Map()
    list.value.forEach((a) => {
        const key = a.categoryId || 0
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
    return list.value.filter((a) => {
        const cid = a.categoryId || 0
        const hitCat = !filter.value.categoryId
            || (filter.value.categoryId === -1 ? cid === 0 : cid === filter.value.categoryId)
        if (!hitCat) return false
        if (!kw) return true
        return `${a.name || ''} ${a.id || ''}`.toLowerCase().includes(kw)
    })
})

const drawerVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const form = reactive({
    id: undefined,
    name: '',
    categoryId: undefined,
    status: 1,
    remark: '',
    urls: [
        { unit: 'domestic', url: '' },
        { unit: 'overseas', url: '' },
    ],
})

const columns = [
    { key: 'name', title: '地址名称', dataIndex: 'name', width: 180 },
    { key: 'urls', title: '落地页', width: 380 },
    { key: 'categoryName', title: '分类', dataIndex: 'categoryName', width: 130 },
    { key: 'refCount', title: '被引用', width: 100, align: 'center' },
    { key: 'status', title: '状态', width: 90 },
    { key: 'createdAt', title: '创建时间', width: 160 },
    { key: 'action', title: '操作', width: 140, fixed: 'right' },
]

async function fetchList() {
    loading.value = true
    try {
        const res = await getPromoAddressList()
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = list.value.length
        }
    } catch {
        message.error('获取地址库失败')
    } finally {
        loading.value = false
    }
}

async function loadOptions() {
    const catRes = await getPromoCategoryList(3).catch(() => ({}))
    if (catRes.code === 0) {
        categoryOptions.value = (catRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
}

function resetForm() {
    form.id = undefined
    form.name = ''
    form.categoryId = undefined
    form.status = 1
    form.remark = ''
    form.urls = [
        { unit: 'domestic', url: '' },
        { unit: 'overseas', url: '' },
    ]
}

function openCreate() {
    isEdit.value = false
    resetForm()
    drawerVisible.value = true
}

function parseUrls(raw) {
    let obj = {}
    try { obj = raw ? JSON.parse(raw) : {} } catch { obj = {} }
    const rows = [
        { unit: 'domestic', url: obj.domestic || '' },
        { unit: 'overseas', url: obj.overseas || '' },
    ]
    Object.keys(obj).forEach((k) => {
        if (k !== 'domestic' && k !== 'overseas') rows.push({ unit: k, url: obj[k] || '' })
    })
    return rows
}

async function openEdit(row) {
    isEdit.value = true
    resetForm()
    drawerVisible.value = true
    const res = await getPromoAddressDetail(row.id)
    if (res.code !== 0) return
    const d = res.data || {}
    form.id = d.id
    form.name = d.name || ''
    form.categoryId = d.categoryId || undefined
    form.status = d.status ?? 1
    form.remark = d.remark || ''
    form.urls = parseUrls(d.urls)
}

function addCountryUrl() {
    form.urls.push({ unit: undefined, url: '' })
}

function removeUrlRow(index) {
    form.urls.splice(index, 1)
}

async function handleSubmit() {
    if (!form.name.trim()) return message.warning('请输入地址名称')
    const urls = {}
    const seen = new Set()
    for (const row of form.urls) {
        if (!row.unit) return message.warning('存在未选择投放单元的落地页')
        if (seen.has(row.unit)) return message.warning(`投放单元「${unitLabel(row.unit)}」重复`)
        seen.add(row.unit)
        if (row.url && row.url.trim()) urls[row.unit] = row.url.trim()
    }
    if (!Object.keys(urls).length) return message.warning('请至少配置一个投放单元的落地页')

    submitting.value = true
    try {
        const payload = {
            name: form.name.trim(),
            urls: JSON.stringify(urls),
            categoryId: form.categoryId || 0,
            status: form.status,
            remark: form.remark,
        }
        const res = isEdit.value
            ? await updatePromoAddress({ id: form.id, ...payload })
            : await addPromoAddress(payload)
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

function handleDelete(row) {
    modal.confirm({
        title: '确认删除该地址？',
        content: '已被活动位策略引用的地址无法删除。',
        onOk: async () => {
            try {
                const res = await deletePromoAddress(row.id)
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

// H5 列：按单元拆行，超过 2 条折叠成「+N」（原型 ⑬）
function urlPairs(raw) {
    try {
        const obj = raw ? JSON.parse(raw) : {}
        return Object.keys(obj).map((k) => ({ unit: unitLabel(k), url: obj[k] }))
    } catch {
        return []
    }
}

function visibleUrls(record) {
    return urlPairs(record.urls).slice(0, 2)
}

function hiddenUrls(record) {
    return urlPairs(record.urls).slice(2)
}

onMounted(() => {
    loadOptions()
    fetchList()
})
</script>

<template>
    <div class="promo-page">
        <a-card :bordered="false">
            <div class="filbar">
                <div class="filrow">
                    <span class="k">分类</span>
                    <div class="pillbar">
                        <button v-for="p in categoryPills" :key="p.id" type="button" class="pill"
                            :class="{ on: (filter.categoryId || 0) === p.id }"
                            @click="filter.categoryId = p.id">{{ p.name }} {{ p.count }}</button>
                    </div>
                    <span class="grow"></span>
                    <a-input v-model:value="filter.keyword" placeholder="搜索地址名称 / 编号" allow-clear
                        style="width: 216px" />
                    <a-button @click="categoryDialogVisible = true">管理分类</a-button>
                    <a-button type="primary" @click="openCreate">
                        <template #icon><PlusOutlined /></template>新建地址
                    </a-button>
                </div>
            </div>

            <a-table :data-source="filteredList" :columns="columns" :loading="loading" row-key="id" bordered
                size="middle" :pagination="false" :scroll="{ x: 1200 }"
                :locale="{ emptyText: list.length ? '筛选无结果' : '地址库为空，点击「新建地址」开始配置' }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'urls'">
                        <span v-if="!urlPairs(record.urls).length" class="muted">-</span>
                        <template v-else>
                            <div v-for="p in visibleUrls(record)" :key="p.unit" class="muted ellipsis">
                                {{ p.unit }}：{{ p.url }}
                            </div>
                            <a-popover v-if="hiddenUrls(record).length" placement="bottomLeft">
                                <template #content>
                                    <div v-for="p in hiddenUrls(record)" :key="p.unit"
                                        style="max-width: 420px; word-break: break-all">
                                        {{ p.unit }}：{{ p.url }}
                                    </div>
                                </template>
                                <a-tag color="blue" style="cursor: pointer; margin-top: 2px">
                                    +{{ hiddenUrls(record).length }}
                                </a-tag>
                            </a-popover>
                        </template>
                    </template>
                    <template v-else-if="column.key === 'refCount'">
                        <a-tag v-if="record.refCount" color="blue">{{ record.refCount }} 个活动</a-tag>
                        <span v-else class="muted">—</span>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="record.status === 1 ? 'green' : 'default'">
                            {{ record.status === 1 ? '启用' : '停用' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ fmtTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
                            <a-button type="link" size="small" danger @click="handleDelete(record)">删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <a-drawer v-model:open="drawerVisible" :title="isEdit ? '编辑活动地址' : '新建活动地址'" :size="680"
            :mask="{ closable: false }" destroy-on-close>
            <a-form :model="form" layout="vertical">
                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="地址名称" required>
                            <a-input v-model:value="form.name" placeholder="如：春节活动 H5" :maxlength="50" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="状态">
                            <a-radio-group v-model:value="form.status">
                                <a-radio :value="1">启用</a-radio>
                                <a-radio :value="0">停用</a-radio>
                            </a-radio-group>
                        </a-form-item>
                    </a-col>
                </a-row>

                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="分类">
                            <a-select v-model:value="form.categoryId" allow-clear :options="categoryOptions"
                                placeholder="选填" style="width: 100%" />
                        </a-form-item>
                    </a-col>

                </a-row>

                <a-form-item label="按投放单元配置落地页" required>
                    <div v-for="(row, index) in form.urls" :key="index" class="url-row">
                        <a-select v-if="row.unit !== 'domestic' && row.unit !== 'overseas'" v-model:value="row.unit"
                            :options="COUNTRY_OPTIONS" show-search option-filter-prop="label" placeholder="国家"
                            style="width: 180px" />
                        <a-tag v-else color="blue" style="width: 180px; text-align: center">
                            {{ unitLabel(row.unit) }}
                        </a-tag>
                        <a-input v-model:value="row.url" placeholder="https://" style="flex: 1" />
                        <a-button v-if="row.unit !== 'domestic' && row.unit !== 'overseas'" type="text" danger
                            @click="removeUrlRow(index)">
                            <template #icon><DeleteOutlined /></template>
                        </a-button>
                    </div>
                    <a-button type="dashed" size="small" @click="addCountryUrl">
                        <template #icon><PlusOutlined /></template>添加国家单元
                    </a-button>
                </a-form-item>

                <a-form-item label="备注">
                    <a-textarea v-model:value="form.remark" :rows="2" :maxlength="200" placeholder="选填" />
                </a-form-item>
            </a-form>

            <template #footer>
                <a-space>
                    <a-button @click="drawerVisible = false">取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="handleSubmit">保存</a-button>
                </a-space>
            </template>
        </a-drawer>

        <PromoCategoryDialog v-model:show="categoryDialogVisible" :default-biz-type="3"
            @change="() => { loadOptions(); fetchList() }" />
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

.ellipsis {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.url-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}
</style>
