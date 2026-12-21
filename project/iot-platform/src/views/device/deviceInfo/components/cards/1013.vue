<template>
  <CapabilityCard :name="name" :item="item">
    <div class="prop"><span class="prop-k">存储天数</span><span class="prop-v">{{ item?.Prop?.LoopDays ?? '--' }}天</span></div>
    <div class="prop"><span class="prop-k">推送间隔</span><span class="prop-v">{{ item?.Buss?.Interval ?? '--' }}s</span></div>
    <div class="prop"><span class="prop-k">推送开关</span><a-tag :color="pushOn ? 'success' : 'red'">{{ pushOn ? '开启' : '关闭' }}</a-tag></div>
    <div class="prop"><span class="prop-k">短信通知</span><a-tag :color="smsOn ? 'success' : 'red'">{{ smsOn ? '开启' : '关闭' }}</a-tag></div>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'

const props = defineProps({ name: String, item: Object })
const pushOn = computed(() => props.item?.Buss?.PushFlag !== '0')
const smsOn = computed(() => props.item?.Buss?.SMSFlag === '1')
</script>

<style scoped>
.prop { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.prop-k { color: #909399; font-size: 12px; min-width: 64px; }
.prop-v { color: #303133; font-weight: 500; }
</style>
