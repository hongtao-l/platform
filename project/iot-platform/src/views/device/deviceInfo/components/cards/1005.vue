<template>
  <CapabilityCard :name="name" :item="item">
    <div class="prop"><span class="prop-k">定时抓图</span><span class="prop-v">{{ item?.Prop?.SnapInterval ?? '--' }}s/次</span></div>
    <div class="prop"><span class="prop-k">录制模式</span><span class="prop-v">{{ snapMode }}</span></div>
    <div class="prop"><span class="prop-k">图片尺寸</span><span class="prop-v">{{ picTypes }}</span></div>
    <div class="prop"><span class="prop-k">手动抓图</span><a-tag :color="item?.Prop?.MulSnapAbility === '1' ? 'success' : 'red'">{{ item?.Prop?.MulSnapAbility === '1' ? '支持' : '不支持' }}</a-tag></div>
    <div class="prop"><span class="prop-k">告警抓图</span><a-tag :color="item?.Prop?.AlarmCtrlSnapAbility === '1' ? 'success' : 'red'">{{ item?.Prop?.AlarmCtrlSnapAbility === '1' ? '支持' : '不支持' }}</a-tag></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })

const snapModeMap = { '1': '全天录制', '2': '按策略录制' }
const snapMode = computed(() => snapModeMap[props.item?.Prop?.SnapFullFlag] || props.item?.Prop?.SnapFullFlag || '--')

const picTypeMap = { 1: '主码流分辨率的图片大小', 2: '小码流分辨率的图片大小', 4: '320×240', 8: '128×96 ICON' }
const picTypes = computed(() => {
  const v = parseInt(props.item?.Prop?.SnapPicType) || 0
  const parts = []
  for (const [bit, label] of Object.entries(picTypeMap)) { if (v & parseInt(bit)) parts.push(label) }
  return parts.join(' + ') || '--'
})
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
