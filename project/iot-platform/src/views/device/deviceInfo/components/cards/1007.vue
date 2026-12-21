<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag v-if="currentMode" color="default">{{ currentMode.Name }}</a-tag>
    </template>
    <div class="prop"><span class="prop-k">亮度</span><span class="prop-v">{{ item?.Buss?.Brightness ?? '--' }}/100</span></div>
    <div class="prop"><span class="prop-k">色温</span><span class="prop-v">{{ item?.Buss?.ColorTemperature ?? '--' }}/100</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const currentMode = computed(() => {
  const curId = props.item?.Buss?.CurModeId
  const list = props.item?.Buss?.ModeList || []
  return list.find(m => String(m.ModeId) === String(curId)) || null
})
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 48px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
