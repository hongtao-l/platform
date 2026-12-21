<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag :color="micOn ? 'success' : 'red'">
        麦克风{{ micOn ? '开启' : '关闭' }}
      </a-tag>
    </template>
    <div class="prop"><span class="prop-k">自动增益</span><a-tag :color="agcOn ? 'success' : 'red'">{{ agcOn ? '开启' : '关闭' }}</a-tag></div>
    <div class="prop"><span class="prop-k">编码格式</span><span class="prop-v">{{ codec }}</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })

const micOn = computed(() => props.item?.Buss?.MicroPhoneStatus === '1')
const agcOn = computed(() => props.item?.Buss?.AutoAGC === '1')

const encMap = { 1: 'PCM', 2: 'G711A', 4: 'G711U', 8: 'AAC', 16: 'MP3' }
const codec = computed(() => {
  const ap = props.item?.Buss?.AudioParam
  if (!ap) return '--'
  const val = parseInt(ap.EncType) || 0
  const names = []
  for (const [bit, name] of Object.entries(encMap)) { if (val & parseInt(bit)) names.push(name) }
  const enc = names.join('+') || ap.EncType || '--'
  const rate = ap.SampleRate ? (parseInt(ap.SampleRate) / 1000) + 'kHz' : '--'
  const ch = ap.Channel ? ap.Channel + '声道' : '--'
  return `${enc}/${rate}/${ch}`
})
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
