<script setup>
import { ref, watch, computed } from "vue"
import { SearchOutlined, ReloadOutlined, CloseOutlined, CheckOutlined } from "@antdv-next/icons"
import { getPackageList } from "@/api/packages/package"

const props = defineProps({
    productInfo: { type: Object, default: () => ({}) },
    row: { type: Object, default: null }
})

const drawerVisible = defineModel({ type: Boolean })

const pkgLoading = ref(false)
const pkgList = ref([])
const pkgTotal = ref(0)
const pkgPage = ref(1)
const pkgPageSize = ref(10)
const pkgSearchName = ref("")
const pkgSearchId = ref("")
const pkgSelectedKeys = ref([])

// 行 key 以套餐ID（packageId）为准
const pkgRowKey = (record) => record.packageId

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
// pagination 只做纯配置，翻页事件由 a-table 的 @change 触发
const pkgPagination = computed(() => ({
    current: pkgPage.value,
    pageSize: pkgPageSize.value,
    total: pkgTotal.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// a-table @change 回调（首参为 pager 对象）
function handleTableChange(pager) {
    pkgPage.value = pager.current
    pkgPageSize.value = pager.pageSize
    loadPackageList()
}

// 抽屉打开时初始化状态并加载列表
watch(drawerVisible, async (val) => {
    if (val) {
        pkgSearchName.value = ""
        pkgSearchId.value = ""
        pkgPage.value = 1
        await loadPackageList()
        // 数据加载完成后回显已绑定套餐
        const currentId = (props.row?.serviceList || [])[0]?.PackageID || null
        pkgSelectedKeys.value = currentId ? [currentId] : []
    }
})

async function loadPackageList() {
    pkgLoading.value = true
    try {
        const res = await getPackageList({
            name: pkgSearchName.value || undefined,
            packageId: pkgSearchId.value || undefined,
            companyId: props.productInfo.companyId,
            page: pkgPage.value,
            pageSize: pkgPageSize.value,
        })
        if (res.code === 0) {
            pkgList.value = res.data?.list ?? []
            pkgTotal.value = res.data?.page?.totalCount ?? 0
        }
    } finally {
        pkgLoading.value = false
    }
}

function resetPkgSearch() {
    pkgSearchName.value = ""
    pkgSearchId.value = ""
    pkgPage.value = 1
    loadPackageList()
}

// 单选行配置（radio 列由 rowSelection 自动渲染，onChange 返回所选行 key）
const pkgRowSelection = computed(() => ({
    type: 'radio',
    selectedRowKeys: pkgSelectedKeys.value,
    onChange: (keys) => {
        pkgSelectedKeys.value = keys
    },
}))

// 点击整行选中（@row 等价 onRow：每次渲染按行调用并返回行 props，不能在其中直接改状态）
const handlePkgRowProps = (record) => ({
    style: { cursor: 'pointer' },
    onClick: () => {
        const key = pkgRowKey(record)
        if (pkgSelectedKeys.value[0] !== key) {
            pkgSelectedKeys.value = [key]
        }
    },
})

function confirmPackageSelect() {
    const selected = pkgSelectedKeys.value[0]
    if (selected && props.row) {
        ;(props.row.serviceList || []).forEach(s => {
            s.PackageID = selected
        })
    }
    drawerVisible.value = false
}

const columns = computed(() => [
    { title: '套餐ID', dataIndex: 'packageId', key: 'packageId', width: 120 },
    { title: '套餐名称', dataIndex: 'name', key: 'name', width: 140 },
    { title: '描述', dataIndex: 'descr', key: 'descr', width: 160, ellipsis: true },
])
</script>
<template>
    <a-drawer v-model:open="drawerVisible" title="关联套餐" placement="right" :size="560" :mask="{ closable: false }">
        <div class="flex gap-8 mb-16">
            <a-input v-model:value="pkgSearchName" placeholder="套餐名称" allow-clear style="flex:1"
                @keyup.enter="loadPackageList" />
            <a-input v-model:value="pkgSearchId" placeholder="套餐ID" allow-clear style="flex:1"
                @keyup.enter="loadPackageList" />
            <a-button type="primary" @click="loadPackageList">
                <template #icon><SearchOutlined /></template>
                查询
            </a-button>
            <a-button @click="resetPkgSearch">
                <template #icon><ReloadOutlined /></template>
                重置
            </a-button>
        </div>
        <a-table :data-source="pkgList" :columns="columns" :loading="pkgLoading" bordered
            :pagination="pkgPagination" :row-key="pkgRowKey" :row-selection="pkgRowSelection"
            @row="handlePkgRowProps" @change="handleTableChange" />
        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="drawerVisible = false">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" @click="confirmPackageSelect">
                    <template #icon><CheckOutlined /></template>确认
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>
