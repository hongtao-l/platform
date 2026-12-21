<template>
  <span class="v2-type-tag" :class="`type-${type}`">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue'
import { capabilityTypeLabel } from '../utils/paramSchema'

const props = defineProps({
  type: { type: Number, default: 0 }
})

const label = computed(() => capabilityTypeLabel(props.type))
</script>

<style scoped>
.v2-type-tag {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 11px;
  line-height: 18px;
  border: 1px solid transparent;
  white-space: nowrap;
  flex-shrink: 0;
}
.type-1 {
  background: #f0f9ff;
  color: #0369a1;
  border-color: #bae6fd;
}
.type-2 {
  background: #ecfdf5;
  color: #047857;
  border-color: #a7f3d0;
}
.type-3 {
  background: #fffbeb;
  color: #b45309;
  border-color: #fde68a;
}
</style>
