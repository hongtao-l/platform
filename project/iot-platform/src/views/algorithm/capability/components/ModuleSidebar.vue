<script setup>
import { computed } from 'vue'

const props = defineProps({
  modules: { type: Array, default: () => [] },
  activeModule: { type: Number, default: 0 },
})

const emit = defineEmits(['update:activeModule'])

const totalCount = computed(() => {
  return props.modules.reduce((sum, m) => sum + (m.count || 0), 0)
})

const displayModules = computed(() => {
  return props.modules.filter(m => m.moduleName)
})

function onSelect(id) {
  emit('update:activeModule', id)
}
</script>

<template>
  <div class="module-sidebar">
    <div class="sidebar-header">能力模块</div>
    <!-- 全部 -->
    <div
      class="module-item"
      :class="{ active: activeModule === 0 }"
      @click="onSelect(0)"
    >
      <span class="module-name">全部</span>
      <a-tag class="count-tag">{{ totalCount }}</a-tag>
    </div>
    <div
      v-for="m in displayModules"
      :key="m.moduleId"
      class="module-item"
      :class="{ active: activeModule === m.moduleId }"
      @click="onSelect(m.moduleId)"
    >
      <span class="module-name">{{ m.moduleName }}</span>
      <a-tag class="count-tag">{{ m.count }}</a-tag>
    </div>
    <a-empty v-if="modules.length === 0" description="暂无模块" />
  </div>
</template>

<style scoped>
.module-sidebar {
  width: 200px;
  flex-shrink: 0;
  background: #f5f7fa;
  border-radius: 6px;
  padding: 8px 0;
}
.sidebar-header {
  padding: 0 12px 8px;
  font-weight: 600;
  font-size: 14px;
}
.module-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  cursor: pointer;
  border-radius: 4px;
  margin: 2px 4px;
}
.module-item:hover {
  background: #e8eaed;
}
.module-item.active {
  background: rgba(22, 119, 255, 0.08);
  color: #1677ff;
  font-weight: 600;
}
.module-name {
  font-size: 14px;
}
.count-tag {
  border-radius: 8px;
}
</style>
