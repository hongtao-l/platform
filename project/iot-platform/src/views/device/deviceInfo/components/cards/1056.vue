<template>
  <CapabilityCard :name="name" :item="item" :show-tag="false">
    <template #tag>
      <a-tag :color="logOn ? 'success' : 'red'">日志收集{{ logOn ? '开启' : '关闭' }}</a-tag>
    </template>
  </CapabilityCard>
</template>

<script setup>
import { computed } from 'vue'
import CapabilityCard from '../CapabilityCard.vue'
const props = defineProps({ name: String, item: Object })
const logOn = computed(() => props.item?.Prop?.LogCollectAbility === '1')
</script>
