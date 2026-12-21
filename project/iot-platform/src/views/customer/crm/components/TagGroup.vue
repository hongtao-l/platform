<script setup>
import { computed } from 'vue'
const props = defineProps({ tags: { type: Array, default: () => [] }, maxShow: { type: Number, default: 99 } })
const display = computed(() => props.tags.slice(0, props.maxShow))
const more = computed(() => Math.max(0, props.tags.length - props.maxShow))
</script>

<template>
  <span v-for="tag in display" :key="tag.id">
    <a-tag :color="tag.color || '#409EFF'" class="mr-4 mb-2">{{ tag.name }}</a-tag>
  </span>
  <a-tag v-if="more > 0" color="default">+{{ more }}</a-tag>
</template>
