<template>
  <CapabilityCard name="SD卡" :item="fakeItem" :show-tag="false">
    <template #tag>
      <a-tag v-if="!loading && data" :color="data.StorageStatus === 1 ? 'success' : 'red'">{{ data.StorageStatus === 0 ? '正常' : '异常' }}</a-tag>
    </template>
    <a-skeleton v-if="loading" :paragraph="{ rows: 3 }" active />
    <template v-else-if="!data">
      <span :class="isOffline ? 'text-warning' : 'text-error'">{{ isOffline ? '设备离线，暂无法获取' : '获取失败，请稍候重试' }}</span>
    </template>
    <template v-else>
      <div class="prop"><span class="prop-k">容量</span><span class="prop-v">{{ fmtMB(data.UsedCapacity) }} / {{ fmtMB(data.TotalCapacity) }}</span></div>
      <div class="progress-row">
        <a-progress :percent="usagePct" :stroke-width="8" stroke-color="#409eff" :show-info="false" />
        <span class="progress-pct">{{ usagePct }}%</span>
      </div>
      <div class="prop"><span class="prop-k">本地录像</span><a-tag color="default">{{ data.RecordMode || '--' }}</a-tag></div>
      <div class="prop"><span class="prop-k">循环覆盖</span><a-tag :color="loopOn ? 'success' : 'red'">{{ loopOn ? '开启' : '关闭' }}</a-tag></div>
      <div class="prop"><span class="prop-k">录像时长</span><span class="prop-v">{{ bussItem?.Duration ?? '--' }}s</span></div>
    </template>
  </CapabilityCard>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import CapabilityCard from './CapabilityCard.vue'
import { getDeviceSdCard } from '@/api/device/deviceShadow.js'

const props = defineProps({ license: String, isOffline: Boolean, bussItem: Object })
const fakeItem = { SupportFlag: '1', OpenFlag: '1' }
const loading = ref(false)
const data = ref(null)

const loopOn = computed(() => props.bussItem?.RecordLoop === '1')
const usagePct = computed(() => {
  const t = data.value?.TotalCapacity, u = data.value?.UsedCapacity
  if (!t || t <= 0) return 0
  return Math.round((u || 0) * 100 / t)
})

async function fetch() {
  if (!props.license) return
  loading.value = true
  try { const r = await getDeviceSdCard(props.license); data.value = r.code === 0 ? (r.data.data || r.data) : null }
  catch { data.value = null }
  finally { loading.value = false }
}

function fmtMB(mb) { if (mb == null) return '--'; return mb >= 1024 ? (mb / 1024).toFixed(2) + ' GB' : mb + ' MB' }

onMounted(fetch)
watch(() => props.license, fetch)
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 56px; flex-shrink: 0; }
.prop-v { color: #303133; font-weight: 500; }
.progress-row { display: flex; align-items: center; gap: 8px; margin: 6px 0 8px; }
.progress-row :deep(.ant-progress) { flex: 1; }
.progress-pct { font-size: 13px; color: #409eff; font-weight: 500; min-width: 36px; }
.text-error { font-size: 13px; color: #f56c6c; }
.text-warning { font-size: 13px; color: #e6a23c; }
</style>
