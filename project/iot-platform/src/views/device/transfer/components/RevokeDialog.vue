<template>
  <a-modal v-model:open="visible" title="撤销转移" :width="400" destroy-on-hidden :mask="{ closable: false }">
    <p>确认撤销该转移任务？撤销后设备将解锁，可重新发起转移。</p>
    <div class="text-gray-400 text-12 mt-2">任务单号：{{ transfer?.transferNo }}</div>
    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleConfirm"><template #icon><UndoOutlined /></template>确认撤销</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, UndoOutlined } from '@antdv-next/icons'
import { revokeTransferAPI } from '@/api/device/transfer.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({ transfer: { type: Object, default: null } })
const emit = defineEmits(['success'])

const loading = ref(false)

async function handleConfirm() {
  if (!props.transfer?.id) return
  loading.value = true
  try {
    const res = await revokeTransferAPI({ id: props.transfer.id })
    if (res.code === 0) {
      message.success('已撤销')
      emit('success')
      visible.value = false
    }
  } finally {
    loading.value = false
  }
}
</script>
