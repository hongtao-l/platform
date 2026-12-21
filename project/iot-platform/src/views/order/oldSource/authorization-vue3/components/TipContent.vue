<template>
  <div class="tips" :class="{ danger: type === 'danger' }" :style="{ 'align-items': iconAlign || 'center' }">
    <WarningFilled v-if="type === 'info'" style="color: #078fea; font-size: 20px; margin-right: 10px;" />
    <CloseCircleFilled v-else-if="type === 'danger'" style="color: #E53C40; font-size: 20px; margin-right: 10px;" />
    <slot></slot>
  </div>
</template>

<script setup>
/**
 * TipContent 组件 - antd 版本
 * 提示信息展示组件
 */
import { WarningFilled, CloseCircleFilled } from '@antdv-next/icons'

// 定义组件名称
defineOptions({
  name: 'TipContent'
});

// 定义 props
const props = defineProps({
  // 图标对齐方式
  iconAlign: {
    type: String,
    default: '',
  },
  // 提示类型：info（信息）、danger（危险）
  type: {
    type: String,
    default: 'info',
    validator: (value) => ['info', 'danger'].includes(value)
  }
});
</script>

<style lang="scss" scoped>
.tips {
  background-color: #eaeff5;
  padding: 10px;
  margin-bottom: 20px;
  border: 1px solid #eaeff5;
  display: flex;
  align-items: center;
  font-size: 13px;
  color: #000;
}

.danger {
  background-color: #FFECE8;
}
</style>
