<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { updateSubCompanyName } from '@/api/company.js'

const { message } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
  companyId: { type: String, default: '' },
  currentName: { type: String, default: '' },
})
const emit = defineEmits(['success'])

const formRef = ref()
const loading = ref(false)
const form = reactive({ name: '' })

const rules = {
  name: [
    { required: true, message: '请输入企业名称', trigger: 'blur' },
    { max: 100, message: '企业名称不能超过100个字符', trigger: 'blur' },
  ],
}

const title = computed(() => '修改企业名称')

watch(open, (val) => {
  if (val) {
    form.name = props.currentName || ''
    formRef.value?.clearValidate()
  }
})

async function handleSubmit() {
  if (!props.companyId) {
    message.warning('企业信息缺失，请刷新后重试')
    return
  }
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  loading.value = true
  try {
    const res = await updateSubCompanyName({
      companyId: props.companyId,
      name: form.name.trim(),
    })
    if (res?.code === 0) {
      message.success('保存成功')
      open.value = false
      emit('success')
    } else {
      message.error(res?.msg || '保存失败')
    }
  } catch (err) {
    message.error(err?.msg || '保存失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-modal v-model:open="open" :title="title" :width="450" :mask="{ closable: false }" destroy-on-hidden>
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="loading">
      <a-form-item label="企业名称" name="name" required>
        <a-input v-model:value="form.name" placeholder="请输入企业名称" allow-clear :maxlength="100" />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="open = false" :disabled="loading">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" :loading="loading" @click="handleSubmit">
        <template #icon><CheckOutlined /></template>确定
      </a-button>
    </template>
  </a-modal>
</template>
