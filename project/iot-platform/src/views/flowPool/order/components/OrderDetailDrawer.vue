<script setup>
import { computed, ref, watch } from 'vue'
import { CloseOutlined } from '@antdv-next/icons'
import { getOrderDetail } from '@/api/flowPool/order.js'
import {
    ORDER_STATUS,
    PAYMENT_CHANNEL,
    formatAmount,
    formatTime,
} from '../../constants.js'

const props = defineProps({
    orderId: { type: [Number, String], default: undefined },
})
const visible = defineModel('open', { default: false })

const loading = ref(false)
const detail = ref(null)

const order = computed(() => detail.value?.order || {})
const refunds = computed(() => detail.value?.refunds || [])

const statusMeta = computed(() => ORDER_STATUS[order.value.status] || { label: '-', color: 'default' })

const orderItems = computed(() => [
    { key: 'orderNo', label: '订单号', content: order.value.orderNo || '-' },
    { key: 'status', label: '订单状态' },
    { key: 'iccid', label: 'ICCID', content: order.value.iccid || '-' },
    { key: 'msisdn', label: 'MSISDN', content: order.value.msisdn || '-' },
    { key: 'packageName', label: '套餐', content: order.value.packageName || '-' },
    { key: 'appName', label: '投放 App', content: order.value.appName || '-' },
    { key: 'companyName', label: '所属企业', content: order.value.companyName || '-' },
    { key: 'paymentChannel', label: '支付渠道', content: PAYMENT_CHANNEL[order.value.paymentChannel] || '-' },
    { key: 'currency', label: '币种', content: order.value.currency || '-' },
    { key: 'amount', label: '金额', content: formatAmount(order.value.amount, order.value.currency) },
    { key: 'paidAt', label: '支付时间', content: formatTime(order.value.paidAt) },
    { key: 'createdAt', label: '下单时间', content: formatTime(order.value.createdAt) },
])

const refundColumns = [
    { title: '退款单号', dataIndex: 'refundNo', key: 'refundNo', width: 180 },
    { title: '退款方式', key: 'refundType', width: 100 },
    { title: '支付渠道', key: 'paymentChannel', width: 120 },
    { title: '币种', dataIndex: 'currency', key: 'currency', width: 80 },
    { title: '退款金额', key: 'amount', width: 120 },
    { title: '退款时间', dataIndex: 'refundedAt', key: 'refundedAt', width: 170 },
]

async function getDetail() {
    if (!props.orderId) return
    loading.value = true
    try {
        const res = await getOrderDetail(props.orderId)
        if (res.code === 0) detail.value = res.data || null
    } finally {
        loading.value = false
    }
}

watch(visible, (val) => {
    if (!val) return
    detail.value = null
    getDetail()
})
</script>

<template>
    <a-drawer v-model:open="visible" :size="760" title="订单详情" destroy-on-hidden>
        <a-spin :spinning="loading">
            <a-descriptions :items="orderItems" :column="2" bordered size="small" class="mb-16">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'status'">
                        <a-tag :color="statusMeta.color">{{ statusMeta.label }}</a-tag>
                    </template>
                    <template v-else>{{ item.content }}</template>
                </template>
            </a-descriptions>

            <a-alert type="info" show-icon class="mb-16" title="退款由 C 端发起并经 API 同步，后台仅展示退款单信息。" />

            <a-divider title-placement="start">退款单</a-divider>
            <a-table :data-source="refunds" :columns="refundColumns" bordered row-key="id" :pagination="false"
                :scroll="{ x: 750 }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'refundType'">
                        {{ Number(record.refundType) === 2 ? '部分退款' : '全额退款' }}
                    </template>
                    <template v-else-if="column.key === 'paymentChannel'">
                        {{ PAYMENT_CHANNEL[record.paymentChannel] || '-' }}
                    </template>
                    <template v-else-if="column.key === 'amount'">
                        {{ formatAmount(record.amount, record.currency) }}
                    </template>
                    <template v-else-if="column.key === 'refundedAt'">
                        {{ formatTime(record.refundedAt) }}
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无退款单" />
                </template>
            </a-table>
        </a-spin>

        <template #footer>
            <div class="flex justify-end">
                <a-button @click="visible = false">
                    <template #icon>
                        <CloseOutlined />
                    </template>关闭
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>
