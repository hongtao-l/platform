<template>
    <hmContainer>
        <a-card>
            <a-form :model="searchForm" layout="inline">
                <a-form-item>
                    <a-input v-model:value="searchForm.title" placeholder="按标题/描述模糊搜索" allow-clear style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchForm.language" placeholder="请选择语言" allow-clear style="width: 140px"
                        :options="languageOptions" />
                </a-form-item>
                <a-form-item>
                    <searchProductSelect v-model="searchForm.productId" style="width: 320px" />
                </a-form-item>
                <a-form-item>
                    <a-space>
                        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
                        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>

        <a-card class="mt-12">
            <div class="flex justify-between items-center mb-12">
                <span></span>
                <a-button v-hasPermi="'product:networkUnit:add'" v-if="hasEditPermission" type="primary" @click="openAddDrawer">
                    <template #icon><PlusOutlined /></template>+ 新增配网单元
                </a-button>
            </div>
            <a-table :loading="loading" :data-source="tableData" :columns="columns" row-key="id" bordered
                :scroll="{ x: 1200 }"
                :pagination="{ current: searchForm.page, pageSize: searchForm.pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条` }"
                @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'unit'">
                        <div class="flex items-center gap-8">
                            <img v-if="record.icon" :src="record.icon" width="40" height="40" style="border-radius: 4px; object-fit: cover" />
                            <div>
                                <div>{{ record.title }}</div>
                                <div class="text-gray-400 text-12" v-if="record.remark">{{ record.remark }}</div>
                            </div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'language'">
                        <a-tag>{{ langMap[record.language] || record.language }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'setModes'">
                        <a-tag v-for="m in record.setModes" :key="m" class="mr-4 mb-4">
                            {{ modeMap[m] || m }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'priorMode'">
                        <a-tag v-if="record.priorMode > 0" color="success">
                            {{ modeMap[record.priorMode] || record.priorMode }}
                        </a-tag>
                        <span v-else class="text-gray-400">-</span>
                    </template>
                    <template v-else-if="column.key === 'stepCount'">
                        <a-button type="link" size="small" @click="openStepDrawer(record)">
                            {{ record.stepCount }} 步 <EditOutlined />
                        </a-button>
                    </template>
                    <template v-else-if="column.key === 'productCount'">
                        <a-button type="link" size="small" @click="openProductDrawer(record)">
                            {{ record.productCount }}个 <EditOutlined />
                        </a-button>
                    </template>
                    <template v-else-if="column.key === 'updatedAt'">
                        {{ formatterTime(record.updatedAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button v-hasPermi="'product:networkUnit:edit'" type="link" size="small" @click="openEditDrawer(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                        <a-button v-hasPermi="'product:networkUnit:delete'" type="link" size="small" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                    </template>
                </template>
            </a-table>
        </a-card>

        <NetworkUnitDrawer v-model:visible="drawerVisible" :editData="editData" @refresh="loadTableData" />
        <StepManageDrawer v-model:visible="stepDrawerVisible" :configData="currentConfig" @refresh="loadTableData" />
        <ProductAssociateDrawer v-model:visible="productDrawerVisible" :configData="currentConfig" @refresh="loadTableData" />
    </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { EditOutlined, DeleteOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app'
import {
    listProductNetworkConfigs,
    deleteProductNetworkConfig,
} from '@/api/productManage/networkUnit'
import NetworkUnitDrawer from './components/NetworkUnitDrawer.vue'
import StepManageDrawer from './components/StepManageDrawer.vue'
import ProductAssociateDrawer from './components/ProductAssociateDrawer.vue'
import searchProductSelect from '@/components/searchSelect/productSelect.vue'
import languageList from '@/components/multilingual/language.json'

const { message, modal } = App.useApp()

const appStore = useAppStore()

const hasEditPermission = computed(() => appStore.isPlatform || appStore.isCompany)

const langMap = Object.fromEntries(languageList.map(item => [Number(item.value), item.label]))
const languageOptions = Object.entries(langMap).map(([value, label]) => ({ value: Number(value), label }))

const modeMap = {
    1: 'AP', 2: '声音', 4: 'SmartLink', 8: '摄像机识别二维码',
    16: '局域网', 32: 'App扫码', 256: '蓝牙',
}

const formatterTime = (val) => {
    if (!val) return '-'
    return dayjs.unix(val).format('YYYY-MM-DD HH:mm')
}

const loading = ref(false)
const tableData = ref([])
const total = ref(0)

const searchForm = reactive({
    title: '',
    language: null,
    productId: '',
    page: 1,
    pageSize: 20,
})

const columns = [
    { key: 'id', title: 'ID', dataIndex: 'id', width: 80, align: 'center' },
    { key: 'unit', title: '配网单元', width: 200 },
    { key: 'language', title: '语言', dataIndex: 'language', width: 100, align: 'center' },
    { key: 'setModes', title: '配网模式', width: 180 },
    { key: 'priorMode', title: '优先配网模式', dataIndex: 'priorMode', width: 120, align: 'center' },
    { key: 'stepCount', title: '配置步骤', dataIndex: 'stepCount', width: 120, align: 'center' },
    { key: 'productCount', title: '关联产品', dataIndex: 'productCount', width: 120, align: 'center' },
    { key: 'updatedAt', title: '更新时间', dataIndex: 'updatedAt', width: 160, align: 'center' },
    { key: 'action', title: '操作', width: 140, align: 'center', fixed: 'right' },
]
if (!hasEditPermission.value) {
    columns.splice(columns.findIndex(c => c.key === 'action'), 1)
}

const loadTableData = async () => {
    loading.value = true
    try {
        const res = await listProductNetworkConfigs({
            title: searchForm.title || undefined,
            language: searchForm.language || undefined,
            productId: searchForm.productId || undefined,
            page: searchForm.page,
            pageSize: searchForm.pageSize,
        })
        if (res.code === 0) {
            tableData.value = res.data.list || []
            total.value = res.data.page?.totalCount || 0
        }
    } catch { } finally {
        loading.value = false
    }
}

const handleTableChange = (pag) => {
    searchForm.page = pag.current
    searchForm.pageSize = pag.pageSize
    loadTableData()
}

const handleSearch = () => {
    searchForm.page = 1
    loadTableData()
}

const handleReset = () => {
    searchForm.title = ''
    searchForm.language = null
    searchForm.productId = ''
    searchForm.page = 1
    loadTableData()
}

const drawerVisible = ref(false)
const editData = ref(null)

const openAddDrawer = () => {
    editData.value = null
    drawerVisible.value = true
}

const openEditDrawer = (row) => {
    editData.value = { ...row }
    drawerVisible.value = true
}

const handleDelete = (row) => {
    modal.confirm({
        title: '删除确认',
        content: `确定要删除配网单元「${row.title}」吗？删除后关联产品关系将同时清除。`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            await deleteProductNetworkConfig(row.id)
            message.success('已删除')
            loadTableData()
        },
    })
}

const stepDrawerVisible = ref(false)
const currentConfig = ref({})

const openStepDrawer = (row) => {
    currentConfig.value = { id: row.id, title: row.title, stepList: row.stepList }
    stepDrawerVisible.value = true
}

const productDrawerVisible = ref(false)

const openProductDrawer = (row) => {
    currentConfig.value = { id: row.id, title: row.title, setModes: row.setModes }
    productDrawerVisible.value = true
}

onMounted(() => {
    loadTableData()
})
</script>
