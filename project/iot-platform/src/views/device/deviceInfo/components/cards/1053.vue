<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag color="default">支持{{ methods.length }}种</a-tag>
    </template>
    <div class="prop">
      <span class="prop-k">支持方式</span>
      <span class="prop-v">{{ methods.map(m => m.label).join('，') || '--' }}</span>
    </div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })

const otaMethodMap = { 0x04: '后台服务升级', 0x02: '产测工具升级', 0x01: 'TF卡升级' }

const methods = computed(() => {
  let val = parseInt(props.item?.Prop?.OTAAbility) || 0
  const list = []
  // 递减匹配：从最大值开始逐位递减
  for (const [bit, label] of Object.entries(otaMethodMap)) {
    const b = parseInt(bit)
    if (val >= b) { val -= b; list.push({ label }) }
  }
  return list.length ? list : [{ label: '--' }]
})
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
