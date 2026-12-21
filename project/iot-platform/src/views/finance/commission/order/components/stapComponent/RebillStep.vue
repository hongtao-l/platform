<script setup>
import { computed } from 'vue'
import { fmtUnix } from '@/utils/index.js'
import PaymentFeeSnapshot from '../PaymentFeeSnapshot.vue'
const props = defineProps({ log: { type: Object, default: () => ({}) } })

function fmtCent(val) {
    if (val == null) return '0.00'
    return (Number(val) / 100).toFixed(2)
}

const items = computed(() => [
    { key: 'operateUser', label: '操作人', content: props.log.operateUser },
    { key: 'serialNumber', label: '新账单编号', content: props.log.serialNumber },
    { key: 'createdAt', label: '系统重新出账时间', content: fmtUnix(props.log.createdAt) },
    { key: 'orderCount', label: '订单笔数', content: `${props.log.orderCount} 笔` },
    { key: 'orderAmount', label: '订单总金额', content: `¥ ${fmtCent(props.log.orderAmountCny)} / $ ${fmtCent(props.log.orderAmountUsd)}` },
    { key: 'commissionRate', label: '抽佣比例', content: props.log.commissionRate ? `${props.log.commissionRate}%` : '—' },
    { key: 'isDeductPaymentFee', label: '扣除支付手续费', content: props.log.isDeductPaymentFee === 1 ? '是' : '否' },
    ...(props.log.isDeductPaymentFee === 1 ? [{
        key: 'paymentFee', label: '支付手续费',
        content: `¥ ${fmtCent(props.log.paymentFeeCny)} / $ ${fmtCent(props.log.paymentFeeUsd)}`,
    }] : []),
    { key: 'commissionAmount', label: '抽佣总额', content: `¥ ${fmtCent(props.log.commissionAmountCny)} / $ ${fmtCent(props.log.commissionAmountUsd)}` },
    { key: 'settleAmount', label: '结算金额', content: `¥ ${fmtCent(props.log.settleAmountCny)} / $ ${fmtCent(props.log.settleAmountUsd)}` },
])
</script>

<template>
    <div>
        <a-alert v-if="log.desc" type="warning" :closable="false" class="mb-12" :title="`重新出账原因：${log.desc}`" />
        <a-descriptions :column="2" bordered size="small" :items="items" />
        <PaymentFeeSnapshot v-if="log.isDeductPaymentFee === 1" :fees="log.paymentChannelFees || []" />
    </div>
</template>
