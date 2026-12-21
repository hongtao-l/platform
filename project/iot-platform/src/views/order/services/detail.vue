<script setup>
import { deploy, fmtUnix, fmtUnixUTC } from '@/utils/index.js'
import { resolveSubscriptionType } from '@/utils/orderSubscription.js'
import { getServicesOrderDetail } from '@/api/order/services.js'
import { orderSourceTags, applicationDirectionTags, subscriptionTag } from './helper.js'
import { trialDurationText, trialTag } from '@/utils/orderTrial.js'
import { channelKV } from '@/views/applicationService/merchant/enmu.js'
import { EyeOutlined, CloseOutlined } from "@antdv-next/icons"
const visible = defineModel()

const props = defineProps({
    orderId: {
        type: String,
        default: ''
    }
})

const fmtPrice = (fen) => fen != null ? (fen / 100).toFixed(2) : '-'

const statusMap = {
    1: { label: '已支付', color: 'success' },
    2: { label: '已全额退款', color: 'error' },
    3: { label: '已部分退款', color: 'warning' },
    4: { label: '已作废', color: 'default' },
}

const paymentMethodMap = { 1: '企业自收款', 2: '平台代收款' }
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

// ==================== 描述项 ====================
const basicItems = computed(() => {
    const d = detail.value
    return [
        { key: 'orderId', label: '订单编号', content: d.orderId || '-' },
        { key: 'status', label: '订单状态', content: '' },
        { key: 'appName', label: '下单应用', content: d.appName || '-' },
        { key: 'appId', label: 'APPID', content: d.appId || '-' },
        { key: 'appCompanyName', label: 'App企业', content: d.appCompanyName || '-' },
        { key: 'appCompanyId', label: 'App企业ID', content: d.appCompanyId || '-' },
        { key: 'paymentMethod', label: '收款方式', content: paymentMethodMap[d.paymentMethod] ?? d.paymentMethod ?? '-' },
        { key: 'orderSource', label: '订单来源', content: '' },
        { key: 'productName', label: '产品名称', content: d.productName || '-' },
        { key: 'productId', label: '产品ID', content: d.productId || '-' },
    ]
})

const packageItems = computed(() => {
    const d = detail.value
    const p = d.packageInfo || {}
    const items = [
        { key: 'packageName', label: '套餐名称', content: p.packageName || '-' },
        { key: 'packageId', label: '套餐ID', content: p.packageId || '-' },
        { key: 'applicationDirection', label: '应用方向', content: '' },
        { key: 'serviceDuration', label: '生效时长', content: `${p.serviceDuration || ''}${p.serviceDurationUnit === 1 ? '天' : p.serviceDurationUnit === 2 ? '月' : p.serviceDurationUnit === 3 ? '年' : ''}` },
        { key: 'isTrial', label: '是否试用', content: trialTag(d.isTrial).label },
        { key: 'trialDuration', label: '试用时长', content: trialDurationText(d.trialDuration, d.trialUnit) },
        { key: 'releaseArea', label: '上架区域', content: p.releaseArea === 1 ? '国内' : p.releaseArea === 2 ? '海外' : p.releaseArea === 3 ? '全球通用' : '-' },
        { key: 'isSubscription', label: '订阅类型', content: resolveSubscriptionType(detail.value) },
        { key: 'salePrice', label: p.isSubscription === 1 ? '订阅售价' : '售价', content: `￥${fmtPrice(p.salePriceCNY)}, $${fmtPrice(p.salePriceUSD)}` },
    ]
    if (p.isSubscription === 1) {
        items.push({ key: 'noSubscriptionPrice', label: '不订阅售价', content: `￥${fmtPrice(p.noSubscriptionPriceCNY)}, $${fmtPrice(p.noSubscriptionPriceUSD)}` })
    }
    items.push(
        { key: 'packageBaseFee', label: '套餐底价', content: `￥${fmtPrice(p.packageBaseFeeCNY)}, $${fmtPrice(p.packageBaseFeeUSD)}` },
        { key: 'iapAppleKey', label: '苹果内购key', content: p.iapAppleKey || '-' },
        { key: 'iapGoogleKey', label: '谷歌内购key', content: p.iapGoogleKey || '-' },
        { key: 'iapWechatKey', label: '微信内购key', content: p.iapWechatKey || '-' },
        { key: 'packageStatus', label: '套餐状态', content: packageStatusMap[p.packageStatus] ?? '-' },
    )
    return items
})

