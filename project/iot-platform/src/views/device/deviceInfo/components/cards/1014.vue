<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag color="default">{{ modeName }}</a-tag>
    </template>
    <div class="prop"><span class="prop-k">切换方式</span><span class="prop-v">{{ modeName }}</span></div>
    <div class="prop"><span class="prop-k">白天阈值</span><span class="prop-v">黑夜→白天: {{ item?.Buss?.IDRDay ?? '--' }}</span></div>
    <div class="prop"><span class="prop-k">夜晚阈值</span><span class="prop-v">白天→黑夜: {{ item?.Buss?.IDRNight ?? '--' }}</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const ircutMap = { '1': '完全自动', '2': '手动+自动', '3': '仅手动' }
const modeName = computed(() => ircutMap[props.item?.Prop?.IrcutType] || '--')
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
