<template>
  <CapabilityCard :name="name" :item="item">
    <div class="prop"><span class="prop-k">工作方式</span><span class="prop-v">{{ workType }}</span></div>
    <div class="prop"><span class="prop-k">码流</span><span class="prop-v">{{ streamName }}</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const workTypeMap = { '1': '云端', '2': '本地' }
const workType = computed(() => workTypeMap[props.item?.Prop?.WorkType] || '--')
const streamMap = { '0': '主码流', '1': '子码流', '2': '次码流' }
const streamName = computed(() => streamMap[props.item?.Buss?.StreamID] || '--')
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
