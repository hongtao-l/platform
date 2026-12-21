<template>
  <a-modal
    :open="modelValue"
    :width="520"
    :mask="{ closable: false }"
    destroy-on-hidden
    :closable="false"
    @update:open="(v) => { if (!v) $emit('cancel') }"
  >
    <div class="modal-header">
      <span class="text-16 font-600">{{ isDeviceTarget ? '存在非法设备标识' : '存在用户跨域或用户不存在' }}</span>
    </div>

    <div class="modal-body">
      <a-alert type="warning" show-icon :closable="false"
        :title="`已识别 ${invalidTargets.length} 条非法${isDeviceTarget ? '设备' : '用户'}，是否继续？`" />
      <div class="stats mt-16">
        <div class="stat-item">
          <span class="stat-label">非法{{ isDeviceTarget ? '设备' : '用户' }}数量：</span>
          <span class="stat-value error">{{ invalidTargets.length }} 条</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">有效{{ isDeviceTarget ? '设备' : '用户' }}数量：</span>
          <span class="stat-value success">{{ validTargets.length }} 条</span>
        </div>
      </div>
    </div>

    <template #footer>
      <a-button @click="$emit('cancel')"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button @click="$emit('downloadOnly')"><template #icon><DownloadOutlined /></template>仅下载错误{{ isDeviceTarget ? '设备' : '用户' }}</a-button>
      <a-button type="primary" :disabled="validTargets.length === 0" @click="$emit('continue')">
        <template #icon><CheckOutlined /></template>开通有效{{ isDeviceTarget ? '设备' : '用户' }}
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { CloseOutlined, DownloadOutlined, CheckOutlined } from '@antdv-next/icons'

defineProps({
  modelValue: { type: Boolean, default: false },
  validTargets: { type: Array, default: () => [] },
  invalidTargets: { type: Array, default: () => [] },
  // 用户方向选择 License/DID 时传 true，文案使用"设备"语义（设备绑定的用户归属校验）
  isDeviceTarget: { type: Boolean, default: false },
})

defineEmits(['update:modelValue', 'cancel', 'downloadOnly', 'continue'])
</script>

<style scoped>
.modal-header {
  margin-bottom: 16px;
}
.stats { display: flex; flex-direction: column; gap: 8px; }
.stat-item { font-size: 14px; display: flex; align-items: center; }
.stat-label { color: #606266; width: 140px; }
.stat-value { font-weight: 600; }
.stat-value.error { color: #f56c6c; }
.stat-value.success { color: #67c23a; }
</style>
