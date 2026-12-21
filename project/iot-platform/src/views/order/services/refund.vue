<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { LoadingOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { refundServicesOrder, getRefundOrderDetail } from '@/api/order/services.js'

const { message } = App.useApp()

const visible = defineModel()

const props = defineProps({
    orderInfo: {
        type: Object,
        default: () => ({})
    }
})

const emit = defineEmits(['confirm'])

// 退款方式: 1=全额退款, 2=自定义金额
const refundType = ref(1)
const refundAmount = ref('')

// 退款详情数据（来自 /order/vas/refundDetail 接口）
const refundDetail = ref(null)
const detailLoading = ref(false)

// 重置表单：退款方式、自定义金额、退款详情
const resetForm = () => {
    refundType.value = 1
    refundAmount.value = ''
    refundDetail.value = null
}

// 弹窗打开时：先重置表单，再调用接口获取退款订单详情
watch(visible, async (val) => {
    if (!val) return
    // 打开即重置（组件指南「打开重置：watch(visible)」范式）：
    // 不依赖关闭事件时序，避免重新打开时残留上一次的退款方式与自定义金额
    resetForm()
    if (!props.orderInfo.orderId) return
    detailLoading.value = true
    try {
        const res = await getRefundOrderDetail(props.orderInfo.orderId)
        refundDetail.value = res.data || {}
    } catch (error) {
        console.error('获取退款详情失败:', error)
        message.error('获取退款详情失败')
        visible.value = false
    } finally {
        detailLoading.value = false
    }
})

// 系统建议退款金额 = 支付金额 - 支付金额 * 已使用天数 / 服务时长(天)
const suggestedAmount = computed(() => {
    if (!refundDetail.value) return '0'
    const amount = Number(refundDetail.value.amount) || 0
    const usedDays = Number(refundDetail.value.usedDays)
    const days = Number(refundDetail.value.serviceDuration)
    const price = amount / 100
    // -1 表示无数据，无法计算建议金额
    if (usedDays === -1 || days === -1 || !days || !price) return '0'
    const result = price - price * usedDays / days
    return Math.max(0, result).toFixed(2).replace(/\.00$/, '')
})

const currencyLabel = computed(() => {
    if (!refundDetail.value) return '-'
    const map = { CNY: '人民币', USD: '美元' }
    return map[refundDetail.value.currency] || refundDetail.value.currency || '人民币'
})

const submitLoading = ref(false)

const handleConfirm = async () => {
    if (refundType.value === 2 && !refundAmount.value) return
    submitLoading.value = true
    try {
        const amountFen = refundType.value === 1
            ? Math.round(Number(suggestedAmount.value) * 100)
            : Math.round(Number(refundAmount.value) * 100)
        await refundServicesOrder(props.orderInfo.orderId, {
            refundAmount: amountFen,
            refundType: refundType.value,
        })
        message.success('退款操作成功')
        visible.value = false
        emit('confirm')
    } catch (error) {
        console.error('退款失败:', error)
        message.error('退款失败')
    } finally {
        submitLoading.value = false
    }
}

// 退款详情描述项
const refundDetailItems = computed(() => {
    const d = refundDetail.value || {}
    return [
        { key: 'appGroupName', label: '所属应用', content: d.appGroupName || '-' },
        { key: 'appId', label: 'AppID', content: d.appId || '-' },
        { key: 'currency', label: 'App币种', content: currencyLabel.value },
        { key: 'amount', label: '支付金额', content: d.amount != null ? d.amount / 100 : '-' },
        { key: 'serviceDuration', label: '服务时长(天)', content: d.serviceDuration === -1 || d.serviceDuration == null ? '-' : d.serviceDuration },
        { key: 'usedDays', label: '已使用(天)', content: d.usedDays === -1 || d.usedDays == null ? '-' : d.usedDays },
    ]
})
</script>

<template>
    <a-modal v-model:open="visible" title="订单退款" width="560px" :mask="{ closable: false }">
        <!-- 加载中 -->
        <div v-if="detailLoading" class="flex justify-center py-40">
            <LoadingOutlined :style="{ fontSize: '32px' }" />
        </div>

        <!-- 退款详情内容 -->
        <div v-else>
            <!-- 订单信息表格 -->
            <a-descriptions :column="1" bordered class="mb-16" :items="refundDetailItems" />

            <!-- 退款金额 -->
            <div class="refund-section">
                <div class="refund-title mb-12">退款金额记录</div>
                <a-radio-group v-model:value="refundType">
                    <div>
                        <div>
                            <a-radio :value="1">全额退款</a-radio>
                        </div>
                        <div class="flex gap-8 items-center">
                            <a-radio :value="2">自定义金额</a-radio>
                            <a-input v-model:value="refundAmount" :disabled="refundType !== 2" placeholder="请输入..."
                                style="width: 160px;" allow-clear>
                                <template #addon-after>{{ currencyLabel }}</template>
                            </a-input>
                        </div>
                    </div>
                </a-radio-group>

                <!-- 系统建议 -->
                <div class="suggest-box mt-16">
                    系统建议：
                    {{ refundDetail?.amount ? refundDetail.amount / 100 : 0 }}
                    -
                    {{ refundDetail?.amount ? refundDetail.amount / 100 : 0 }}
                    * {{ refundDetail?.usedDays === -1 || refundDetail?.usedDays == null ? '-' : (refundDetail?.usedDays ?? 0) }}
                    /
                    {{ refundDetail?.serviceDuration === -1 || refundDetail?.serviceDuration == null ? '-' : (refundDetail?.serviceDuration ?? 0) }}
                    =
                    <span class="text-red font-bold">{{ suggestedAmount }} {{ currencyLabel }}</span>
                </div>

                <!-- 提示 -->
                <div class="refund-tip mt-12">
                    退款提醒：请联系财务确认此订单在支付平台的退款是否完成！确认退款后，订单状态更新为已退款，若涉及平台对企业的分成，企业将退回分成到平台！
                </div>
            </div>
        </div>

        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="submitLoading" @click="handleConfirm">
                <template #icon><CheckOutlined /></template>确认订单退款
            </a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.refund-section {
    margin-top: 8px;
}

.refund-title {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 12px;
}

.suggest-box {
    background: #fffbe6;
    border: 1px solid #ffe58f;
    border-radius: 4px;
    padding: 10px 16px;
    font-size: 13px;
    color: #606266;
}

.refund-tip {
    font-size: 12px;
    color: #909399;
    line-height: 1.6;
}

.text-red {
    color: #f56c6c;
}

.font-bold {
    font-weight: 600;
}
</style>
