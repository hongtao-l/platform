<script setup>
import { ref, watch, computed } from 'vue'
import { PlusOutlined } from '@antdv-next/icons'
import { getChargebackList } from '@/api/finance/index.js'
import { fen2yuan, formatDateTime } from '@/utils/index.js'
import ChargebackModal from './ChargebackModal.vue'

const visible = defineModel({ default: false })
const props = defineProps({
    companyId: { type: String, default: '' },
    companyName: { type: String, default: '' },
    currentBalance: { type: Number, default: 0 },
})
const emit = defineEmits(['success'])

const loading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const modalVisible = ref(false)

function directionTag(type) {
    return type === 1 ? { text: '冲入正数', color: 'green' } : { text: '冲入负数', color: 'red' }
}

async function loadList() {
    if (!props.companyId) return
    loading.value = true
    try {
        const res = await getChargebackList({
            companyId: props.companyId,
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

function onChargebackSuccess() {
    modalVisible.value = false
    page.value = 1
    loadList()
    emit('success')
}

watch(visible, (val) => {
    if (val && props.companyId) {
        page.value = 1
        loadList()
    }
})

const columns = [
    { key: 'createdAt', title: '时间', width: 160 },
    { key: 'type', title: '方向', width: 100, align: 'center' },
    { key: 'amount', title: '金额', width: 120 },
    { key: 'remark', title: '原因', dataIndex: 'remark', width: 180, ellipsis: true },
    { key: 'operatorName', title: '操作人', dataIndex: 'operatorName', width: 120 },
]

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    loadList()
}
</script>

<template>
    <a-drawer v-model:open="visible" :title="`冲账管理 - ${companyName || ''}`" :size="700" destroy-on-hidden>
        <div class="mb-16">
            <a-button type="primary" @click="modalVisible = true">
                <template #icon><PlusOutlined /></template>发起冲账
            </a-button>
        </div>

        <a-table :data-source="list" :columns="columns" :loading="loading" bordered :pagination="tablePagination"
            :scroll="{ x: 680 }" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'createdAt'">{{ formatDateTime(record.createdAt) }}</template>
                <template v-else-if="column.key === 'type'">
                    <a-tag :color="directionTag(record.type).color">{{ directionTag(record.type).text }}</a-tag>
                </template>
                <template v-else-if="column.key === 'amount'">
                    <span :style="{ color: record.type === 1 ? '#67c23a' : '#f56c6c', fontWeight: 600 }">
                        {{ record.type === 1 ? '+' : '-' }}¥{{ fen2yuan(record.amount) }}
                    </span>
                </template>
            </template>
            <template #emptyText>暂无冲账记录</template>
        </a-table>

        <ChargebackModal v-model="modalVisible" :company-id="companyId" :company-name="companyName"
            :current-balance="currentBalance" @success="onChargebackSuccess" />
    </a-drawer>
</template>
