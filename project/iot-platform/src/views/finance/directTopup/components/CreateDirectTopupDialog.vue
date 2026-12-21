<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { createDirectTopup } from '@/api/finance/directTopup.js'
import CompanySelect from '@/components/select/companySelect.vue'
import ProductSelect from '@/components/select/productSelect.vue'
import UploadOnceImage from '@/components/upload/uploadOnceImage.vue'

const { message, modal } = App.useApp()

const visible = defineModel('open', { type: Boolean, default: false })
const emit = defineEmits(['success'])

const formRef = ref(null)
const submitting = ref(false)

const form = ref({
  operateType: 1,
  companyId: '',
  productId: '',
  quantity: 1,
  amount: 0,
  credentialUrl: '',
  credentialName: '',
  remark: '',
})

watch(visible, (val) => {
  if (val) {
    form.value = {
      operateType: 1,
      companyId: '',
      productId: '',
      quantity: 1,
      amount: 0,
      credentialUrl: '',
      credentialName: '',
      remark: '',
    }
    formRef.value?.resetFields()
  }
})

const isRefund = computed(() => form.value.operateType === 2)

function getFileName(url) {
  if (!url) return ''
  return url.split('/').pop() || ''
}

function formatYuan(v) {
  return (Number(v) || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const rules = {
  operateType: [{ required: true, message: '请选择操作类型', trigger: 'change' }],
  companyId: [{ required: true, message: '请选择目标企业', trigger: 'change' }],
  productId: [{ required: true, message: '请选择目标产品', trigger: 'change' }],
  quantity: [
    { required: true, message: '请输入授权数量', trigger: 'blur' },
    { type: 'number', min: 1, max: 100000, message: '1~100,000的正整数', trigger: 'blur' },
  ],
  amount: [
    { required: true, message: '请输入本次金额', trigger: 'blur' },
    { type: 'number', min: 0, message: '本次金额不能小于0', trigger: 'blur' },
  ],
  credentialUrl: [{ required: true, message: '请上传凭证', trigger: 'change' }],
  remark: [
    { required: true, message: '请输入备注', trigger: 'blur' },
    { max: 500, message: '不超过500字', trigger: 'blur' },
  ],
}

async function handleSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  form.value.credentialName = getFileName(form.value.credentialUrl)

  const confirmMsg = isRefund.value
    ? `确认退款？将减少企业 ${form.value.quantity} 个授权余额，本次金额 ¥${formatYuan(form.value.amount)}，记录不可撤销。`
    : `确认充值？将增加企业 ${form.value.quantity} 个授权余额，本次金额 ¥${formatYuan(form.value.amount)}。`

  modal.confirm({
    title: '操作确认',
    content: confirmMsg,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      submitting.value = true
      try {
        const payload = {
          ...form.value,
          amount: Math.round(Number(form.value.amount || 0) * 100),
        }
        const res = await createDirectTopup(payload)
        if (res.code === 0) {
          message.success('操作成功')
          emit('success')
          visible.value = false
        } else {
          message.error(res.msg || '操作失败')
          return Promise.reject(res)
        }
      } catch (e) {
        console.error(e)
        message.error('提交失败')
        return Promise.reject(e)
      } finally {
        submitting.value = false
      }
    },
  })
}
</script>

<template>
  <a-modal v-model:open="visible" title="发起操作" :width="550" :mask="{ closable: false }" destroy-on-hidden>
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
      <a-form-item label="操作类型" name="operateType">
        <a-radio-group v-model:value="form.operateType">
          <a-radio :value="1">授权直充</a-radio>
          <a-radio :value="2">授权退款</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="目标企业" name="companyId">
        <CompanySelect v-model="form.companyId" class="w-full" />
      </a-form-item>
      <a-form-item label="目标产品" name="productId">
        <ProductSelect v-model="form.productId" :company-id="form.companyId" :disabled="!form.companyId"
          class="w-full" />
      </a-form-item>
      <a-form-item label="授权数量" name="quantity">
        <a-input-number v-model:value="form.quantity" :min="1" :max="100000" style="width: 100%;" />
      </a-form-item>
      <a-form-item label="本次金额" name="amount">
        <a-input-number v-model:value="form.amount" :min="0" :precision="2" :step="0.01" placeholder="请输入金额（元）"
          style="width: 100%;" />
      </a-form-item>
      <a-form-item label="打款凭证" name="credentialUrl">
        <UploadOnceImage v-model="form.credentialUrl" :size="'120'" />
      </a-form-item>
      <a-form-item label="备注" name="remark">
        <a-textarea v-model:value="form.remark" :rows="3" placeholder="备注（必填，≤500字）" :maxlength="500"
          show-count />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="visible = false"><template #icon>
          <CloseOutlined />
        </template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon>
          <CheckOutlined />
        </template>确认提交</a-button>
    </template>
  </a-modal>
</template>
