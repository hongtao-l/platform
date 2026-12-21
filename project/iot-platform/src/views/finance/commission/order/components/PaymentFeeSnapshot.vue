<script setup>
import { computed } from 'vue'
import { formatFeeText } from '@/views/company/subCompany/components/paymentFeeChannels.js'

const props = defineProps({
  fees: { type: Array, default: () => [] },
})

const texts = computed(() => (props.fees || []).map(formatFeeText).filter(Boolean))
</script>

<template>
  <div v-if="texts.length" class="fee-snapshot">
    <span class="fee-snapshot__label">支付方式费率：</span>
    <a-tag v-for="text in texts" :key="text" class="mb-4">{{ text }}</a-tag>
  </div>
  <div v-else class="fee-snapshot fee-snapshot--empty">未配置支付方式费率（按 0 计算）</div>
</template>

<style scoped>
.fee-snapshot {
  margin-top: 8px;
  line-height: 22px;
}

.fee-snapshot__label {
  font-size: 12px;
  color: #909399;
  margin-right: 4px;
}

.fee-snapshot--empty {
  font-size: 12px;
  color: #909399;
}
</style>
