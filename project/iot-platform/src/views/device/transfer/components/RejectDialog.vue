<template>
  <a-modal v-model:open="visible" title="拒绝接收" :width="450" destroy-on-hidden :mask="{ closable: false }">
    <a-form ref="formRef" :model="form" :rules="rules">
      <a-form-item label="拒绝原因" name="rejectReason" required>
        <a-textarea v-model:value="form.rejectReason" :rows="3"
          placeholder="请填写拒绝原因" :maxlength="500" show-count />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleConfirm"><template #icon><StopOutlined /></template>确认拒绝</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, StopOutlined } from '@antdv-next/icons'
import { rejectTransferAPI } from '@/api/device/transfer.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({ transfer: { type: Object, default: null } })
const emit = defineEmits(['success'])

const formRef = ref(null)
const loading = ref(false)
const form = reactive({ rejectReason: '' })
const rules = {
  rejectReason: [{ required: true, message: '请填写拒绝原因', trigger: 'blur' }],
}

async function handleConfirm() {
  if (!props.transfer?.id) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  loading.value = true
  try {
    const res = await rejectTransferAPI({ id: props.transfer.id, rejectReason: form.rejectReason })
    if (res.code === 0) {
      message.success('已拒绝')
      emit('success')
      visible.value = false
    }
  } catch (err) {
    if (err.response?.data?.message?.includes('已被对方撤销')) {
      message.error('该转移已被对方撤销，请刷新后重试')
      emit('success')
      visible.value = false
    } else if (err.response?.data?.message) {
      message.error(err.response.data.message)
    }
  } finally {
    loading.value = false
  }
}
</script>
