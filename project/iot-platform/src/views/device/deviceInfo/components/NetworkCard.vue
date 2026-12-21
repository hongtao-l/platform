<template>
  <CapabilityCard name="网络" :item="fakeItem" :show-tag="false">
    <template #tag>
      <a-tag color="default">{{ netTypeName || '--' }}</a-tag>
    </template>
    <a-skeleton v-if="loading" :paragraph="{ rows: 4 }" active />
    <template v-else-if="!data">
      <span :class="isOffline ? 'text-warning' : 'text-error'">{{ isOffline ? '设备离线，暂无法获取' : '获取失败，请稍候重试' }}</span>
    </template>
    <template v-else>
      <div class="prop"><span class="prop-k">SSID</span><span>{{ data.SSID || '--' }}</span></div>
      <div class="prop"><span class="prop-k">信号强度</span><span class="signal-dot" :class="signalLevel.color"></span><span>{{ data.Signal != null ? data.Signal + '%' : '--' }}</span><span class="signal-text" :class="signalLevel.color">{{ signalLevel.label }}</span></div>
      <div class="prop"><span class="prop-k">MAC</span><span class="mono">{{ data.MacAddr || '--' }}</span></div>
      <div class="prop"><span class="prop-k">IP</span><span class="mono">{{ data.IPAddr || '--' }}</span></div>
    </template>
  </CapabilityCard>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import CapabilityCard from './CapabilityCard.vue'
import { getDeviceNetwork } from '@/api/device/deviceShadow.js'

const props = defineProps({ license: String, isOffline: Boolean })
const fakeItem = { SupportFlag: '1', OpenFlag: '1' }
const loading = ref(false)
const data = ref(null)

const netTypeMap = { 1: '有线', 2: 'WiFi', 8: '4G' }
const netTypeName = computed(() => netTypeMap[data.value?.NetType] || '')

const signalLevel = computed(() => {
  const v = parseInt(data.value?.Signal) || 0
  if (v > 75) return { color: 'strong', label: '强' }
  if (v >= 40) return { color: 'medium', label: '中' }
  if (v > 0) return { color: 'weak', label: '弱' }
  return { color: '', label: '' }
})

async function fetch() {
  if (!props.license) return
  loading.value = true
  try { const r = await getDeviceNetwork(props.license); data.value = r.code === 0 ? (r.data.data || r.data) : null }
  catch { data.value = null }
  finally { loading.value = false }
}

onMounted(fetch)
watch(() => props.license, fetch)
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 56px; flex-shrink: 0; }
.mono { font-family: Consolas, monospace; font-size: 12px; word-break: break-all; }
.text-error { font-size: 13px; color: #f56c6c; }
.text-warning { font-size: 13px; color: #e6a23c; }
.signal-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 2px; }
.signal-dot.strong { background: #67c23a; }
.signal-dot.medium { background: #e6a23c; }
.signal-dot.weak { background: #f56c6c; }
.signal-text { font-size: 12px; margin-left: 4px; }
.signal-text.strong { color: #67c23a; }
.signal-text.medium { color: #e6a23c; }
.signal-text.weak { color: #f56c6c; }
</style>
