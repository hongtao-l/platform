<script setup>
import { CloseOutlined, EyeOutlined } from '@antdv-next/icons'
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { deploy, fmtUnix, fmtUnixUTC } from '@/utils/index.js'
import { resolveSubscriptionType } from '@/utils/orderSubscription.js'
import { getCustomerVasOrderDetail } from '@/api/customer/orderQuery.js'
import { channelKV } from '@/views/applicationService/merchant/enmu.js'
import { trialDurationText, trialTag } from '@/utils/orderTrial.js'

const { message } = App.useApp()

const visible = defineModel()

const props = defineProps({
    orderId: {
        type: String,
        default: ''
    }
})

const fmtPrice = (fen) => fen != null ? (fen / 100).toFixed(2) : '-'

const statusMap = {
    1: { label: '已支付', color: 'green' },
    2: { label: '已全额退款', color: 'red' },
    3: { label: '已部分退款', color: 'gold' },
    4: { label: '已作废', color: 'default' },
}

const paymentMethodMap = { 1: '平台收款', 2: '企业自收款' }
const trialStatusMap = { 0: "无", 1: '试用中', 2: '试用结束' }
const packageStatusMap = { 1: '待生效', 2: '生效中', 3: '已失效' }

// ==================== 详情数据 ====================
const detail = ref({})
const loading = ref(true)

const orderStatus = computed(() => statusMap[detail.value.status] || { label: '-', color: 'default' })
const currencyLabel = computed(() => {
    const map = { CNY: '人民币', USD: '美元' }
    const c = detail.value.paymentInfo?.currency
    return map[c] || c || '-'
})
const currencySymbol = computed(() => {
    const map = { CNY: '¥', USD: '$' }
    const c = detail.value.paymentInfo?.currency
    return map[c] || c || ''
})

watch(visible, async (val) => {
    if (!val) {
        detail.value = {}
        return
    }
    reloadOrder(props.orderId)
});
async function reloadOrder(orderId) {
    try {
        loading.value = true
        const res = await getCustomerVasOrderDetail(orderId)
        await deploy(1000)
        detail.value = res.data || {}
    } finally {
        loading.value = false
    }
}

// ==================== 详情描述项 ====================
const baseItems = computed(() => [
    { key: 'orderId', label: '订单编号', content: detail.value.orderId || '-' },
    { key: 'status', label: '订单状态' },
    { key: 'createdAtUTC', label: '创建时间(UTC)', content: fmtUnixUTC(detail.value.createdAt) },
    { key: 'createdAtLocal', label: '创建时间(Local)', content: fmtUnix(detail.value.createdAt) },
    { key: 'appName', label: '下单应用', content: detail.value.appName || '-' },
    { key: 'appId', label: 'APPID', content: detail.value.appId || '-' },
    { key: 'appCompanyName', label: 'App企业', content: detail.value.appCompanyName || '-' },
    { key: 'appCompanyId', label: 'App企业ID', content: detail.value.appCompanyId || '-' },
    { key: 'paymentMethod', label: '收款方式', content: paymentMethodMap[detail.value.paymentMethod] ?? detail.value.paymentMethod ?? '-' },
    { key: 'productName', label: '产品名称', content: detail.value.productName || '-' },
    { key: 'productId', label: '产品ID', content: detail.value.productId || '-' },
])

