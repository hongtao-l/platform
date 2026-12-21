<script setup>
import { ref, watch, computed, h } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { rechargeAudit } from '@/api/finance/index.js'
import { fmtUnix } from '@/utils/index.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({ row: { type: Object, default: null } })
const emit = defineEmits(['success'])

const submitting = ref(false)
const form = ref({ result: 1, auditReason: '' })

const typeMap = { 1: '在线充值', 2: '对公转账' }

const voucherUrls = computed(() => {
    if (!props.row?.remittanceVoucher) return []
    try {
        const parsed = typeof props.row.remittanceVoucher === 'string'
            ? JSON.parse(props.row.remittanceVoucher)
            : props.row.remittanceVoucher
        return Array.isArray(parsed) ? parsed : [parsed]
    } catch { return [] }
})

watch(visible, (val) => {
    if (val) {
        form.value = { result: 1, auditReason: '' }
    }
})

async function handleSubmit() {
    if (form.value.result === 2 && !form.value.auditReason.trim()) {
        message.warning('请输入驳回原因')
        return
    }
    submitting.value = true
    try {
        const res = await rechargeAudit({
            serialNumber: props.row.serialNumber,
            status: form.value.result === 1 ? 1 : 2,
            auditReason: form.value.result === 2 ? form.value.auditReason : '',
        })
        if (res.code === 0) {
            message.success('审核完成')
            visible.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}

const baseItems = computed(() => [
    { key: 'companyName', label: '申请企业', content: props.row?.companyName || '-' },
    { key: 'companyId', label: '企业ID', content: props.row?.companyId || '-' },
    { key: 'serialNumber', label: '流水号', content: props.row?.serialNumber || '-' },
    {
        key: 'amount', label: '充值金额',
        content: () => h('span', { style: 'color: #f5222d; font-weight: 600;' },
            `${props.row?.currency || ''} ${props.row?.amount != null ? (props.row.amount / 100).toFixed(2) : '-'}`),
    },
    { key: 'createdAt', label: '申请时间', content: fmtUnix(props.row?.createdAt) },
    { key: 'type', label: '充值方式', content: typeMap[props.row?.type] || '-' },
    ...(props.row?.type === 1 && props.row?.outTradeNo
        ? [{ key: 'outTradeNo', label: '三方交易号', content: props.row.outTradeNo }]
          : []),
])
</script>

<template>
    <a-drawer v-model:open="visible" title="充值申请审核" :size="560" :mask="{ closable: false }" destroy-on-hidden>
        <template v-if="row">
            <div class="section-title">基本信息</div>
            <a-descriptions :column="1" bordered class="mb-24" :items="baseItems" />

            <template v-if="row.type === 2 && voucherUrls.length">
                <div class="section-title">汇款凭证</div>
                <div class="voucher-box mb-24">
                    <a-image v-for="(url, i) in voucherUrls" :key="i" :src="url" :width="200"
                        :preview="{ src: url, images: voucherUrls, current: i }"
                        style="max-height: 200px; cursor: pointer; margin-right: 8px;" />
                </div>
            </template>

            <a-divider />

            <div class="section-title">审核操作</div>
            <a-form :model="form" layout="vertical">
                <a-form-item label="审核结果" required>
                    <a-radio-group v-model:value="form.result">
                        <a-radio :value="1">审核通过</a-radio>
                        <a-radio :value="2">审核驳回</a-radio>
                    </a-radio-group>
                </a-form-item>
                <a-form-item v-if="form.result === 2" label="驳回原因" required>
                    <a-textarea v-model:value="form.auditReason" :rows="3" maxlength="200"
                        show-count placeholder="请输入驳回原因" />
                </a-form-item>
            </a-form>
        </template>

        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认审核</a-button>
        </template>
    </a-drawer>
</template>

<style scoped>
.section-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 12px;
}

.voucher-box {
    background: #f5f7fa;
    border-radius: 6px;
    padding: 16px;
    text-align: center;
}
</style>
