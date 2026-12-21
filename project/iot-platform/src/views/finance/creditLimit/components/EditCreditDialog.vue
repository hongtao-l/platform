<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { InfoCircleFilled, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { updateCreditLimit } from '@/api/finance/index.js'

const visible = defineModel({ default: false })
const props = defineProps({ row: { type: Object, default: null } })
const emit = defineEmits(['success'])

const { message } = App.useApp()

const formRef = ref()
const submitting = ref(false)
const form = ref({ creditLimit: '', remark: '' })

const rules = {
    creditLimit: [{ required: true, message: '请输入信用配额', trigger: 'blur' }],
    remark: [{ required: true, message: '请填写备注说明', trigger: 'blur' }],
}

watch(visible, (val) => {
    if (val && props.row) {
        form.value.creditLimit = props.row.limit != null ? (props.row.limit / 100).toFixed(2) : ''
        form.value.remark = props.row.remark || ''
    }
})

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const res = await updateCreditLimit({
            companyId: props.row.companyId,
            currency: props.row.currency,
            limit: Math.round(Number(form.value.creditLimit) * 100),
            remark: form.value.remark,
        })
        if (res.code === 0) {
            message.success('修改成功')
            visible.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="visible" title="修改企业信用配额" width="520px" :mask="{ closable: false }"
        destroy-on-hidden>
        <div class="flex gap-16 mb-20">
            <div class="flex-1">
                <div class="text-13 color-gray mb-4">企业名称</div>
                <a-input :value="row?.companyName" disabled />
            </div>
            <div class="flex-1">
                <div class="text-13 color-gray mb-4">企业ID</div>
                <a-input :value="row?.companyId" disabled />
            </div>
        </div>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="信用配额 (¥)" name="creditLimit">
                <a-input-number v-model:value="form.creditLimit" :min="0" :precision="2" style="width: 100%" />
                <div class="text-12 mt-4" style="color: #e6a23c;">
                    <InfoCircleFilled style="color: #e6a23c;" /> 企业最高可欠费额度
                </div>
            </a-form-item>
            <a-form-item label="备注说明" name="remark">
                <a-textarea v-model:value="form.remark" :rows="3" :maxlength="200" show-count
                    placeholder="请填写本次额度变更的原因（必填）" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit">
                <template #icon><CheckOutlined /></template>保存
            </a-button>
        </template>
    </a-modal>
</template>
