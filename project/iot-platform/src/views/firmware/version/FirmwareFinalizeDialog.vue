<template>
  <a-modal v-model:open="visible" title="确认定版" :width="500" destroy-on-hidden>
    <div class="finalize-content">
      <p>1、产品物模型将锁定为只读</p>
      <p>2、可应用生产工单——"生产设备"和"发布设备OTA"全量升级。</p>
      <p>后续固件需独立配置物模型。</p>
      <p class="finalize-confirm-text">确定定版吗？</p>
    </div>
    <template #footer>
      <a-button @click="handleClose">
        <template #icon><CloseOutlined /></template>
        取消
      </a-button>
      <a-button type="primary" :loading="loading" @click="handleConfirm">
        <template #icon><CheckOutlined /></template>
        确定定版
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { firmwareFinalizeAPI } from '@/api/productManage/firmware.js'

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
  row: Object,
})
const emit = defineEmits(['success'])

const loading = ref(false)

function handleClose() {
  visible.value = false
}

async function handleConfirm() {
  loading.value = true
  try {
    const res = await firmwareFinalizeAPI({ id: props.row.id })
    if (res.code === 0) {
      message.success('固件已定版')
      emit('success')
      visible.value = false
    }
  } catch (e) {
    message.error(e?.message || '定版失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.finalize-content p {
  margin: 8px 0;
  line-height: 1.8;
}
.finalize-confirm-text {
  font-weight: 600;
  font-size: 15px;
  margin-top: 16px;
}
</style>
