<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag :color="gifOn ? 'success' : 'red'">GIF{{ gifOn ? '开启' : '关闭' }}</a-tag>
    </template>
    <div class="prop"><span class="prop-k">存储天数</span><span class="prop-v">{{ item?.Prop?.LoopDays ?? '--' }}天</span></div>
    <div class="prop"><span class="prop-k">图片尺寸</span><span class="prop-v">{{ picTypes }}</span></div>
    <div class="prop"><span class="prop-k">录像类型</span><span class="prop-v">{{ recType }}</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const gifOn = computed(() => props.item?.Buss?.GifOpenFlag === '1')

const picTypeMap = { 1: '大图', 2: '小图', 4: '320×240', 8: '64×48' }
const picTypes = computed(() => {
  const v = parseInt(props.item?.Prop?.PicType) || 0
  return decodeBits(v, picTypeMap) || '--'
})
const recTypeMap = { '1': '事件', '2': '定时' }
const recType = computed(() => recTypeMap[props.item?.Prop?.RecordType] || props.item?.Prop?.RecordType || '--')

function decodeBits(val, map) {
  const parts = []
  for (const [bit, label] of Object.entries(map)) {
    if (val & parseInt(bit)) parts.push(label)
  }
  return parts.join(' + ')
}
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
