<template>
  <CapabilityCard :name="name" :item="item">
    <div class="prop"><span class="prop-k">解码能力</span><span class="prop-v">{{ decTypes }}</span></div>
    <div class="prop"><span class="prop-k">支持分辨率</span><span class="prop-v">{{ resolutions }}</span></div>
    <div class="prop"><span class="prop-k">息屏时间</span><span class="prop-v">{{ item?.Buss?.ScreenTime ?? '--' }}s</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })

const decMap = { 1: 'MJPEG', 2: 'H264', 4: 'H265' }
const decTypes = computed(() => {
  const v = parseInt(props.item?.Prop?.DecAbility) || 0
  const parts = []
  for (const [bit, name] of Object.entries(decMap)) { if (v & parseInt(bit)) parts.push(name) }
  return parts.join(' + ') || '--'
})

const resMap = { 0x01: '640×360', 0x1000: '320×240' }
const resolutions = computed(() => {
  const v = parseInt(props.item?.Prop?.ResolvAbility) || 0
  const parts = []
  for (const [bit, name] of Object.entries(resMap)) { if (v & parseInt(bit)) parts.push(name) }
  return parts.join(' + ') || '--'
})
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 72px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
