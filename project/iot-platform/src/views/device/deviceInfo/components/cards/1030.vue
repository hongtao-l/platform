<template>
  <CapabilityCard :name="name" :item="item">
    <div class="prop"><span class="prop-v">{{ item?.OpenFlag === '1' ? '已开启' : '已关闭' }}</span></div>
  </CapabilityCard>
</template>

<script setup>
import CapabilityCard from '../CapabilityCard.vue'
defineProps({ name: String, item: Object })
</script>

<style scoped>
.prop { display: flex; align-items: center; font-size: 13px; }
.prop-v { color: #606266; }
</style>
