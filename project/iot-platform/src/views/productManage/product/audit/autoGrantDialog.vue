<template>
  <a-modal v-model:open="visible" title="配置自动赠送授权" :width="480" :mask="{ closable: false }">
    <a-alert type="info" show-icon :closable="false" class="mb-16">
      <template #description>
        产品创建完成后，系统将自动为该产品赠送指定数量的免费授权，以便于企业测试生产、测试固件。
      </template>
    </a-alert>
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
      <a-form-item label="是否开启自动赠送" name="isPresent">
        <a-radio-group v-model:value="form.isPresent">
          <a-radio :value="1">开启</a-radio>
          <a-radio :value="0">关闭</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item v-if="form.isPresent === 1" label="每个产品赠送测试授权数量" name="testCount">
        <a-input-number v-model:value="form.testCount" :min="1" :precision="0" style="width: 100%" />
        <div style="color: #909399; font-size: 12px;">用于固件测试，默认值：10</div>
      </a-form-item>
      <a-form-item v-if="form.isPresent === 1" label="每个产品赠送生产授权数量" name="produceCount">
        <a-input-number v-model:value="form.produceCount" :min="0" :precision="0" style="width: 100%" />
        <div style="color: #909399; font-size: 12px;">用于创建工单，默认值：0</div>
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitLoading" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'

import { App } from 'antdv-next'
import { getAutoGrantConfig, saveAutoGrantConfig } from '@/api/productManage/product.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const emit = defineEmits(['success'])

const formRef = ref()
const submitLoading = ref(false)
const form = ref({ isPresent: 0, testCount: 10, produceCount: 0 })

const rules = {
  isPresent: [{ required: true, message: '请选择是否开启', trigger: 'change' }],
  testCount: [{ required: true, message: '请输入测试授权数量', trigger: 'blur' }],
  produceCount: [{ required: true, message: '请输入生产授权数量', trigger: 'blur' }],
}

async function loadConfig() {
  try {
    const res = await getAutoGrantConfig()
    if (res.code === 0) {
      form.value.isPresent = res.data?.isPresent ?? 0
      form.value.testCount = res.data?.testCount ?? 10
      form.value.produceCount = res.data?.produceCount ?? 0
    }
  } catch {}
}

async function handleSave() {
  if (!formRef.value) return
  await formRef.value.validate()
  submitLoading.value = true
  try {
    const res = await saveAutoGrantConfig({
      isPresent: form.value.isPresent,
      testCount: form.value.testCount,
      produceCount: form.value.produceCount,
      remark: '',
    })
    if (res.code === 0) {
      message.success('保存成功')
      visible.value = false
      emit('success', { isPresent: form.value.isPresent })
    }
  } finally {
    submitLoading.value = false
  }
}

watch(visible, (val) => {
  if (val) loadConfig()
})
</script>
