<template>
  <div class="v2-filter-pill">
    <div
      v-for="option in options"
      :key="option.value"
      class="pill-item"
      :class="{ active: modelValue === option.value }"
      @click="select(option.value)"
    >
      <span v-if="option.dot" class="dot" :style="{ background: option.dot }" />
      {{ option.label }}
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  modelValue: { type: [Number, String], default: 0 },
  options: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue', 'change'])

function select(value) {
  if (value === props.modelValue) return
  emit('update:modelValue', value)
  emit('change', value)
}
</script>

<style scoped>
.v2-filter-pill {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  background: rgba(241, 245, 249, 0.8);
  border-radius: 8px;
}
.pill-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #475569;
  cursor: pointer;
  transition: all 0.15s;
}
.pill-item:hover {
  color: #0f172a;
}
.pill-item.active {
  background: #fff;
  color: #0f172a;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
</style>
