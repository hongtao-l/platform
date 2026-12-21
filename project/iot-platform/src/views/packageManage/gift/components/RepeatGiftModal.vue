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
      <span class="text-16 font-600">存在已赠送过的{{ identLabel }}</span>
    </div>

    <div class="modal-body">
      <a-alert type="warning" show-icon :closable="false"
        :title="`已识别 ${giftedTargets.length} 条已赠送过的${identLabel}，请选择继续操作的功能。`" />
      <div class="stats mt-16">
        <div class="stat-item">
          <span class="stat-label">已赠送过的数量：</span>
          <span class="stat-value error">{{ giftedTargets.length }} 条</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">未赠送的数量：</span>
          <span class="stat-value success">{{ notGiftedTargets.length }} 条</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">总计：</span>
          <span class="stat-value">{{ giftedTargets.length + notGiftedTargets.length }} 条</span>
        </div>
      </div>
    </div>

    <template #footer>
      <a-button @click="$emit('cancel')"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button @click="$emit('all')"><template #icon><CheckOutlined /></template>全部开通</a-button>
      <a-button type="primary" :disabled="notGiftedTargets.length === 0" @click="$emit('filter')">
        <template #icon><FilterOutlined /></template>过滤已赠送开通
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { CloseOutlined, CheckOutlined, FilterOutlined } from '@antdv-next/icons'

defineProps({
  modelValue: { type: Boolean, default: false },
  notGiftedTargets: { type: Array, default: () => [] },
  giftedTargets: { type: Array, default: () => [] },
  identLabel: { type: String, default: '设备' },
})

defineEmits(['update:modelValue', 'cancel', 'all', 'filter'])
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