const userItems = computed(() => {
    const d = detail.value
    return [
        { key: 'productName', label: '产品名称', content: d.productName || '-' },
        { key: 'productId', label: '产品ID', content: d.productId || '-' },
        { key: 'deviceCompanyName', label: '设备企业', content: d.deviceCompanyName || '-' },
        { key: 'deviceCompanyId', label: '设备企业ID', content: d.deviceCompanyId || '-' },
        { key: 'license', label: 'License', content: d.license || '-' },
        { key: 'userRegion', label: '所在区域', content: d.userInfo?.userRegion || '-' },
    ]
})

const paymentItems = computed(() => {
    const pi = detail.value.paymentInfo || {}
    return [
        { key: 'paymentChannel', label: '支付通道', content: channelKV[pi.paymentChannel] || pi.paymentChannel || '-' },
        { key: 'currency', label: '支付币种', content: currencyLabel.value },
        // 订单金额（原价）− 优惠金额 = 支付金额；未用券时订单金额与支付金额同值
        { key: 'orderAmount', label: '订单金额', content: `${currencySymbol.value}${fmtPrice(pi.orderAmount)}` },
        // ⚠️「是否用券」以券码是否为空判定，不得用优惠金额 === 0 判定
        //（折扣率 1.0000 的折扣券优惠金额恰好为 0，技术方案决策 D5）
        {
            key: 'discountAmount', label: '优惠金额',
            content: pi.couponCode ? `${currencySymbol.value}${fmtPrice(pi.discountAmount)}` : '-',
        },
        { key: 'amount', label: '支付金额', content: `${currencySymbol.value}${fmtPrice(pi.amount)}` },
        { key: 'couponCode', label: '优惠券码', content: pi.couponCode || '-' },
        { key: 'outTradeNo', label: '支付单号', content: pi.outTradeNo || '-' },
        { key: 'paymentTimeUTC', label: '支付时间(UTC)', content: fmtUnixUTC(pi.paymentTime) },
        { key: 'paymentTimeLocal', label: '支付时间(Local)', content: fmtUnix(pi.paymentTime) },
        // 同步时间 = order.created_at（订单入库/同步时间），口径固定 UTC
        { key: 'syncTimeUTC', label: '同步时间(UTC)', content: fmtUnixUTC(pi.createdAt) },
    ]
})

// ==================== 表格列 ====================
const serviceColumns = [
    { title: '套餐模版ID', dataIndex: 'templateId', key: 'templateId' },
    { title: '套餐模版名称', dataIndex: 'templateName', key: 'templateName' },
    { title: '套餐服务ID', dataIndex: 'serviceId', key: 'serviceId' },
    { title: '服务类型', dataIndex: 'serviceName', key: 'serviceName' },
    { title: '平台成本', key: 'cost' },
]

const refundColumns = [
    { title: '退款币种', dataIndex: 'currency', key: 'currency', width: 100 },
    { title: '退款金额', key: 'amount', width: 100 },
    { title: '退款时间(UTC)', key: 'refundTimeUTC', width: 160 },
    { title: '退款时间(Local)', key: 'refundTimeLocal', width: 160 },
]

