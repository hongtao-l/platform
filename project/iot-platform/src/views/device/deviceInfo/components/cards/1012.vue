<template>
  <CapabilityCard :name="name" :item="item">
    <div v-if="!camList.length" class="text-gray">--</div>
    <div v-for="(cam, idx) in camList" :key="idx" class="sub-card">
      <div class="sub-header">
        <span class="sub-title">Cam{{ idx + 1 }}</span>
        <a-tag :color="cam.CamStatus === '1' ? 'success' : 'red'">
          {{ cam.CamStatus === '1' ? '开启' : '关闭' }}
        </a-tag>
      </div>
      <a-divider class="my-6" />
      <template v-for="s in (cam.Streamers || [])" :key="s.StreamID">
        <div class="prop">
          <span class="prop-k">{{ s.StreamID === '0' ? '主码流' : '次码流' }}</span>
          <span class="prop-v">{{ fmtRes(s) }} / {{ s.FrameRate || '--' }}fps / {{ s.BiteRate || '0' }}kbps</span>
        </div>
      </template>
      <div class="prop" v-if="!cam.Streamers?.length"><span class="prop-v text-gray">无码流信息</span></div>
    </div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const camList = computed(() => (props.item?.Buss?.CamList || []).filter(Boolean))

function fmtRes(s) {
  if (!s) return '--'
  return `${s.Width || '?'}x${s.Height || '?'}`
}
</script>

<style scoped>
.sub-card { background: #fafbfc; border-radius: 6px; padding: 10px 12px; margin-bottom: 8px; }
.sub-header { display: flex; align-items: center; justify-content: space-between; }
.sub-title { font-size: 13px; font-weight: 600; color: #303133; }
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 3px; }
.prop-k { color: #909399; font-size: 12px; min-width: 52px; }
.prop-v { color: #303133; }
.text-gray { font-size: 13px; color: #909399; }
</style>
