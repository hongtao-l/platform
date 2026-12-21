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
      <span class="text-16 font-600">存在非法 {{ identLabel }}</span>
    </div>

    <div class="modal-body">
      <a-alert type="warning" show-icon :closable="false"
        :title="`已识别 ${invalidLicenses.length} 条非法 ${identLabel}，可一键过滤非法设备再继续开通，请选择处理方案。`" />
      <div class="stats mt-16">
        <div class="stat-item">
          <span class="stat-label">非法 {{ identLabel }} 数量：</span>
          <span class="stat-value error">{{ invalidLicenses.length }} 条</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">有效 {{ identLabel }} 数量：</span>
          <span class="stat-value success">{{ validLicenses.length }} 条</span>
        </div>
      </div>
    </div>

    <template #footer>
      <a-button @click="$emit('cancel')"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button @click="$emit('downloadOnly')"><template #icon><DownloadOutlined /></template>仅下载错误设备</a-button>
      <a-button type="primary" :disabled="validLicenses.length === 0" @click="$emit('continue')">
        <template #icon><CheckOutlined /></template>开通有效设备
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { CloseOutlined, DownloadOutlined, CheckOutlined } from '@antdv-next/icons'

defineProps({
  modelValue: { type: Boolean, default: false },
  validLicenses: { type: Array, default: () => [] },
  invalidLicenses: { type: Array, default: () => [] },
  identLabel: { type: String, default: 'License' },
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