const packageItems = computed(() => [
    { key: 'packageName', label: '套餐名称', content: detail.value.packageInfo?.packageName || '-' },
    { key: 'packageId', label: '套餐ID', content: detail.value.packageInfo?.packageId || '-' },
    { key: 'applicationDirection', label: '应用方向', content: detail.value.packageInfo?.applicationDirection === 1 ? '设备套餐' : detail.value.packageInfo?.applicationDirection === 2 ? '用户套餐' : '-' },
    { key: 'serviceDuration', label: '生效时长', content: `${detail.value.packageInfo?.serviceDuration ?? '-'}${detail.value.packageInfo?.serviceDurationUnit === 1 ? '天' : detail.value.packageInfo?.serviceDurationUnit === 2 ? '月' : detail.value.packageInfo?.serviceDurationUnit === 3 ? '年' : ''}` },
    { key: 'isTrial', label: '是否试用', content: trialTag(detail.value.isTrial).label },
    { key: 'trialDuration', label: '试用时长', content: trialDurationText(detail.value.trialDuration, detail.value.trialUnit) },
    { key: 'releaseArea', label: '上架区域', content: detail.value.packageInfo?.releaseArea === 1 ? '国内' : detail.value.packageInfo?.releaseArea === 2 ? '海外' : detail.value.packageInfo?.releaseArea === 3 ? '全球通用' : '-' },
    { key: 'isSubscription', label: '订阅类型', content: resolveSubscriptionType(detail.value) },
    { key: 'salePrice', label: detail.value.packageInfo?.isSubscription === 1 ? '订阅售价' : '售价', content: `￥${fmtPrice(detail.value.packageInfo?.salePriceCNY)}, $${fmtPrice(detail.value.packageInfo?.salePriceUSD)}` },
    { key: 'noSubscriptionPrice', label: '不订阅售价', content: `￥${fmtPrice(detail.value.packageInfo?.noSubscriptionPriceCNY)}, $${fmtPrice(detail.value.packageInfo?.noSubscriptionPriceUSD)}` },
    { key: 'iapAppleKey', label: '苹果内购key', content: detail.value.packageInfo?.iapAppleKey || '-' },
    { key: 'iapGoogleKey', label: '谷歌内购key', content: detail.value.packageInfo?.iapGoogleKey || '-' },
    { key: 'iapWechatKey', label: '微信内购key', content: detail.value.packageInfo?.iapWechatKey || '-' },
    { key: 'packageStatus', label: '套餐状态', content: packageStatusMap[detail.value.packageInfo?.packageStatus] ?? '-' },
])

const userItems = computed(() => [
    { key: 'productName', label: '产品名称', content: detail.value.productName || '-' },
    { key: 'productId', label: '产品ID', content: detail.value.productId || '-' },
    { key: 'deviceCompanyName', label: '设备企业', content: detail.value?.deviceCompanyName || '-' },
    { key: 'deviceCompanyId', label: '设备企业ID', content: detail.value?.deviceCompanyId || '-' },
    { key: 'license', label: 'License', content: detail.value.license || '-' },
    { key: 'userRegion', label: '所在区域', content: detail.value.userInfo?.userRegion || '-' },
])

const paymentItems = computed(() => [
    { key: 'paymentChannel', label: '支付通道', content: channelKV[detail.value.paymentInfo?.paymentChannel] || detail.value.paymentInfo?.paymentChannel || '-' },
    { key: 'currency', label: '支付币种', content: currencyLabel.value },
    { key: 'amount', label: '支付金额', content: `${currencySymbol.value}${fmtPrice(detail.value.paymentInfo?.amount)}` },
    { key: 'outTradeNo', label: '支付单号', content: detail.value.paymentInfo?.outTradeNo || '-' },
    { key: 'createdAt', label: '业务支付时间(UTC)', content: fmtUnixUTC(detail.value.paymentInfo?.createdAt) },
    { key: 'createdAtLocal', label: '业务支付时间(Local)', content: fmtUnix(detail.value.paymentInfo?.createdAt) },
    { key: 'paymentTime', label: '实际支付时间(UTC)', content: fmtUnixUTC(detail.value.paymentInfo?.paymentTime) },
    { key: 'paymentTimeLocal', label: '实际支付时间(Local)', content: fmtUnix(detail.value.paymentInfo?.paymentTime) },
])

const templateColumns = [
    { title: '套餐服务ID', key: 'serviceId', dataIndex: 'serviceId' },
    { title: '套餐服务', key: 'templateName', dataIndex: 'templateName' },
    { title: '服务类型', key: 'serviceName', dataIndex: 'serviceName' },
    { title: '平台成本', key: 'cost' },
]

const refundColumns = [
    { title: '退款币种', key: 'currency', dataIndex: 'currency', width: 100 },
    { title: '退款金额', key: 'amount', width: 100 },
    { title: '退款时间(UTC)', key: 'refundTimeUTC', width: 160 },
    { title: '退款时间(Local)', key: 'refundTimeLocal', width: 160 },
]

