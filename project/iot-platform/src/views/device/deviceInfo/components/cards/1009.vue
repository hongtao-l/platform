<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag color="default">音量{{ item?.Buss?.Volume ?? '--' }}</a-tag>
    </template>
    <div class="prop"><span class="prop-k">对讲能力</span><span class="prop-v">{{ duplex }}</span></div>
    <div class="prop" v-if="'TimerBuzzer' in props.item?.Buss"><span class="prop-k">定时播报</span><a-tag :color="timerOn ? 'success' : 'red'">{{ timerOn ? '开启' : '关闭' }}</a-tag></div>
    <div class="prop" v-if="item?.Buss?.FileName"><span class="prop-k">报警铃声</span><span class="prop-v">{{ item.Buss.FileName }}</span></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const duplexMap = { '0': '不支持', '1': '半双工', '2': '全双工' }
const duplex = computed(() => duplexMap[props.item?.Prop?.VoicePlayAbility] || '--')
const timerOn = computed(() => props.item?.Buss?.TimerBuzzer === '1')
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
