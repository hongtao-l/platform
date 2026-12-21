<script setup>
import { SettingOutlined } from '@antdv-next/icons'

const props = defineProps({
  templates: { type: Array, default: () => [] },
  selectedCode: { type: String, default: '' },
  showManageButton: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'manage'])

function handleWheel(e) {
  e.currentTarget.scrollLeft += e.deltaY
}

function handleImgError(e) {
  e.target.src = '/placeholder.png'
}
</script>

<template>
  <div class="template-panel">
    <div class="template-card-scroll" @wheel.prevent="handleWheel">
      <div class="template-card-list">
        <div
          v-for="tpl in templates"
          :key="tpl.code"
          class="template-card"
          :class="{ selected: tpl.code === selectedCode }"
          @click="emit('select', tpl.code)"
        >
          <div v-if="tpl.code === selectedCode" class="selected-badge">&#10003;</div>
          <div class="card-image">
            <img :src="tpl.image" :alt="tpl.name" @error="handleImgError" />
          </div>
          <div class="card-name">{{ tpl.name }}</div>
        </div>
      </div>
    </div>
    <div v-if="showManageButton" class="template-panel-footer">
      <a-button type="primary" link @click="emit('manage')"><template #icon><SettingOutlined /></template>管理模板</a-button>
    </div>
  </div>
</template>

<style scoped>
.template-panel {
  margin-top: 8px;
  padding-left: 12px;
}

.template-card-scroll {
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 6px;
}

.template-card-scroll::-webkit-scrollbar {
  height: 4px;
}

.template-card-scroll::-webkit-scrollbar-thumb {
  background: #dcdfe6;
  border-radius: 2px;
}

.template-card-list {
  display: flex;
  flex-wrap: nowrap;
  gap: 10px;
  width: max-content;
}

.template-card {
  width: 120px;
  flex-shrink: 0;
  cursor: pointer;
  position: relative;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 6px;
  transition: border-color 0.2s;
  user-select: none;
}

.template-card:hover {
  border-color: #409eff;
}

.template-card.selected {
  border: 2px solid #409eff;
}

.selected-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #409eff;
  color: #fff;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

.card-image {
  aspect-ratio: 9 / 16;
  border-radius: 8px;
  overflow: hidden;
  background: #f5f7fa;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-name {
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-primary, #303133);
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-panel-footer {
  margin-top: 10px;
}
</style>
