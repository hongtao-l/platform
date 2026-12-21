<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { registerSaas } from '@/api/saas/selfSaas.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  initialData: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue', 'success'])

const { message } = App.useApp()

const visible = ref(false)
const submitting = ref(false)

const formRef = ref(null)
const form = reactive({
  appName: '',
  appDescription: ''
})

const rules = {
  appName: [
    { required: true, message: '请输入应用名称', trigger: 'blur' },
    { max: 100, message: '应用名称不超过100个字符', trigger: 'blur' }
  ],
  appDescription: [
    { max: 500, message: '应用描述不超过500个字符', trigger: 'blur' }
  ]
}

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val) {
    form.appName = props.initialData?.appName || ''
    form.appDescription = props.initialData?.appDescription || ''
  }
})

watch(visible, (val) => {
  emit('update:modelValue', val)
})

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const res = await registerSaas({
      appName: form.appName,
      appDescription: form.appDescription
    })
    if (res.code === 0) {
      message.success('SaaS注册申请已提交，请等待平台审核')
      emit('success')
    } else {
      message.error(res.message || '注册失败')
    }
  } catch {
    message.error('网络错误，请稍后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-drawer v-model:open="visible" title="注册 SaaS 应用" :size="520" :mask="{ closable: false }">
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }">
      <a-form-item label="应用名称" name="appName">
        <a-input v-model:value="form.appName" placeholder="请输入SaaS应用名称" :maxlength="100" show-count />
      </a-form-item>
      <a-form-item label="应用描述" name="appDescription">
        <a-textarea
          v-model:value="form.appDescription"
          :rows="4"
          placeholder="请输入应用描述（选填）"
          :maxlength="500"
          show-count
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>提交注册</a-button>
    </template>
  </a-drawer>
</template>
