<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <div class="battery-body">
      <div class="battery-percent">{{ item?.Buss?.PowerLevel ?? '--' }}<span class="battery-unit">%</span></div>
      <a-tag :color="isCharging ? 'success' : 'default'">
        {{ isCharging ? '充电中' : '未充电' }}
      </a-tag>
    </div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const isCharging = computed(() => props.item?.Buss?.Powersupply === '1')
</script>

<style scoped>
.battery-body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 4px 0; }
.battery-percent { font-size: 28px; font-weight: 700; color: #303133; }
.battery-unit { font-size: 14px; color: #909399; font-weight: 400; }
</style>