const relateOrderColumns = [
    { title: '订单编号', key: 'orderId', dataIndex: 'orderId', width: 260, ellipsis: true },
    { title: '订单状态', key: 'status', width: 100 },
    { title: '支付时间(UTC)', key: 'paymentTimeUTC', width: 160 },
    { title: '支付币种', key: 'currency', dataIndex: 'currency', width: 100 },
    { title: '支付金额', key: 'amount', width: 100 },
    { title: '是否订阅', key: 'isSubscribe', width: 100 },
    { title: '创建时间(UTC)', key: 'createAtUTC', width: 160 },
    { title: '操作', key: 'action', width: 160 },
]
</script>

<template>
    <a-modal v-model:open="visible" title="订单详情" :width="900" :mask="{ closable: false }">
        <a-spin :spinning="loading">
        <div class="detail-body">
            <!-- 基础信息 -->
            <div class="section-title">基础信息</div>
            <a-descriptions :column="2" bordered class="mb-24" :items="baseItems">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'status'">
                        <a-tag :color="orderStatus.color">{{ orderStatus.label }}</a-tag>
                    </template>
                    <template v-else>{{ item.content }}</template>
                </template>
            </a-descriptions>

            <!-- 商品信息 -->
            <div class="section-title">套餐信息</div>
            <a-descriptions :column="2" bordered class="mb-24" :items="packageItems" />

            <div class="section-title">套餐服务</div>
            <a-table :data-source="detail.templateList || []" :columns="templateColumns" row-key="serviceId" bordered size="small" :pagination="false" class="mb-24">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'cost'">
                        ¥{{ fmtPrice(record.basePriceCNY) }}, ${{ fmtPrice(record.basePriceUSD) }}
                    </template>
                </template>
                <template #emptyText>暂无数据</template>
            </a-table>

            <!-- 用户信息 -->
            <div class="section-title">设备&用户信息</div>
            <a-descriptions :column="2" bordered class="mb-24" :items="userItems" />

            <!-- 支付信息 -->
            <div class="section-title">支付信息</div>
            <a-descriptions :column="2" bordered class="mb-24" :items="paymentItems" />

            <!-- 退款记录 -->
            <div class="section-title">退款记录</div>
            <a-table :data-source="detail.refundList || []" :columns="refundColumns" row-key="currency" bordered size="small" :pagination="false" class="mb-24">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'amount'">{{ fmtPrice(record.amount) }}</template>
                    <template v-else-if="column.key === 'refundTimeUTC'">{{ fmtUnixUTC(record.refundTime) }}</template>
                    <template v-else-if="column.key === 'refundTimeLocal'">{{ fmtUnix(record.refundTime) }}</template>
                </template>
                <template #emptyText>暂无退款记录</template>
            </a-table>

            <!-- 订阅记录 -->
            <div class="section-title">订阅记录</div>
            <a-table :data-source="detail.relateOrderList || []" :columns="relateOrderColumns" row-key="orderId" bordered size="small" :pagination="false">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'status'">
                        <a-tag :color="(statusMap[record.orderStatus] || {}).color">{{ (statusMap[record.orderStatus] || {}).label || '-' }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'paymentTimeUTC'">{{ fmtUnixUTC(record.paymentTime) }}</template>
                    <template v-else-if="column.key === 'amount'">{{ fmtPrice(record.amount) }}</template>
                    <template v-else-if="column.key === 'isSubscribe'">{{ record.isSubscribe === 1 ? '是' : '否' }}</template>
                    <template v-else-if="column.key === 'createAtUTC'">{{ fmtUnixUTC(record.createAt) }}</template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="reloadOrder(record.orderId)"><template #icon><EyeOutlined /></template>查看详情</a-button>
                    </template>
                </template>
                <template #emptyText>暂无订阅记录</template>
            </a-table>
        </div>
        </a-spin>

        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.section-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 12px;
    padding-left: 2px;
}
</style>