const relateOrderColumns = [
    { title: '订单编号', dataIndex: 'orderId', key: 'orderId', width: 260, ellipsis: true },
    { title: '订单状态', key: 'orderStatus', width: 110 },
    { title: '支付时间(UTC)', key: 'paymentTimeUTC', width: 180 },
    { title: '支付币种', dataIndex: 'currency', key: 'currency', width: 100 },
    { title: '支付金额', key: 'amount', width: 100 },
    { title: '是否订阅', key: 'isSubscribe', width: 100 },
    { title: '创建时间(UTC)', key: 'createAt', width: 180 },
    { title: '操作', key: 'action', width: 160 },
]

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
        const res = await getServicesOrderDetail(orderId)
        await deploy(1000)
        detail.value = res.data || {}
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="visible" title="订单详情" width="900px" :mask="{ closable: false }">
        <div class="detail-body">
            <a-spin :spinning="loading">
                <!-- 基础信息 -->
                <div class="section-title">基础信息</div>
                <a-descriptions :column="2" bordered class="mb-24" :items="basicItems">
                    <template #contentRender="{ item }">
                        <template v-if="item.key === 'status'">
                            <a-tag :color="orderStatus.color">{{ orderStatus.label }}</a-tag>
                        </template>
                        <template v-else-if="item.key === 'orderSource'">
                            <div v-if="orderSourceTags(detail).length" class="tag-stack">
                                <a-tag v-for="(t, i) in orderSourceTags(detail)" :key="i" :color="t.color">{{ t.label
                                }}</a-tag>
                            </div>
                            <span v-else>-</span>
                        </template>
                        <template v-else>{{ item.content }}</template>
                    </template>
                </a-descriptions>

                <!-- 商品信息 -->
                <div class="section-title">套餐信息</div>
                <a-descriptions :column="2" bordered class="mb-24" :items="packageItems">
                    <template #contentRender="{ item }">
                        <template v-if="item.key === 'applicationDirection'">
                            <div v-if="applicationDirectionTags(detail).length" class="tag-stack">
                                <a-tag v-for="(t, i) in applicationDirectionTags(detail)" :key="i" :color="t.color">{{
                                    t.label }}</a-tag>
                            </div>
                            <span v-else>-</span>
                        </template>
                        <template v-else>{{ item.content }}</template>
                    </template>
                </a-descriptions>

                <div class="section-title">套餐服务</div>
                <a-table :data-source="detail.templateList" bordered :columns="serviceColumns"
                    :row-key="(record) => `${record.templateId || 0}-${record.serviceId || ''}`"
                    :pagination="false" :scroll="{ x: 700 }">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'cost'">
                            ¥{{ fmtPrice(record.basePriceCNY) }}, ${{ fmtPrice(record.basePriceUSD) }}
                        </template>
                    </template>
                </a-table>

                <!-- 用户信息 -->
                <div class="section-title mt-24">设备&用户信息</div>
                <a-descriptions :column="2" bordered class="mb-24" :items="userItems" />

                <!-- 支付信息 -->
                <div class="section-title">支付信息</div>
                <a-descriptions :column="2" bordered class="mb-24" :items="paymentItems" />

                <!-- 退款记录 -->
                <div class="section-title">退款记录</div>
                <a-table :data-source="detail.refundList || []" bordered class="mb-24" :columns="refundColumns"
                    :pagination="false" :scroll="{ x: 600 }">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'amount'">{{ fmtPrice(record.amount) }}</template>
                        <template v-else-if="column.key === 'refundTimeUTC'">{{ fmtUnixUTC(record.refundTime)
                            }}</template>
                        <template v-else-if="column.key === 'refundTimeLocal'">{{ fmtUnix(record.refundTime)
                            }}</template>
                    </template>
                    <template #emptyText>暂无退款记录</template>
                </a-table>

                <!-- 订阅记录 -->
                <div class="section-title">订阅记录</div>
                <a-table :data-source="detail.relateOrderList || []" bordered :columns="relateOrderColumns"
                    row-key="orderId" :pagination="false" :scroll="{ x: 1200 }">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'orderStatus'">
                            <a-tag :color="(statusMap[record.orderStatus] || {}).color || 'default'">
                                {{ (statusMap[record.orderStatus] || {}).label || '-' }}
                            </a-tag>
                        </template>
                        <template v-else-if="column.key === 'paymentTimeUTC'">{{ fmtUnixUTC(record.paymentTime)
                            }}</template>
                        <template v-else-if="column.key === 'amount'">{{ fmtPrice(record.amount) }}</template>
                        <template v-else-if="column.key === 'isSubscribe'">{{ subscriptionTag(record.isSubscribe).label
                            }}</template>
                        <template v-else-if="column.key === 'createAt'">{{ fmtUnixUTC(record.createAt) }}</template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" size="small" class="p-0" @click="reloadOrder(record.orderId)">
                                <template #icon>
                                    <EyeOutlined />
                                </template>查看详情
                            </a-button>
                        </template>
                    </template>
                    <template #emptyText>暂无订阅记录</template>
                </a-table>
            </a-spin>
        </div>

        <template #footer>
            <a-button @click="visible = false">
                <template #icon>
                    <CloseOutlined />
                </template>关闭
            </a-button>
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

/* 多 tag 垂直堆叠（订单来源 / 应用方向） */
.tag-stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
}

.tag-stack :deep(.ant-tag) {
    margin: 0;
}
</style>
