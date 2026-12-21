<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { createActivityAddress, updateActivityAddress } from '@/api/operation/activity.js'

const { message } = App.useApp()

const props = defineProps({
  editData: { type: Object, default: null }
})

const emit = defineEmits(['success'])
const visible = defineModel({ type: Boolean, default: false })

const isEdit = ref(!!props.editData)
const loading = ref(false)
const formRef = ref(null)

const formData = ref({
  name: '',
  url: '',
  region: 1
})

const formRules = {
  name: [{ required: true, message: '请输入地址名称', trigger: 'blur' }],
  url: [
    { required: true, message: '请输入H5地址', trigger: 'blur' },
    { pattern: /^https?:\/\/.+/, message: 'H5地址须以http://或https://开头', trigger: 'blur' }
  ]
}

const regionOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 }
]

// 初始化表单
function initForm() {
  if (props.editData) {
    isEdit.value = true
    formData.value = {
      name: props.editData.name || '',
      url: props.editData.url || '',
      region: props.editData.region || 1
    }
  } else {
    isEdit.value = false
    formData.value = { name: '', url: '', region: 1 }
  }
}

watch(visible, val => {
  if (val) initForm()
})

// 提交
async function handleSubmit() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  loading.value = true
  try {
    if (isEdit.value) {
      await updateActivityAddress({ id: props.editData.id, ...formData.value })
      message.success('更新成功')
    } else {
      await createActivityAddress(formData.value)
      message.success('创建成功')
    }
    emit('success')
    visible.value = false
  } catch {
    message.error('操作失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-modal v-model:open="visible" :title="isEdit ? '编辑地址' : '添加地址'" :width="500" :mask="{ closable: false }" destroy-on-hidden>
    <a-form ref="formRef" :model="formData" :rules="formRules" :label-col="{ flex: '100px' }">
      <a-form-item label="地址名称" name="name" required>
        <a-input v-model:value="formData.name" placeholder="请输入地址名称" :maxlength="128" />
      </a-form-item>
      <a-form-item label="所属区域" name="region" required>
        <a-radio-group v-model:value="formData.region" :options="regionOptions" />
      </a-form-item>
      <a-form-item label="H5地址" name="url" required>
        <a-input v-model:value="formData.url" placeholder="请输入H5地址（须以http://或https://开头）" :maxlength="512" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
    </template>
  </a-modal>
</template>
