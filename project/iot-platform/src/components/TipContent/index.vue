<template>
  <div class="tips">

    <WarningFilled style="color:#078fea" />
    <slot></slot>
  </div>
</template>

<script setup>
import { WarningFilled } from '@antdv-next/icons'

defineOptions({
  name: 'TipContent'
})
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
.tips :deep(.anticon) {
  margin-right: 8px;
}
</style>
