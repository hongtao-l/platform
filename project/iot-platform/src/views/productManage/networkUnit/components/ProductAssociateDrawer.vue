<template>
    <a-drawer
        v-model:open="visible"
        :title="'关联产品 — ' + (configData.title || '')"
        :size="850"
        destroy-on-hidden
    >
        <div class="mb-12">
            <a-button v-if="hasEditPermission" type="primary" @click="openAddModal"><template #icon><PlusOutlined /></template>+ 新增产品</a-button>
        </div>

        <a-table :loading="loading" :data-source="productList" :columns="columns" row-key="id" bordered
            :scroll="{ x: 600 }"
            :pagination="{ current: page.currentPage, pageSize: page.pageSize, total: page.total, showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条` }"
            @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'createdAt'">
                    {{ formatterTime(record.createdAt) }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" size="small" danger @click="handleRemove(record)"><template #icon><DeleteOutlined /></template>移除</a-button>
                </template>
            </template>
        </a-table>

        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
        </template>

        <ProductAssociateAddModal
            v-model:visible="addModalVisible"
            :configData="configData"
            @refresh="onProductAdded"
        />
    </a-drawer>
</template>

<script setup>
import { CloseOutlined, DeleteOutlined, PlusOutlined } from '@antdv-next/icons'
import { ref, reactive, watch, computed } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { useAppStore } from '@/stores/app'
import {
    listNetworkConfigProducts,
    deleteNetworkConfigProduct,
} from '@/api/productManage/networkUnit'
import ProductAssociateAddModal from './ProductAssociateAddModal.vue'

const { message, modal } = App.useApp()

const appStore = useAppStore()
const hasEditPermission = computed(() => appStore.isPlatform || appStore.isCompany)

const formatterTime = (val) => {
    if (!val) return '-'
    return dayjs.unix(val).format('YYYY-MM-DD HH:mm')
}

const props = defineProps({
    configData: { type: Object, required: true },
})
const emit = defineEmits(['refresh'])
const visible = defineModel('visible', { type: Boolean, default: false })

const loading = ref(false)
const productList = ref([])
const page = reactive({ currentPage: 1, pageSize: 20, total: 0 })

const columns = [
    { key: 'productName', title: '产品名称', dataIndex: 'productName', width: 150 },
    { key: 'productId', title: '产品ID', dataIndex: 'productId', width: 150 },
    { key: 'createdAt', title: '添加时间', dataIndex: 'createdAt', width: 180, align: 'center' },
    { key: 'action', title: '操作', width: 80, align: 'center', fixed: 'right' },
]
if (!hasEditPermission.value) {
    columns.splice(columns.findIndex(c => c.key === 'action'), 1)
}

const loadProducts = async () => {
    loading.value = true
    try {
        const res = await listNetworkConfigProducts({
            configId: props.configData.id,
            page: page.currentPage,
            pageSize: page.pageSize,
        })
        if (res.code === 0) {
            productList.value = res.data.list || []
            page.total = res.data.page?.totalCount || 0
        }
    } catch { } finally {
        loading.value = false
    }
}

const handleTableChange = (pag) => {
    page.currentPage = pag.current
    page.pageSize = pag.pageSize
    loadProducts()
}

watch(visible, (val) => {
    if (val) {
        page.currentPage = 1
        loadProducts()
    }
})

const handleRemove = (row) => {
    modal.confirm({
        title: '移除确认',
        content: `确定移除产品「${row.productName}」的关联？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            await deleteNetworkConfigProduct(row.id)
            message.success('已移除')
            loadProducts()
            emit('refresh')
        },
    })
}

const addModalVisible = ref(false)

const openAddModal = () => {
    addModalVisible.value = true
}

const onProductAdded = () => {
    loadProducts()
    emit('refresh')
}
</script>
