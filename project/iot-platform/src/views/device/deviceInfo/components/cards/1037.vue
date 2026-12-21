<template>
  <CapabilityCard :name="name" :item="item">
    <div class="prop"><span class="prop-v">{{ statusText }}</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const statusText = computed(() => {
  if (props.item?.SupportFlag !== '1') return '设备不支持此功能'
  if (props.item?.OpenFlag === '1') return '已开启'
  return '未开启'
})
</script>

<style scoped>
.prop { display: flex; align-items: center; font-size: 13px; }
.prop-v { color: #606266; }
</style>
