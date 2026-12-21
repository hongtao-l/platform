<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined } from '@antdv-next/icons'
import { getAvailablePackages, getPromoCategoryList } from '@/api/operation/promo.js'

const { message } = App.useApp()

const props = defineProps({
    // 已选套餐ID
    modelValue: { type: Array, default: () => [] },
    multiple: { type: Boolean, default: true },
    title: { type: String, default: '选择套餐' },
    // 组合弹窗需连带展示已下架套餐并置灰（原型 ⑨）
    includeOffline: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])
const visible = defineModel('show', { type: Boolean, default: false })

const loading = ref(false)
const tableData = ref([])
const selectedIds = ref([])
const categoryOptions = ref([])
const filterForm = reactive({
    keyword: '',
    categoryId: undefined,
    applicationDirection: undefined,
})

const columns = computed(() => {
    const cols = [
        { key: 'name', title: '套餐名称', dataIndex: 'name', ellipsis: true },
        { key: 'categoryName', title: '分类', dataIndex: 'categoryName', width: 130 },
        { key: 'applicationDirection', title: '应用方向', width: 90 },
        { key: 'price', title: '售价', width: 120 },
        { key: 'serviceDays', title: '服务天数', dataIndex: 'serviceDays', width: 90 },
        { key: 'deviceCount', title: '设备数', dataIndex: 'deviceCount', width: 80 },
    ]
    if (props.includeOffline) cols.push({ key: 'status', title: '上架状态', width: 100 })
    return cols
})

const rowSelection = computed(() => ({
    selectedRowKeys: selectedIds.value,
    preserveSelectedRowKeys: true,
    onChange: (keys) => { selectedIds.value = keys },
    // 组合只能挂上架中套餐，已下架的勾选框置灰（原型 ⑨）
    getCheckboxProps: (record) => ({ disabled: record.status === 0 }),
}))

function fmtPrice(record) {
    const cent = record.isSubscription === 1 ? record.salePriceCny : record.salePriceCnyNoSub
    if (!cent) return record.isSubscription === 1 ? '免费' : '-'
    return `¥${(cent / 100).toFixed(2)}`
}

async function fetchCategoryOptions() {
    const res = await getPromoCategoryList(1)
    if (res.code === 0) {
        // 该接口返回 { list, total } 结构，不是数组（与 /promo/package/available 一致）
        categoryOptions.value = (res.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
}

async function fetchList() {
    loading.value = true
    try {
        const res = await getAvailablePackages({
            keyword: filterForm.keyword || undefined,
            categoryId: filterForm.categoryId || undefined,
            applicationDirection: filterForm.applicationDirection || undefined,
            page: 1,
            pageSize: 500,
            includeOffline: props.includeOffline ? 1 : undefined,
        })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
        }
    } catch {
        message.error('获取可投套餐失败')
    } finally {
        loading.value = false
    }
}

function handleConfirm() {
    emit('update:modelValue', props.multiple ? [...selectedIds.value] : selectedIds.value.slice(-1))
    visible.value = false
}

watch(visible, (val) => {
    if (!val) return
    filterForm.keyword = ''
    filterForm.categoryId = undefined
    filterForm.applicationDirection = undefined
    selectedIds.value = [...props.modelValue]
    fetchCategoryOptions()
    fetchList()
})
</script>

<template>
    <a-modal v-model:open="visible" :title="title" :width="960" :mask="{ closable: false }" destroy-on-hidden>
        <a-form :model="filterForm" layout="inline" style="margin-bottom: 12px">
            <a-form-item>
                <a-input v-model:value="filterForm.keyword" placeholder="套餐名称 / 套餐ID" allow-clear
                    @keyup.enter="fetchList" style="width: 220px" />
            </a-form-item>
            <a-form-item>
                <a-select v-model:value="filterForm.categoryId" placeholder="全部分类" allow-clear
                    :options="categoryOptions" @change="fetchList" style="width: 160px" />
            </a-form-item>
            <a-form-item>
                <a-select v-model:value="filterForm.applicationDirection" placeholder="全部方向" allow-clear
                    :options="[{ label: '设备', value: 1 }, { label: '用户', value: 2 }]" @change="fetchList"
                    style="width: 120px" />
            </a-form-item>
            <a-form-item>
                <a-button type="primary" @click="fetchList">
                    <template #icon><SearchOutlined /></template>查询
                </a-button>
            </a-form-item>
        </a-form>

        <a-table :data-source="tableData" :columns="columns" :loading="loading" :row-selection="rowSelection"
            bordered row-key="packageId" size="small" :scroll="{ y: 420 }" :pagination="false">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'applicationDirection'">
                    {{ record.applicationDirection === 1 ? '设备' : '用户' }}
                </template>
                <template v-else-if="column.key === 'price'">
                    {{ fmtPrice(record) }}
                </template>
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="record.status === 0 ? 'default' : 'green'">
                        {{ record.status === 0 ? '已下架' : '上架中' }}
                    </a-tag>
                </template>
            </template>
        </a-table>

        <div style="margin-top: 12px; color: #303133">已选 {{ selectedIds.length }} 个套餐</div>

        <template #footer>
            <a-button @click="visible = false">取消</a-button>
            <a-button type="primary" @click="handleConfirm">确定</a-button>
        </template>
    </a-modal>
</template>
