<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag color="default">{{ modeName }}</a-tag>
    </template>
    <div class="prop"><span class="prop-k">休眠等待</span><span class="prop-v">{{ item?.Buss?.SleepWaitTime ?? '--' }}s</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })

const modeMap = { '1': '长电', '2': '低功耗', '3': '超低功耗' }
const modeName = computed(() => modeMap[props.item?.Buss?.CurModeId] || `模式${props.item?.Buss?.CurModeId || '--'}`)
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.prop-k { color: #909399; font-size: 12px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
