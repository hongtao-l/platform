<template>
  <div v-if="items.length" class="section-block">
    <div class="section-header">
      <h3 class="section-title">{{ title }}</h3>
      <span class="section-count">{{ items.length }} 项</span>
    </div>
    <a-row :gutter="12">
      <slot />
    </a-row>
  </div>
</template>

<script setup>
defineProps({ title: String, items: Array })
</script>

<style scoped>
.section-block { margin-bottom: 4px; }
.section-header { display: flex; align-items: baseline; gap: 10px; margin: 24px 0 14px; padding-left: 2px; }
.section-title { font-size: 15px; font-weight: 700; color: #1a1a2e; margin: 0; letter-spacing: .3px; }
.section-count { font-size: 12px; color: #9ca3af; font-weight: 400; }
</style>
