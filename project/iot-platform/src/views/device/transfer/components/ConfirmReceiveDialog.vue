<template>
  <a-modal v-model:open="visible" title="确认接收" :width="450" destroy-on-hidden :mask="{ closable: false }">
    <a-alert type="warning" :closable="false" show-icon
      title="确认接收后，设备归属将永久变更，关联产品将以「引用产品」形式出现在您的产品列表中（仅可查看物模型，操作列为空）。" />

    <div class="mt-3">
      <div>转移单号：{{ transfer?.transferNo }}</div>
      <div>设备数量：{{ transfer?.deviceCount }} 台</div>
      <div>来源企业：{{ transfer?.sourceCompanyName }}</div>
    </div>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleConfirm"><template #icon><CheckOutlined /></template>确认接收</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { receiveTransferAPI } from '@/api/device/transfer.js'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({ transfer: { type: Object, default: null } })
const emit = defineEmits(['success'])

const loading = ref(false)

async function handleConfirm() {
  if (!props.transfer?.id) return
  loading.value = true
  try {
    const res = await receiveTransferAPI({ id: props.transfer.id })
    if (res.code === 0) {
      message.success('设备已接收')
      emit('success')
      visible.value = false
    }
  } catch (err) {
    if (err.response?.data?.message?.includes('已被对方撤销')) {
      message.error('该转移已被对方撤销，请刷新后重试')
      emit('success')
      visible.value = false
    } else {
      message.error(err.response?.data?.message || '操作失败')
    }
  } finally {
    loading.value = false
  }
}
</script>
